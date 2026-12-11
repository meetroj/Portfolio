import { useEffect } from 'react'
import { motion } from 'framer-motion'
import type { CSSProperties } from 'react'

/** Pressed onto the wall, settles into place. No bounce, no float. */
const press = (delay: number) => ({
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  transition: { delay, duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
})

const PIN_FILL =
  'radial-gradient(circle at 32% 26%, #ff9c8d 0%, #f0402f 40%, #a8110a 100%)'
const PIN_SHADOW =
  'inset -4px -5px 9px rgba(0,0,0,0.35), 0 5px 8px rgba(0,0,0,0.28), 0 1px 2px rgba(0,0,0,0.4)'

/** A large glossy push-pin, sitting proud of the paper it holds up. */
function Pin({ size = 44 }: { size?: number }) {
  return (
    <span
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: '50%',
        top: -size / 2.6,
        left: '50%',
        marginLeft: -size / 2,
        background: PIN_FILL,
        boxShadow: PIN_SHADOW,
        zIndex: 3,
      }}
    />
  )
}

/** Fibres, multiplied into a sheet of paper. */
const FIBRES =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='120' height='120' filter='url(%23f)' opacity='0.5'/></svg>\")"

const paper: CSSProperties = {
  position: 'absolute',
  width: 220,
  minHeight: 150,
  padding: '32px 22px 22px',
  fontFamily: "'Caveat', cursive",
  // premium depth: a tight contact shadow + a wide ambient one. Flat on the wall.
  boxShadow: '0 2px 4px rgba(0,0,0,0.14), 0 14px 34px rgba(0,0,0,0.13)',
  zIndex: 30,
}

function Note({
  i,
  title,
  body,
  color,
  rotate,
  place,
  pin = 44,
}: {
  i: number
  title: string
  body: string
  color: string
  /** hard-capped at ±2°, pinned paper, not a tossed card */
  rotate: number
  place: CSSProperties
  pin?: number
}) {
  return (
    <motion.div
      {...press(1.05 + i * 0.12)}
      style={{ ...paper, ...place, background: color, rotate: `${rotate}deg` }}
    >
      <Pin size={pin} />
      <span
        className="pointer-events-none absolute inset-0"
        style={{ mixBlendMode: 'multiply', opacity: 0.22, backgroundImage: FIBRES }}
      />
      <p className="relative text-2xl font-bold leading-none text-ink">{title}</p>
      <p className="relative mt-1.5 text-lg leading-tight text-ink/70">{body}</p>
    </motion.div>
  )
}

