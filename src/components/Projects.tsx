import { useRef } from 'react'
import {
  motion,
  useScroll,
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

type Win = {
  enterStart: number
  enterEnd: number
  closeStart: number
  closeEnd: number
}

/**
 * Sequential timeline. Each project ENTERS as one motion — the label row climbs
 * from the bottom of the screen into its slot while its media grows underneath
 * it, glued to the row's bottom edge — then holds, then the media collapses
 * upward and the next project enters.
 */
function buildTimeline(n: number): Win[] {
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

  enters[0] = take(ENTER)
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
  return Array.from({ length: n }, (_, i) => {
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
}

const TIMELINE = buildTimeline(PROJECTS.length)
const windows = (i: number) => TIMELINE[i] ?? TIMELINE[0]

const ROW_CLS = 'grid grid-cols-12 items-center gap-4 px-6 md:px-10'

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
        <span className="col-span-8 text-base md:col-span-5 md:text-xl">
          {project.industry}
        </span>
        <a
          href={project.url}
          target="_blank"
          rel="noreferrer"
          className="col-span-4 text-left text-base underline-offset-4 transition-opacity hover:underline hover:opacity-60 md:col-span-2 md:text-xl"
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
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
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
      <div ref={ref} className="relative h-[240vh]">
        <div className="sticky top-0 h-screen overflow-hidden pt-8">
          {/* the cream sheet the whole panel is printed on — retracts upward at the end */}
          <motion.div
            style={{ height: creamHeight }}
            className="absolute inset-x-0 top-0 z-0 bg-cream"
          />

          {/* heading sits at the top, in flow */}
          <div className={`${ROW_CLS} relative z-10 pb-4 text-base text-ink md:text-xl`}>
            <span className="col-span-12 md:col-span-5">Project</span>
            <span className="col-span-8 md:col-span-5">Industry</span>
            <span className="col-span-4 text-left md:col-span-2">Link</span>
          </div>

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
