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

// ───────────────────────── OUR WORK, phase one ─────────────────────────
// The panel opens DARK (the fixed backdrop is already black after About): a wall
// of "OUR WORK" repeated line after line rises from below the fold, and the
// scroll ZOOMS INTO it — the lines swell until the middle one fills the whole
// screen, cropped mid-word like a poster too big for the page. Along the way a
// couple of shots fade in inside camera-viewfinder brackets, and a one-line
// caption settles under them. Then a cream sheet wipes up over the whole
// composition and the Project / Industry / Link phase plays out on it.
const ROWS = 7 // odd — the zoom converges on the middle line
const ZOOM_FROM = 0.55 // wall scale at the start: several lines visible
const ZOOM_TO = 2.2 // wall scale at the end: ONE line fills the screen
const STRETCH = 1.25 // extra x-stretch — the extended, wider-than-tall look
const ZOOM_END = 0.85 // fraction of the intro the zoom itself spans

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

type Win = {
  enterStart: number
  enterEnd: number
  closeStart: number
  closeEnd: number
}

/**
 * Sequential timeline. The OUR WORK zoom owns the INTRO window; then each
 * project ENTERS as one motion — the label row climbs from the bottom of the
 * screen into its slot while its media grows underneath it, glued to the row's
 * bottom edge — then holds, then the media collapses upward and the next project
 * enters.
 */
