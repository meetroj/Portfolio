import { useReducedMotion } from 'framer-motion'

/**
 * Time-driven infinite marquee — completely decoupled from scroll. Two copies
 * of the same content sit side by side on a flex row and the row slides
 * translateX(0) → translateX(-50%) on a linear CSS keyframe loop, so the reset
 * is seamless (the second copy is exactly where the first one started).
 *
 * prefers-reduced-motion: the loop is dropped and the word renders once,
 * static and centred.
 */
export default function MarqueeText({
  text,
  speed = 20,
  className = '',
}: {
  text: string
  /** seconds for one full loop (one half-width of travel) */
  speed?: number
  /** typography/colour of the word — size, font, colour live at the call site */
  className?: string
}) {
  const reduced = useReducedMotion()

  if (reduced) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-hidden whitespace-nowrap text-center ${className}`}
      >
        {text}
      </div>
    )
  }

  // each copy repeats the word a few times so one copy is always wider than
  // any viewport — the -50% jump then lands on identical pixels
  const copy = (
    <div className="flex w-max shrink-0 items-center">
      {Array.from({ length: 3 }).map((_, i) => (
        <span key={i} className="whitespace-nowrap px-[3vw]">
          {text}
        </span>
      ))}
    </div>
  )

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <style>{`@keyframes marquee-loop { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
      <div
        style={{ animation: `marquee-loop ${speed}s linear infinite` }}
        className="flex w-max"
      >
        {copy}
        {copy}
      </div>
    </div>
  )
}
