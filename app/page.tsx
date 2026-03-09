"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, type TargetAndTransition } from "framer-motion";

// ─── Spring configs ────────────────────────────────────────────────────────────
const SPRING_CURSOR = { damping: 28, stiffness: 280, mass: 0.5 };
const SPRING_FOLLOWER = { damping: 40, stiffness: 160, mass: 1.2 };
const SPRING_SCALE = { damping: 20, stiffness: 300, mass: 0.4 };

// ─── Types ─────────────────────────────────────────────────────────────────────
type CursorVariant = "idle" | "text" | "button" | "link";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
}

interface MagneticLinkProps {
  children: React.ReactNode;
  href?: string;
  className?: string;
  style?: React.CSSProperties;
}

// ─── useMagnet hook ────────────────────────────────────────────────────────────
function useMagnet(strength = 0.4) {
  const ref = useRef<HTMLElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING_CURSOR);
  const sy = useSpring(y, SPRING_CURSOR);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      x.set(dx * strength);
      y.set(dy * strength);
    };

    const onLeave = () => {
      x.set(0);
      y.set(0);
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [strength, x, y]);

  return { ref, sx, sy };
}

// ─── Cursor state machine ──────────────────────────────────────────────────────
const CURSOR_VARIANTS: Record<CursorVariant, TargetAndTransition> = {
  idle: {
    width: 12,
    height: 12,
    borderRadius: "50%",
    backgroundColor: "#f0ece4",
    mixBlendMode: "normal",
    opacity: 1,
  },
  text: {
    width: 3,
    height: 48,
    borderRadius: "2px",
    backgroundColor: "#f0ece4",
    mixBlendMode: "normal",
    opacity: 0.9,
  },
  button: {
    width: 72,
    height: 72,
    borderRadius: "50%",
    backgroundColor: "#f0ece4",
    mixBlendMode: "exclusion",
    opacity: 1,
  },
  link: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    backgroundColor: "transparent",
    mixBlendMode: "normal",
    opacity: 1,
    border: "1.5px solid rgba(240,236,228,0.6)",
  },
};

// ─── Global cursor context (lightweight pub/sub) ───────────────────────────────
let _setCursorState: ((state: CursorVariant) => void) | null = null;
export const setCursorState = (state: CursorVariant) => _setCursorState?.(state);

// ─── Cursor component ──────────────────────────────────────────────────────────
function Cursor() {
  const [variant, setVariant] = useState<CursorVariant>("idle");
  const [visible, setVisible] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const cursorX = useSpring(mouseX, SPRING_CURSOR);
  const cursorY = useSpring(mouseY, SPRING_CURSOR);
  const followerX = useSpring(mouseX, SPRING_FOLLOWER);
  const followerY = useSpring(mouseY, SPRING_FOLLOWER);

  const scaleX = useSpring(1, SPRING_SCALE);
  const scaleY = useSpring(1, SPRING_SCALE);

  useEffect(() => {
    _setCursorState = setVariant;

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visible) setVisible(true);
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    let lastX = 0;
    let lastY = 0;
    let lastTime = Date.now();

    const onMoveSquish = (e: MouseEvent) => {
      const now = Date.now();
      const dt = now - lastTime || 1;
      const vx = Math.abs(e.clientX - lastX) / dt;
      const vy = Math.abs(e.clientY - lastY) / dt;
      const speed = Math.sqrt(vx * vx + vy * vy);

      const squish = Math.min(speed * 0.8, 0.35);
      scaleX.set(1 + squish);
      scaleY.set(1 - squish * 0.5);

      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = now;
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousemove", onMoveSquish);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousemove", onMoveSquish);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      _setCursorState = null;
    };
  }, [visible, mouseX, mouseY, scaleX, scaleY]);

  return (
    <>
      {/* Follower ring */}
      <motion.div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          x: followerX,
          y: followerY,
          translateX: "-50%",
          translateY: "-50%",
          pointerEvents: "none",
          zIndex: 9998,
          opacity: visible ? 1 : 0,
          transition: "opacity 0.3s",
        }}
      >
        <motion.div
          animate={variant === "button" ? { scale: 0 } : { scale: 1 }}
          transition={{ duration: 0.2 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "1px solid rgba(240,236,228,0.25)",
          }}
        />
      </motion.div>

      {/* Main cursor */}
      <motion.div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          x: cursorX,
          y: cursorY,
          translateX: "-50%",
          translateY: "-50%",
          pointerEvents: "none",
          zIndex: 9999,
          scaleX,
          scaleY,
          opacity: visible ? 1 : 0,
          transition: "opacity 0.3s",
        }}
        animate={CURSOR_VARIANTS[variant]}
        transition={{ type: "spring", damping: 22, stiffness: 320, mass: 0.4 }}
      />
    </>
  );
}

