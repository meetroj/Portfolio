import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionTemplate,
  type MotionValue,
} from 'framer-motion'

type Project = {
  name: string
  industry: string
  url: string
  video: string
}

const PROJECTS: Project[] = [
  {
    name: 'Creasume',
    industry: 'Creator Platform / SaaS',
    url: 'https://creasume.com',
    video: '/creasume2.mp4',
  },
  {
    name: 'UGCad.io',
    industry: 'UGC Marketplace',
    url: 'http://ugcad.io',
    video: '/ugc2.mp4',
  },
]

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '')

const HEAD = 76 // top padding + the Project/Industry/Link heading
const ROW = 57 // one label row
// rows stack flush: row i+1's slot IS row i's media top, so a later row can be
// glued to the previous media's bottom edge and land exactly in its slot
const slotOf = (i: number) => HEAD + i * ROW
const chrome = (i: number) => slotOf(i) + ROW // row i's BOTTOM edge = its media's top

// ───────────────────────── the WORK title, phase one ─────────────────────────
// The panel OPENS on the word WORK, staggered in the middle of the screen. As you
// scroll, the letters tear apart diagonally to the four corners while the
// Project / Industry / Link line climbs up from below — and then the first
// project's row and video rise out of the bottom-left, all on this same pinned
// panel. It is one continuous move, not a section handing off to another.
const SPLIT = 46 // vh — how far the letters climb/sink
const FAN = 16 // vw — how far they fan out sideways
const WEIGHT = 450 // lighter than the .poster default (900)

// vert: -1 climbs, +1 sinks.  fan: sideways reach, in units of FAN — the outer
// pair throws further than the inner pair, which opens the diagonal up.
// nudge/drop = offsets at REST; land/sink = offsets once parked in the corner.
// The two ends are independent, so retuning one can't drag the other.
const LETTERS = [
  { ch: 'W', vert: -1, fan: -1.15, nudge: 0, drop: -35, land: 45, sink: 0 },
  { ch: 'O', vert: 1, fan: -0.5, nudge: 0, drop: 80, land: 0, sink: 49 },
  { ch: 'R', vert: -1, fan: 0.5, nudge: 0, drop: -35, land: -70, sink: 0 },
  { ch: 'K', vert: 1, fan: 1.15, nudge: 0, drop: 80, land: -85, sink: 49 },
]

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

type Win = {
  enterStart: number
  enterEnd: number
  closeStart: number
  closeEnd: number
}

/**
 * Sequential timeline. The WORK letters spread over the INTRO window; then each
 * project ENTERS as one motion — the label row climbs from the bottom of the
 * screen into its slot while its media grows underneath it, glued to the row's
 * bottom edge — then holds, then the media collapses upward and the next project
 * enters.
 */
function buildTimeline(n: number) {
  const INTRO = 3 // the WORK letters tearing apart + the heading climbing in
  const ENTER = 3
  const HOLD = 0.7
  const LAST_HOLD = 0.3 // short — the last image starts sweeping away sooner
  // HANDOFF: project i collapses upward while project i+1 rises in — they share
  // the SAME window, so the next one arrives *as* the current one leaves.
  const HANDOFF = 2
  let t = 0
  const take = (d: number): [number, number] => [t, (t += d)]

  const enters: [number, number][] = []
  const closes: ([number, number] | null)[] = []

  // phase one: the letters tear apart and the heading climbs in. The first
  // project then rises DURING the tail of it, so there is no dead beat between
  // the title and the work.
  const intro = take(INTRO)

  enters[0] = [intro[0] + INTRO * 0.55, intro[1] + ENTER]
  t = enters[0][1]

  for (let i = 0; i < n; i++) {
    const last = i === n - 1
    take(last ? LAST_HOLD : HOLD)
    if (last) {
      // The LAST project has NO close on the pinned timeline. Its sweep is driven
      // by the UNPIN scroll instead (see `pOut`), so the image wipes away *while*
      // the panel scrolls up and the next section rises — no pinned "stuck" beat.
      closes[i] = null
    } else {
      const w = take(HANDOFF)
      closes[i] = w
      enters[i + 1] = w // the next project rises during this one's collapse
    }
  }

  const total = t
  const wins: Win[] = Array.from({ length: n }, (_, i) => {
    const close = closes[i]
    return {
      enterStart: enters[i][0] / total,
      enterEnd: enters[i][1] / total,
      // parked past the end — bounds must stay DISTINCT (a zero-width
      // useTransform range yields NaN and kills the media)
      closeStart: close ? close[0] / total : 9,
      closeEnd: close ? close[1] / total : 10,
    }
  })

  return { wins, introStart: intro[0] / total, introEnd: intro[1] / total }
}

const TIMELINE = buildTimeline(PROJECTS.length)
const windows = (i: number) => TIMELINE.wins[i] ?? TIMELINE.wins[0]
const INTRO_WIN: [number, number] = [TIMELINE.introStart, TIMELINE.introEnd]

