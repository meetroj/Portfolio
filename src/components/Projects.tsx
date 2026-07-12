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
  year: string
  url: string
  video: string
}

const PROJECTS: Project[] = [
  {
    name: 'Creasume',
    industry: 'Creator Platform / SaaS',
    year: '2025',
    url: 'https://creasume.com',
    video: '/creasume2.mp4',
  },
  {
    name: 'UGCad.io',
    industry: 'UGC Marketplace',
    year: '2025',
    url: 'http://ugcad.io',
    video: '/ugc2.mp4',
  },
]

const HEAD = 76 // top padding + the Project/Industry/Year heading
const ROW = 57 // one label row

// Rows STAY once they arrive — they stack up as their media leaves. So by the
// time project `i` is on screen, the heading plus rows 0..i sit above it.
const chrome = (i: number) => HEAD + (i + 1) * ROW

/**
 * Scroll windows for project `i`. The label row rises into its slot FIRST, then
 * the media grows out of the bottom-left, then the media collapses away again.
 */
function windows(i: number, n: number) {
  const slot = 0.88 / n
  const base = 0.03 + i * slot

  const rowStart = base
  const rowEnd = base + slot * 0.2

  // the media waits until the previous one has fully collapsed (see closeEnd:
  // it lands at base + slot*0.30), so nothing overlaps
  const openStart = base + slot * 0.32
  const openEnd = base + slot * 0.7

  const closeStart = openEnd + slot * 0.12
  const closeEnd = closeStart + slot * 0.48

  // the last project stays open — nothing follows it to push it away
  const last = i === n - 1
  return {
    rowStart,
    rowEnd,
    openStart,
    openEnd,
    closeStart: last ? 9 : closeStart,
    closeEnd: last ? 9 : closeEnd,
  }
}

const ROW_CLS = 'grid grid-cols-12 items-center gap-4 px-6 md:px-10'

/**
 * The label row. It climbs from the bottom of the screen up into its slot in the
 * stacked list — and lands there BEFORE its media starts growing. Once parked it
 * stays, even after the media has collapsed away.
 */
function Row({
  project,
  index,
  total,
  p,
}: {
  project: Project
  index: number
  total: number
  p: MotionValue<number>
}) {
  const first = index === 0
  const self = windows(index, total)
  const prev = windows(index - 1, total) // unused when `first`

  // Row 0 has nothing above it — it just rises from the bottom into its slot.
  const riseF = useTransform(p, [self.rowStart, self.rowEnd], [0, 1])
  const upF = useTransform(riseF, (v) => 1 - v)
  const ownTop = useMotionTemplate`calc(${HEAD}px + (100vh - ${chrome(0)}px) * ${upF})`

  // Later rows are GLUED to the bottom edge of the previous project's media, so
  // the line always touches it — and they ride up as that media collapses. When
  // it's fully gone the edge sits exactly at this row's resting slot.
  const pOpen = useTransform(p, [prev.openStart, prev.openEnd], [0, 1])
  const pClose = useTransform(p, [prev.closeStart, prev.closeEnd], [1, 0])
  const pH = useTransform([pOpen, pClose], ([o, c]: number[]) => o * c)
  const edge = chrome(index - 1)
  const glueTop = useMotionTemplate`calc(${edge}px + (100vh - ${edge}px) * ${pH})`

  const top = first ? ownTop : glueTop
  const opacity = useTransform(
    p,
    first ? [self.rowStart, self.rowStart + 0.015] : [prev.openStart, prev.openStart + 0.01],
    [0, 1],
  )

  return (
    <motion.div
      style={{ top, opacity, height: ROW }}
      className="absolute inset-x-0 z-20"
    >
      <div className={`${ROW_CLS} h-full border-t border-ink/20 text-ink`}>
        <span className="col-span-12 text-base md:col-span-5 md:text-xl">
          {project.name}
        </span>
        <span className="col-span-8 text-base md:col-span-5 md:text-xl">
          {project.industry}
        </span>
        <span className="col-span-4 text-right text-base md:col-span-2 md:text-xl">
          {project.year}
        </span>
      </div>
    </motion.div>
  )
}

/**
 * The media. It OPENS out of the screen's bottom-left corner (bottom edge
 * pinned, top edge climbing) and CLOSES toward the TOP-right (top edge pinned,
 * bottom edge rising) as the next project takes over.
 */
function Media({
  project,
  index,
  total,
  p,
}: {
  project: Project
  index: number
  total: number
  p: MotionValue<number>
}) {
  const { openStart, openEnd, closeStart, closeEnd } = windows(index, total)
  const top0 = chrome(index) // y where the media area begins, under the stacked rows
  const maxH = `(100vh - ${top0}px)` // bare expression — always used inside calc()

  // open 0→1, then close 1→0. Height is the product, so it grows then shrinks.
  const openF = useTransform(p, [openStart, openEnd], [0, 1])
  const closeF = useTransform(p, [closeStart, closeEnd], [1, 0])
  const hFrac = useTransform([openF, closeF], ([o, c]: number[]) => o * c)
  const height = useMotionTemplate`calc(${maxH} * ${hFrac})`

  // While opening, the top edge walks UP from the bottom (bottom stays pinned).
  // Once open, it rests at the media-area top — so closing shrinks it UPWARD.
  const topFrac = useTransform(openF, (v) => 1 - v)
  const top = useMotionTemplate`calc(${top0}px + ${maxH} * ${topFrac})`

  // right edge sweeps out to 100% on open; left edge chases it on close
  const right = useTransform(p, [openStart, openEnd], [0, 100])
  const left = useTransform(p, [closeStart, closeEnd], [0, 100])
  const width = useMotionTemplate`calc(${right}% - ${left}%)`
  const x = useMotionTemplate`${left}%`

  return (
    <motion.a
      href={project.url}
      target="_blank"
      rel="noreferrer"
      style={{ left: x, top, width, height }}
      className="absolute block overflow-hidden bg-ink"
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
  const n = PROJECTS.length

  return (
    <section id="work" className="relative z-10 bg-cream text-ink">
      <div ref={ref} className="relative h-[420vh]">
        <div className="sticky top-0 h-screen overflow-hidden pt-8">
          {/* heading + label rows sit at the top, in flow */}
          <div className={`${ROW_CLS} pb-4 text-base text-ink/60 md:text-xl`}>
            <span className="col-span-12 md:col-span-5">Project</span>
            <span className="col-span-8 md:col-span-5">Industry</span>
            <span className="col-span-4 text-right md:col-span-2">Year</span>
          </div>

          {PROJECTS.map((project, i) => (
            <Row key={project.name} project={project} index={i} total={n} p={p} />
          ))}

          {/* the media grows out of the screen's bottom-left corner */}
          {PROJECTS.map((project, i) => (
            <Media key={project.name} project={project} index={i} total={n} p={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
