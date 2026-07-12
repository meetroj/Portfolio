import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

/**
 * The WORK title card that sits in front of the project list.
 *
 * The four letters land STAGGERED in the middle of the screen — O and K dropped
 * below the baseline of W and R. Nothing moves until you scroll: then W and O
 * pull LEFT, R and K push RIGHT, the dropped letters rise back onto the line,
 * and the whole word lifts away as the project panel takes over.
 */

// how far the pair that hangs low sits below the line, before the scroll starts
const DROP = 49 // px
// how far apart the two pairs are driven sideways over the scroll
const SPREAD = 14 // vw
// how far they pull APART vertically: W and R climb, O and K sink
const SPLIT = 12 // vh
// the whole word's lift as it hands off
const LIFT = -18 // vh

// dir: which way it slides sideways. vert: -1 climbs, +1 sinks.
const LETTERS = [
  { ch: 'W', drop: 0, dir: -1, vert: -1 },
  { ch: 'O', drop: DROP, dir: -1, vert: 1 },
  { ch: 'R', drop: 0, dir: 1, vert: -1 },
  { ch: 'K', drop: DROP, dir: 1, vert: 1 },
]

/** One letter, scrubbed from its staggered start out to its spread-apart end. */
function Letter({
  ch,
  drop,
  dir,
  vert,
  p,
}: {
  ch: string
  drop: number
  dir: number
  vert: number
  p: ReturnType<typeof useScroll>['scrollYProgress']
}) {
  // The letters hold, staggered, until the scroll actually starts — so the word
  // reads as a title first. Then they tear apart: sideways into two pairs, and
  // vertically with W/R climbing while O/K sink.
  const x = useTransform(p, [0.1, 0.75], ['0vw', `${dir * SPREAD}vw`])
  const y = useTransform(
    p,
    [0.1, 0.75],
    [`${drop}px`, `calc(${drop}px + ${vert * SPLIT}vh)`],
  )

  return (
    <motion.span style={{ x, y }} className="inline-block">
      {ch}
    </motion.span>
  )
}

export default function WorkIntro() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })

  // the word lifts and thins out at the very end, so the project list arrives
  // into a screen that's already emptying rather than a hard cut
  const y = useTransform(p, [0.75, 1], ['0vh', `${LIFT}vh`])
  const opacity = useTransform(p, [0.8, 1], [1, 0])

  return (
    <section className="relative z-10 bg-cream text-ink">
      <div ref={ref} className="relative h-[200vh]">
        <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
          <motion.h2
            style={{ y, opacity }}
            className="poster flex select-none whitespace-nowrap text-[20vw] leading-none tracking-[-0.03em]"
          >
            {LETTERS.map((l) => (
              <Letter
                key={l.ch}
                ch={l.ch}
                drop={l.drop}
                dir={l.dir}
                vert={l.vert}
                p={p}
              />
            ))}
          </motion.h2>
        </div>
      </div>
    </section>
  )
}