// pulled in from the left so the line clears the fixed MEET RØJ wordmark
const ROW_CLS = 'grid grid-cols-12 items-center gap-4 pl-40 pr-6 md:pl-64 md:pr-10'
const HEAD_TOP = 32 // px — where the heading line parks (matches the sticky's pt-8)

/**
 * One letter of WORK, scrubbed from its staggered start out to its own corner.
 *
 * The travel is animated as plain NUMBERS (px), resolved from the measured
 * viewport — never as strings. Framer can only blend two strings that share a
 * structure, so interpolating `"49px"` → `"calc(49px + 46vh)"` silently degrades
 * to an immediate flip at the midpoint, which reads as a snap, not a move.
 */
function Letter({
  ch,
  vert,
  fan,
  nudge,
  drop,
  land,
  sink,
  w,
  h,
  p,
}: {
  ch: string
  vert: number
  fan: number
  nudge: number
  drop: number
  land: number
  sink: number
  w: number
  h: number
  p: MotionValue<number>
}) {
  const x = useTransform(p, INTRO_WIN, [nudge, land + (fan * FAN * w) / 100], {
    ease: easeInOut,
  })
  const y = useTransform(p, INTRO_WIN, [drop, sink + (vert * SPLIT * h) / 100], {
    ease: easeInOut,
  })

  return (
    <motion.span style={{ x, y }} className="inline-block">
      {ch}
    </motion.span>
  )
}

/** The label row: climbs from the bottom of the screen into its slot, then stays. */
function Row({
  project,
  index,
  p,
}: {
  project: Project
  index: number
  p: MotionValue<number>
}) {
  const { enterStart, enterEnd } = windows(index)
  const slot = slotOf(index)

  // Every row climbs from the bottom of the screen into its slot over its OWN
  // enter window. Its media is glued to this row's bottom edge and driven by the
  // same window, so the two travel together and the video's top edge can never
  // creep up over the label. Because the media sits ABOVE the rows in z-order,
  // a rising row stays hidden under the previous project's image until that
  // image has collapsed away — so the line always appears from below it.
  const enterF = useTransform(p, [enterStart, enterEnd], [0, 1])
  const downF = useTransform(enterF, (v) => 1 - v)
  const top = useMotionTemplate`calc(${slot}px + (100vh - ${ROW + slot}px) * ${downF})`

  // no opacity fade — the row is always fully black; it's simply clipped by the
  // sticky's overflow while it's still parked below the screen
  return (
    <motion.div style={{ top, height: ROW }} className="absolute inset-x-0 z-10">
      <div className={`${ROW_CLS} h-full border-t border-ink/20 text-ink`}>
        <span className="col-span-12 text-base md:col-span-5 md:text-xl">
          {project.name}
        </span>
        <span className="col-span-8 text-base md:col-span-5 md:pl-8 md:text-xl">
          {project.industry}
        </span>
        <a
          href={project.url}
          target="_blank"
          rel="noreferrer"
          className="col-span-4 text-right text-base underline-offset-4 transition-opacity hover:underline hover:opacity-60 md:col-span-2 md:text-xl"
        >
          {hostOf(project.url)} <span aria-hidden="true">&#8599;</span>
        </a>
      </div>
    </motion.div>
  )
}

/**
 * The media. Its TOP edge is glued to the row's bottom edge and its bottom edge
 * is pinned to the screen — so it grows UP together with the rising line, out of
 * the bottom-left corner. On close the top stays put and it collapses upward.
 */
function Media({
  project,
  index,
  p,
  pOut,
  last,
}: {
  project: Project
  index: number
  p: MotionValue<number>
  pOut: MotionValue<number>
  last: boolean
}) {
  const { enterStart, enterEnd, closeStart, closeEnd } = windows(index)
  const top0 = chrome(index) // the row's bottom edge once parked

  // SAME window as the row's climb → the media rises with the line
  const openF = useTransform(p, [enterStart, enterEnd], [0, 1])

  // Non-last projects close on the PINNED timeline (handing off to the next one).
  // The LAST project closes on the UNPIN scroll, so it wipes left→right and rises
  // AS the panel scrolls up and the next section comes in — not while stuck.
  const closeInner = useTransform(p, [closeStart, closeEnd], [1, 0])
  const closeOuter = useTransform(pOut, [0, 0.6], [1, 0])
  const closeF = last ? closeOuter : closeInner

  const downF = useTransform(openF, (v) => 1 - v)
  const top = useMotionTemplate`calc(${top0}px + (100vh - ${top0}px) * ${downF})`

  const hFrac = useTransform([openF, closeF], ([o, c]: number[]) => o * c)
  const height = useMotionTemplate`calc((100vh - ${top0}px) * ${hFrac})`

  // OPEN: right edge sweeps out while left stays at 0 → unfolds from bottom-left.
  // CLOSE: top is pinned and the left edge chases right → it collapses away into
  // the TOP-RIGHT corner.
  const rightPct = useTransform(openF, (o) => o * 100)
  const leftPct = useTransform(closeF, (c) => (1 - c) * 100)
  const width = useMotionTemplate`calc(${rightPct}% - ${leftPct}%)`
  const left = useMotionTemplate`${leftPct}%`

  return (
    <motion.a
      href={project.url}
      target="_blank"
      rel="noreferrer"
      style={{ left, top, width, height, zIndex: 20 + index }}
      className="absolute block overflow-hidden border-b border-ink/20 bg-ink"
    >
      <video
        src={project.video}
        autoPlay
        loop
        muted
        playsInline
        className="h-full w-full object-cover"
      />
    </motion.a>
  )
}