/** PORTFOLIO cover, a mood board photographed on a studio wall. */
export default function Cover({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 4200)
    return () => window.clearTimeout(t)
  }, [onDone])

  const line: CSSProperties = {
    display: 'block',
    fontSize: 'clamp(9rem, 27vw, 30rem)',
    letterSpacing: '-0.045em',
    lineHeight: 0.78,
    color: '#050505',
  }

  return (
    <motion.section
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[110] overflow-hidden bg-cream text-ink"
    >
      {/* construction grid, fine 40px rules, heavier every 200px */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,0,0,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.035) 1px, transparent 1px), linear-gradient(rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px, 40px 40px, 200px 200px, 200px 200px',
        }}
      />

      {/* ══ THE TYPE ══
          NOT centred. PORT is pulled off the LEFT edge, FOLIO is shoved right and
          runs off the RIGHT edge, both lines are cropped by the viewport and the
          rows crush into each other. This is the poster; everything else annotates it. */}
      <div className="absolute inset-0 z-10 flex flex-col justify-center">
        <motion.span
          initial={{ opacity: 0, x: -70 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="poster whitespace-nowrap"
          style={{ ...line, marginLeft: '-6vw' }}
        >
          Port
        </motion.span>
        <motion.span
          initial={{ opacity: 0, x: 70 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.36, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="poster whitespace-nowrap"
          style={{
            ...line,
            marginLeft: '16vw',
            // the rows overlap heavily, FOLIO rides up into PORT's baseline
            marginTop: '-6vw',
          }}
        >
          Folio
        </motion.span>
      </div>

      {/* ── handwritten signature, sitting high-left of centre ── */}
      <motion.h2
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.7 }}
        className="absolute z-40 whitespace-nowrap"
        style={{
          top: '7%',
          left: '38%',
          rotate: '-3deg',
          fontFamily: "'Caveat', cursive",
          fontSize: '6rem',
        }}
      >
        Meet Røj
      </motion.h2>

      {/* sketch arrow, drawn from the signature down into the type */}
      <motion.svg
        viewBox="0 0 80 90"
        className="absolute z-40 text-ink"
        style={{ top: '19%', left: '35%', width: 76, height: 86 }}
      >
        <motion.path
          d="M70 84 C 62 52, 44 24, 15 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.7, duration: 0.6, ease: 'easeInOut' }}
        />
        <motion.path
          d="M13 33 L13 7 L39 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 1.25, duration: 0.28 }}
        />
      </motion.svg>

      {/* ── red string threading the three notes together, wall-to-wall.
             feTurbulence + feDisplacementMap roughen the stroke so it reads as a
             hand-drawn marker line rather than a clean bezier. ── */}
      <svg
        viewBox="0 0 1000 400"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.25))' }}
      >
        <defs>
          <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.02"
              numOctaves="2"
              seed="9"
              result="n"
            />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="6" />
          </filter>
        </defs>
        {/* left note ➜ centre note ➜ right note */}
        <motion.path
          d="M130 330 C 260 240, 380 300, 500 250 C 640 190, 760 300, 880 300"
          fill="none"
          stroke="#ff1f1f"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#rough)"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 1.5, duration: 1.1, ease: 'easeInOut' }}
        />
      </svg>

      {/* ── the 2026 tag, pinned top-right ── */}
      <motion.div
        {...press(0.95)}
        className="absolute font-mono font-bold text-ink"
        style={{
          top: '13%',
          right: '9%',
          background: '#ffe533',
          padding: '20px 32px 14px',
          fontSize: '1.5rem',
          rotate: '2deg',
          boxShadow: '0 2px 4px rgba(0,0,0,0.14), 0 12px 28px rgba(0,0,0,0.12)',
          zIndex: 30,
        }}
      >
        <Pin size={36} />
        2026
      </motion.div>

      {/* ── three pinned notes, deliberately UNBALANCED across the wall ── */}
      <Note
        i={0}
        title="Design"
        body="Clear layouts and thoughtful interactions."
        color="#ffe533"
        rotate={-2}
        place={{ left: '6%', bottom: '9%' }}
      />
      <Note
        i={1}
        title="Frontend"
        body="Responsive websites, built with React."
        color="#fbfaf6"
        rotate={1}
        place={{ left: '44%', top: '52%', zIndex: 35 }}
      />
      <Note
        i={2}
        title="Android Apps"
        body="Mobile design and React Native development."
        color="#6fd2ff"
        rotate={2}
        place={{ right: '7%', bottom: '16%' }}
      />

      {/* ── a loose pin stuck straight into the wall ── */}
      <motion.span
        {...press(1.4)}
        className="absolute rounded-full"
        style={{
          left: '30%',
          top: '72%',
          width: 40,
          height: 40,
          background: PIN_FILL,
          boxShadow: PIN_SHADOW,
          zIndex: 36,
        }}
      />

      {/* ambient wall shading, light falls from the upper-left, so the lower-right
          corner sinks. The fibre grain itself is global, on body::before. */}
      <div
        className="pointer-events-none absolute inset-0 z-50"
        style={{
          mixBlendMode: 'multiply',
          background:
            'radial-gradient(ellipse at 30% 25%, transparent 30%, rgba(0,0,0,0.10) 100%)',
        }}
      />

      {/* footer label */}
      <div className="absolute inset-x-0 bottom-5 z-[60] flex items-center justify-between px-6 font-mono text-[10px] uppercase tracking-[0.3em] text-ink/50 md:px-10">
        <span>Designer &amp; Developer</span>
        <span>Indore, India</span>
      </div>
    </motion.section>
  )
}
