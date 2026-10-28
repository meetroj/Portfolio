import { forwardRef } from 'react'

export type Experience = {
  /** small-caps ordinal in the top-left — "ONE", "TWO", … */
  index: string
  /** top-right tag — "EXPERIENCE 01", … */
  label: string
  /** the body text of the card — used when `items` is absent */
  quote?: string
  /** skill list rendered as rows; takes the place of `quote` when present */
  items?: string[]
  /** bottom label — "PROJECT:", "ROLE:", … */
  clientLabel: string
  /** bottom value — company / project name */
  client: string
  /** resting tilt of the card in the fan, degrees */
  rotation: number
  /** resting offset from the stack centre, px */
  offsetX: number
  offsetY: number
}

function Diamond({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute text-[9px] leading-none text-ink/30 ${className}`}
    >
      &#9670;
    </span>
  )
}

/**
 * One paper card in the fan. Purely presentational — its transform (fan tilt,
 * offsets, entrance) is driven imperatively by GSAP in ExperienceSection, so
 * no transform classes may live here.
 */
const ExperienceCard = forwardRef<
  HTMLDivElement,
  { data: Experience; zIndex: number }
>(function ExperienceCard({ data, zIndex }, ref) {
  return (
    <div
      ref={ref}
      style={{ zIndex }}
      className="absolute left-1/2 top-1/2 w-[min(82vw,440px)] bg-[#f2efe6] px-7 py-6 text-ink shadow-[0_18px_50px_rgba(0,0,0,0.45)] md:px-9 md:py-8"
    >
      {/* 4 diamond corner markers, just inside each corner */}
      <Diamond className="left-2.5 top-2.5" />
      <Diamond className="right-2.5 top-2.5" />
      <Diamond className="bottom-2.5 left-2.5" />
      <Diamond className="bottom-2.5 right-2.5" />

      {/* top row: ordinal · tag */}
      <div className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.25em] text-ink/55">
        <span>{data.index}</span>
        <span>{data.label}</span>
      </div>

      {/* body — a skill list when `items` is given, otherwise the prose quote */}
      {data.items ? (
        <ul className="mt-5 flex flex-col">
          {data.items.map((it, i) => (
            <li
              key={it}
              className={`py-2 font-serif text-base leading-relaxed text-[#1c2233] md:text-lg ${
                i < data.items!.length - 1 ? 'border-b border-ink/10' : ''
              }`}
            >
              {it}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 font-serif text-base leading-relaxed text-[#1c2233] md:text-lg">
          {data.quote}
        </p>
      )}

      {/* bottom: label + name */}
      <div className="mt-6 font-mono text-[10px] tracking-[0.25em] text-ink/55">
        {data.clientLabel}{' '}
        <span className="font-semibold text-ink">{data.client}</span>
      </div>
    </div>
  )
})

export default ExperienceCard