export default function Projects() {
  const ref = useRef<HTMLDivElement>(null)

  // the letters travel in real pixels, so the vw/vh reach has to be resolved
  // against the live viewport
  const [dim, setDim] = useState({ w: 1440, h: 800 })
  useEffect(() => {
    const on = () => setDim({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })
  // The letters follow a SPRING chasing the scroll rather than the scroll itself,
  // so a flick of the wheel doesn't snap them — they glide after it and settle.
  // Kept stiff: a soft spring lags a fast scroll then catches up in a rush, which
  // is the very snap we're avoiding. The rows and videos stay on the RAW scroll,
  // since their geometry has to line up to the pixel.
  const pLetters = useSpring(p, { stiffness: 140, damping: 32, mass: 0.4 })

  // the heading line climbs up from the bottom WHILE the letters tear apart, and
  // parks where the rows stack down from
  const headY = useTransform(pLetters, INTRO_WIN, [dim.h - HEAD_TOP, 0], {
    ease: easeInOut,
  })
  // The UNPIN scroll: 0 exactly when the panel lets go (container bottom hits the
  // viewport bottom) → 1 once the container has fully scrolled off the top. This
  // keeps advancing AFTER `p` has maxed out, so the last video can wipe left→right
  // while the whole panel is travelling up and the next section rises behind it.
  const { scrollYProgress: pOut } = useScroll({
    target: ref,
    offset: ['end end', 'end start'],
  })

  // The cream backdrop RECEDES from the bottom as the last image folds up into the
  // top-right — its bottom edge rides exactly on the image's bottom edge. The next
  // section sits directly BEHIND this panel (Skills is pulled up by -100vh and
  // already pinned), so what gets uncovered is the real content, in position — not
  // a stand-in colour you have to scroll past before anything shows up.
  const lastTop = chrome(PROJECTS.length - 1)
  const lastClose = useTransform(pOut, [0, 0.6], [1, 0])
  const creamHeight = useMotionTemplate`calc(${lastTop}px + (100vh - ${lastTop}px) * ${lastClose})`

  return (
    // no bg on the section — the cream lives on the retracting panel below, so the
    // next section can show through as it pulls back
    <section id="work" className="relative z-10 text-ink">
      <div ref={ref} className="relative h-[340vh]">
        <div className="sticky top-0 h-screen overflow-hidden pt-8">
          {/* the cream sheet the whole panel is printed on — retracts upward at the end */}
          <motion.div
            style={{ height: creamHeight }}
            className="absolute inset-x-0 top-0 z-0 bg-cream"
          />

          {/* PHASE ONE — the word WORK, tearing apart to the corners. z-5 keeps it
              under the rows and the videos, so the work lands ON TOP of the title
              rather than fighting it. It never fades: it just parks and scrolls
              off with the panel. */}
          <motion.h2
            style={{
              fontVariationSettings: `'wdth' 125, 'wght' ${WEIGHT}`,
              fontWeight: WEIGHT,
            }}
            className="poster pointer-events-none absolute inset-0 z-5 flex select-none items-center justify-center whitespace-nowrap text-[20vw] leading-none tracking-[0.01em]"
          >
            {LETTERS.map((l) => (
              <Letter key={l.ch} {...l} w={dim.w} h={dim.h} p={pLetters} />
            ))}
          </motion.h2>

          {/* the heading, climbing in from below as the letters spread */}
          <motion.div
            style={{ y: headY }}
            className={`${ROW_CLS} absolute inset-x-0 top-8 z-10 text-base text-ink md:text-xl`}
          >
            <span className="col-span-12 md:col-span-5">Project</span>
            <span className="col-span-8 md:col-span-5 md:pl-8">Industry</span>
            <span className="col-span-4 text-right md:col-span-2">Link</span>
          </motion.div>

          {PROJECTS.map((project, i) => (
            <Row key={project.name} project={project} index={i} p={p} />
          ))}

          {/* media grows out of the bottom-left, rising with its row */}
          {PROJECTS.map((project, i) => (
            <Media
              key={project.name}
              project={project}
              index={i}
              p={p}
              pOut={pOut}
              last={i === PROJECTS.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