function buildTimeline(n: number) {
  const INTRO = 6 // the zoom into the OUR WORK wall — the slow, cinematic beat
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

  // phase one: the zoom. The first project only rises at its very tail — the
  // rows are ink-on-cream, so they have to wait for the cream sheet's wipe to
  // reach the bottom of the screen before they can be seen climbing.
  const intro = take(INTRO)

  enters[0] = [intro[0] + INTRO * 0.92, intro[0] + INTRO * 0.92 + ENTER]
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

// how far into the pin the dark zoom runs — App uses this to keep the fixed
// header up during the zoom (it reads fine on black) and hide it only once the
// heading/rows take over the top of the screen
export const INTRO_FRACTION = TIMELINE.introEnd

// pulled in from the left so the line clears the fixed MEET RØJ wordmark
const ROW_CLS = 'grid grid-cols-12 items-center gap-4 pl-40 pr-6 md:pl-64 md:pr-10'
const HEAD_TOP = 32 // px — where the heading line parks (matches the sticky's pt-8)

/**
 * A photograph floating over the dark zoom, framed by camera-viewfinder corner
 * brackets. Fades/scales in over its own window, drifts slowly for parallax,
 * and blinks out right at the end — by then the cream sheet has already wiped
 * over it, so the cut is never seen (it just must not reappear at the unpin).
 */
function FloatShot({
  src,
  className,
  p,
  from,
  to,
  hold,
  out,
  drift,
}: {
  src: string
  className: string
  p: MotionValue<number>
  from: number
  to: number
  hold: number
  out: [number, number]
  drift: number
}) {
  const opacity = useTransform(p, [from, to, out[0], out[1]], [0, 1, 1, 0])
  const scale = useTransform(p, [from, to], [0.88, 1])
  const y = useTransform(p, [from, hold], [drift, -drift])
  return (
    <motion.div
      style={{ opacity, scale, y }}
      className={`pointer-events-none absolute z-1 ${className}`}
    >
      <span className="absolute -left-3 -top-3 h-5 w-5 border-l-2 border-t-2 border-cream/60" />
      <span className="absolute -right-3 -top-3 h-5 w-5 border-r-2 border-t-2 border-cream/60" />
      <span className="absolute -bottom-3 -left-3 h-5 w-5 border-b-2 border-l-2 border-cream/60" />
      <span className="absolute -bottom-3 -right-3 h-5 w-5 border-b-2 border-r-2 border-cream/60" />
      <img src={src} alt="" className="h-full w-full object-cover" />
    </motion.div>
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

  // parked, the row sits ON the bottom edge of the screen — during the dark
  // zoom that leaked ink text over the black, so it stays invisible until the
  // moment it starts climbing (the cream sheet has covered the bottom by then)
  const opacity = useTransform(p, [enterStart - 0.008, enterStart], [0, 1])

  return (
    <motion.div
      style={{ top, height: ROW, opacity }}
      className="absolute inset-x-0 z-10"
    >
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

  // the zoom travels in real pixels, so the vh reach has to be resolved against
  // the live viewport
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
  // The zoom follows a SPRING chasing the scroll rather than the scroll itself,
  // so a flick of the wheel doesn't snap it — it glides after it and settles.
  // Kept stiff: a soft spring lags a fast scroll then catches up in a rush, which
  // is the very snap we're avoiding. The rows and videos stay on the RAW scroll,
  // since their geometry has to line up to the pixel.
  const pGlide = useSpring(p, { stiffness: 140, damping: 32, mass: 0.4 })

  // positions within the intro window, as overall progress values
  const [i0, i1] = INTRO_WIN
  const at = (f: number) => i0 + (i1 - i0) * f

  // ── the wall of type ──
  // rises from below the fold first, then the zoom carries it in. Origin is the
  // LEFT edge at the wall's vertical centre, so the middle line swells in place
  // and the text crops off the right edge as it grows — never off the left.
  const stackS = useTransform(pGlide, [at(0), at(ZOOM_END)], [ZOOM_FROM, ZOOM_TO], {
    ease: easeInOut,
  })
  const stackSX = useTransform(stackS, (v) => v * STRETCH)
  // The wall stays LOW for the whole zoom: it opens with only the top lines
  // peeking into the bottom half of the screen (the black top half is where the
  // shots land), and it only finishes centring — the ONE line filling the
  // screen — right as the zoom ends, when the third shot is arriving.
  const stackY = useTransform(pGlide, [at(0), at(ZOOM_END)], [dim.h * 0.62, 0], {
    ease: easeInOut,
  })
  // parked behind the cream sheet after the wipe — blink it out so the unpin
  // retraction reveals the NEXT section behind the panel, not this wall again
  const stackOpacity = useTransform(p, [at(0.97), at(1)], [1, 0])

  // the caption under the shots — settles in late, covered by the wipe
  const tagOpacity = useTransform(p, [at(0.55), at(0.66), at(0.97), at(1)], [0, 1, 1, 0])
  const tagY = useTransform(p, [at(0.55), at(0.66)], [28, 0])

  // ── the cream sheet ──
  // the sheet the rows/videos phase is printed on. It WIPES UP over the dark
  // composition at the end of the intro, then sits still for the whole rows
  // phase; at the unpin its height shrinks so the next section shows through.
  const sheetY = useTransform(p, [at(0.82), at(0.97)], [dim.h, 0], {
    ease: easeInOut,
  })

  // the heading line climbs up from the bottom WHILE the sheet wipes up, and
  // parks where the rows stack down from
  const headY = useTransform(pGlide, [at(0.84), at(0.99)], [dim.h - HEAD_TOP, 0], {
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
    // no bg on the section — the dark phase rides the fixed black backdrop that
    // About flipped on, and the cream lives on the wiping sheet, so the next
    // section can show through as the sheet pulls back at the end
    <section id="work" className="relative z-10 text-ink">
      <div ref={ref} className="relative h-[480vh]">
        <div className="sticky top-0 h-screen overflow-hidden pt-8">
          {/* PHASE ONE — the OUR WORK wall, zooming in line after line */}
          <motion.div
            style={{
              y: stackY,
              scaleX: stackSX,
              scaleY: stackS,
              opacity: stackOpacity,
              transformOrigin: '0% 50%',
            }}
            className="pointer-events-none absolute inset-0 z-0 flex select-none flex-col justify-center pl-[3vw]"
          >
            {Array.from({ length: ROWS }).map((_, i) => (
              <span
                key={i}
                className="poster whitespace-nowrap text-[26vw] leading-[0.82] tracking-[0.01em] text-cream"
              >
                OUR WORK
              </span>
            ))}
          </motion.div>

          {/* the shots floating in over the black top half, one after another —
              the wall reaches its single-line state as the THIRD one arrives */}
          <FloatShot
            src="/1.jpeg"
            p={p}
            from={at(0.18)}
            to={at(0.32)}
            hold={at(0.9)}
            out={[at(0.97), at(1)]}
            drift={44}
            className="left-[8%] top-[9%] aspect-3/2 w-[52vw] max-w-115 md:left-[28%]"
          />
          <FloatShot
            src="/2.jpeg"
            p={p}
            from={at(0.42)}
            to={at(0.56)}
            hold={at(0.9)}
            out={[at(0.97), at(1)]}
            drift={-36}
            className="right-[8%] top-[55%] aspect-square w-[36vw] max-w-72 md:right-[16%] md:top-[50%]"
          />
          <FloatShot
            src="/showreel-tux.jpeg"
            p={p}
            from={at(0.62)}
            to={at(0.78)}
            hold={at(0.9)}
            out={[at(0.97), at(1)]}
            drift={30}
            className="right-[-4%] top-[6%] aspect-3/4 w-[34vw] max-w-80"
          />

          {/* the caption — quiet, grey, centred low like a photo credit */}
          <motion.p
            style={{ opacity: tagOpacity, y: tagY }}
            className="pointer-events-none absolute inset-x-0 bottom-[12%] z-2 mx-auto max-w-xl px-6 text-center font-sans text-base text-cream/70 md:text-xl"
          >
            A selection of client work — taken from an empty folder to a live,
            working product.
          </motion.p>

          {/* the cream sheet the rows phase is printed on — wipes up over the dark
              composition, then retracts upward at the very end */}
          <motion.div
            style={{ height: creamHeight, y: sheetY }}
            className="absolute inset-x-0 top-0 z-3 bg-cream"
          />

          {/* the heading, climbing in from below as the sheet wipes up */}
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
