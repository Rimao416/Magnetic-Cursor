# Magnetic Cursor

A production-grade custom cursor system built with Framer Motion. Four contextual states, spring physics, velocity-based squish, and a trailing ring — all composable via hooks and wrapper components.

---

## Preview

> Move cursor over text, buttons, and links to see the state transitions.  
> Fast mouse sweeps deform the cursor along the direction of movement.

---

## Stack

- **Next.js** (App Router, `"use client"`)
- **Framer Motion** v11+
- **Tailwind CSS** (utility classes only)

---

## Features

| Feature | Detail |
|---|---|
| 4-state machine | `idle` · `text` · `button` · `link` |
| Spring physics | Configurable `damping`, `stiffness`, `mass` per layer |
| Velocity squish | Cursor deforms on fast movement, recovers on spring |
| Trailing ring | Second layer with intentional lag for depth |
| Blend mode | `mix-blend-mode: exclusion` on button hover |
| `useMagnet` hook | Reusable attraction logic for any element |

---

## Installation

```bash
npm install framer-motion
```

No other dependencies. Drop `MagneticCursor.jsx` into your components directory.

---

## Usage

### 1. Mount the cursor once at layout level

```tsx
// app/layout.tsx
import { Cursor } from "@/components/MagneticCursor";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Cursor />
        {children}
      </body>
    </html>
  );
}
```

### 2. Wrap interactive elements

```tsx
import { MagneticButton, MagneticLink } from "@/components/MagneticCursor";

// Button with exclusion blend + strong magnetic pull
<MagneticButton className="your-styles">
  Get in touch
</MagneticButton>

// Link with ring cursor + gentle pull
<MagneticLink href="/work">
  View work
</MagneticLink>
```

### 3. Set cursor state manually on any element

```tsx
import { setCursorState } from "@/components/MagneticCursor";

<p
  onMouseEnter={() => setCursorState("text")}
  onMouseLeave={() => setCursorState("idle")}
>
  Long-form paragraph content
</p>
```

---

## Cursor States

```
idle    →  12px filled dot
text    →  3×48px vertical bar (caret)
button  →  72px disc, mix-blend-mode: exclusion
link    →  48px hollow ring, 1.5px border
```

All transitions are spring-animated. Duration and easing are governed by physics, not keyframes.

---

## Spring Configuration

```ts
// Tune these at the top of the file
const SPRING_CURSOR   = { damping: 28, stiffness: 280, mass: 0.5 };  // main dot
const SPRING_FOLLOWER = { damping: 40, stiffness: 160, mass: 1.2 };  // trailing ring
const SPRING_SCALE    = { damping: 20, stiffness: 300, mass: 0.4 };  // squish
```

Lower `stiffness` → more lag. Higher `damping` → less oscillation.

---

## `useMagnet` hook

Extracts magnetic behavior for use on any element:

```ts
const { ref, sx, sy } = useMagnet(strength);

// strength: 0 (no pull) → 1 (full offset)
// sx, sy: spring-animated MotionValues, pass directly to motion.*
```

```tsx
function CustomMagneticCard() {
  const { ref, sx, sy } = useMagnet(0.2);

  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseEnter={() => setCursorState("link")}
      onMouseLeave={() => setCursorState("idle")}
    >
      Card content
    </motion.div>
  );
}
```

---

## Architecture

```
MagneticCursor.jsx
│
├── Cursor               Global overlay, mounts once
│   ├── main dot         Spring-tracked, morphs per state
│   └── follower ring    Slower spring, disappears on button
│
├── useMagnet(strength)  Hook — computes offset from element center
├── MagneticButton       useMagnet + "button" cursor state
├── MagneticLink         useMagnet + "link" cursor state
└── setCursorState()     Lightweight pub/sub, no context needed
```

---

## Performance Notes

- `useMotionValue` + `useSpring` — zero re-renders on mouse move
- `pointer-events: none` on cursor layers — no interference with DOM events
- Global `_setCursorState` ref avoids React context overhead
- Velocity tracking runs in the event handler, not in a render cycle

---

## Hiding the native cursor

The component injects `cursor: none` on `body` and `*` via a `<style>` tag. If you prefer to handle this at the CSS level:

```css
/* globals.css */
*, *::before, *::after {
  cursor: none !important;
}
```

---

## License

MIT