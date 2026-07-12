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
// how far apart the two pairs are driven at the end of the scroll
const SPREAD = 14 // vw
// the whole word's lift as it hands off
const LIFT = -18 // vh

const LETTERS = [
  { ch: 'W', drop: 0, dir: -1 },
  { ch: 'O', drop: DROP, dir: -1 },
  { ch: 'R', drop: 0, dir: 1 },
  { ch: 'K', drop: DROP, dir: 1 },
]

/** One letter, scrubbed from its staggered start out to its spread-apart end. */
function Letter({
  ch,
  drop,
  dir,
  p,
}: {
  ch: string
  drop: number
  dir: number
  p: ReturnType<typeof useScroll>['scrollYProgress']
}) {
  // SPLIT is the window the letters actually travel over. Before it they simply
  // hold, staggered, so the word can be read as a title first.
  const x = useTransform(p, [0.1, 0.75], ['0vw', `${dir * SPREAD}vw`])
  const y = useTransform(p, [0.1, 0.75], [drop, 0])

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
              <Letter key={l.ch} ch={l.ch} drop={l.drop} dir={l.dir} p={p} />
            ))}
          </motion.h2>
        </div>
      </div>
    </section>
  )
}