// ─── MagneticButton ────────────────────────────────────────────────────────────
function MagneticButton({ children, className = "" }: MagneticButtonProps) {
  const { ref, sx, sy } = useMagnet(0.35);

  return (
    <motion.button
      ref={ref as React.Ref<HTMLButtonElement>}
      style={{ x: sx, y: sy }}
      className={className}
      onMouseEnter={() => setCursorState("button")}
      onMouseLeave={() => setCursorState("idle")}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.button>
  );
}

// ─── MagneticLink ──────────────────────────────────────────────────────────────
function MagneticLink({ children, href = "#", className = "", style }: MagneticLinkProps) {
  const { ref, sx, sy } = useMagnet(0.25);

  return (
    <motion.a
      ref={ref as React.Ref<HTMLAnchorElement>}
      href={href}
      style={{ x: sx, y: sy, ...style }}
      className={className}
      onMouseEnter={() => setCursorState("link")}
      onMouseLeave={() => setCursorState("idle")}
    >
      {children}
    </motion.a>
  );
}

// ─── Demo Page ─────────────────────────────────────────────────────────────────
export default function MagneticCursorDemo() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@300;400&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          cursor: none !important;
          background: #0c0b09;
          color: #f0ece4;
          font-family: 'DM Serif Display', serif;
          -webkit-font-smoothing: antialiased;
          overflow-x: hidden;
        }

        * { cursor: none !important; }

        .label {
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: rgba(240,236,228,0.35);
        }

        .nav-link {
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: rgba(240,236,228,0.55);
          text-decoration: none;
          display: inline-block;
          transition: color 0.3s;
        }

        .nav-link:hover { color: #f0ece4; }

        .divider {
          width: 100%;
          height: 1px;
          background: rgba(240,236,228,0.08);
        }

        .cta-btn {
          background: transparent;
          border: 1px solid rgba(240,236,228,0.2);
          color: #0c0b09;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          padding: 18px 40px;
          background: #f0ece4;
          position: relative;
          overflow: hidden;
          transition: background 0.4s, color 0.4s;
        }

        .cta-btn:hover {
          background: transparent;
          color: #f0ece4;
          border-color: rgba(240,236,228,0.5);
        }

        .ghost-btn {
          background: transparent;
          border: 1px solid rgba(240,236,228,0.15);
          color: #f0ece4;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          padding: 18px 40px;
          transition: border-color 0.4s;
        }

        .ghost-btn:hover {
          border-color: rgba(240,236,228,0.5);
        }

        .grain {
          position: fixed;
          inset: -50%;
          width: 200%;
          height: 200%;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E");
          opacity: 0.035;
          pointer-events: none;
          z-index: 9000;
          animation: grainShift 0.4s steps(1) infinite;
        }

        @keyframes grainShift {
          0%   { transform: translate(0, 0); }
          25%  { transform: translate(-3%, 4%); }
          50%  { transform: translate(5%, -2%); }
          75%  { transform: translate(-4%, -5%); }
          100% { transform: translate(3%, 2%); }
        }

        .hero-headline {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(72px, 12vw, 160px);
          line-height: 0.92;
          letter-spacing: -0.01em;
          color: #f0ece4;
        }

        .hero-sub {
          font-family: 'DM Serif Display', serif;
          font-style: italic;
          font-size: clamp(18px, 2.5vw, 26px);
          color: rgba(240,236,228,0.45);
          line-height: 1.5;
        }

        .card {
          border: 1px solid rgba(240,236,228,0.07);
          padding: 32px;
          position: relative;
          overflow: hidden;
          background: rgba(240,236,228,0.02);
          transition: border-color 0.4s, background 0.4s;
        }

        .card:hover {
          border-color: rgba(240,236,228,0.15);
          background: rgba(240,236,228,0.04);
        }

        .card-num {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 80px;
          line-height: 1;
          color: rgba(240,236,228,0.06);
          position: absolute;
          top: 16px;
          right: 24px;
        }

        .card-title {
          font-family: 'DM Serif Display', serif;
          font-size: 22px;
          margin-bottom: 12px;
        }

        .card-body {
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          line-height: 1.8;
          color: rgba(240,236,228,0.4);
        }
      `}</style>

      {/* Grain overlay */}
      <div className="grain" />

      {/* Custom cursor */}
      <Cursor />

      {/* ── Layout ── */}
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

        {/* Nav */}
        <nav style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "28px 48px",
          borderBottom: "1px solid rgba(240,236,228,0.06)",
        }}>
          <MagneticLink href="#" style={{ display: "inline-block" }}>
            <span style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "22px",
              letterSpacing: "0.06em",
              color: "#f0ece4",
              textDecoration: "none",
            }}>OMARI</span>
          </MagneticLink>

          <div style={{ display: "flex", gap: "40px", alignItems: "center" }}>
            {["Work", "Process", "About", "Contact"].map((item) => (
              <MagneticLink key={item} href="#" className="nav-link">
                {item}
              </MagneticLink>
            ))}
          </div>

          <MagneticButton className="ghost-btn">
            Available
          </MagneticButton>
        </nav>

        {/* Hero */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          style={{
            flex: 1,
            padding: "80px 48px 60px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "80px",
            alignItems: "end",
          }}
        >
          <div>
            <motion.p
              className="label"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              style={{ marginBottom: "24px" }}
            >
              Selected work — 2024–2025
            </motion.p>

            <motion.h1
              className="hero-headline"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              CRAFT<br />
              <span style={{ color: "rgba(240,236,228,0.2)" }}>OVER</span><br />
              NOISE
            </motion.h1>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.55, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            style={{ paddingBottom: "8px" }}
          >
            <p
              className="hero-sub"
              onMouseEnter={() => setCursorState("text")}
              onMouseLeave={() => setCursorState("idle")}
            >
              Senior frontend engineer building interfaces where physics, typography,
              and interaction design converge into something worth remembering.
            </p>

            <div style={{ display: "flex", gap: "16px", marginTop: "48px" }}>
              <MagneticButton className="cta-btn">
                View work
              </MagneticButton>
              <MagneticButton className="ghost-btn">
                Read process
              </MagneticButton>
            </div>
          </motion.div>
        </motion.section>

        <div className="divider" />

        {/* Cards */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "1px",
            background: "rgba(240,236,228,0.06)",
          }}
        >
          {[
            {
              num: "01",
              title: "Spring Physics",
              body: "Magnetic pull computed per frame with configurable damping, stiffness and mass. Every element has its own personality.",
            },
            {
              num: "02",
              title: "Cursor Morphing",
              body: "State machine with four distinct modes: idle dot, text caret, button exclusion blend, link ring. Context-aware.",
            },
            {
              num: "03",
              title: "Velocity Squish",
              body: "Cursor deforms along the direction of movement. Faster swipes produce more squish. Organic, not mechanical.",
            },
          ].map((card) => (
            <motion.div
              key={card.num}
              className="card"
              onMouseEnter={() => setCursorState("link")}
              onMouseLeave={() => setCursorState("idle")}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
            >
              <span className="card-num">{card.num}</span>
              <p className="label" style={{ marginBottom: "16px" }}>Technique</p>
              <h3 className="card-title">{card.title}</h3>
              <p className="card-body">{card.body}</p>
            </motion.div>
          ))}
        </motion.section>

        {/* Footer */}
        <footer style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "24px 48px",
          borderTop: "1px solid rgba(240,236,228,0.06)",
        }}>
          <span className="label">Framer Motion · Next.js · Tailwind</span>
          <span className="label">Move cursor over elements</span>
        </footer>
      </div>
    </>
  );
}