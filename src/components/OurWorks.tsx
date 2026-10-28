import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/**
 * OUR WORKS — full-screen horizontal-scroll showcase on pure black.
 *
 * A pinned section (350vh of scroll) where vertical scroll becomes horizontal
 * travel: one colossal line of type slides right→left (xPercent 0 → -55) while
 * project images fly across at different parallax depths, WEAVING in front of
 * and behind the letterforms. Entry plays a ghost-row collapse + venetian-blind
 * slice reveal; motion smear is a velocity-mapped RGB split that decays at rest.
 *
 * Desktop ≥768px: pinned scrub (Lenis-smoothed).
 * Mobile <768px: no pin — marquee type + native snap carousel, no glitch.
 * prefers-reduced-motion: static type + plain responsive grid.
 */

export type WorkProject = {
  id: string
  title: string
  client: string
  image: string
  /** parallax speed multiplier, 0.6 (far/slow) – 1.5 (near/fast) */
  depth: number
  /** resting vertical position, vh from the top of the pinned viewport */
  yOffset: number
  /** render above ('front') or below ('behind') the white type */
  layer: 'front' | 'behind'
  aspect?: string
  width?: number
  /** resting horizontal base, vw — travel is measured from here */
  xOffset?: number
  url?: string
}

const DEFAULT_PROJECTS: WorkProject[] = [
  { id: 'creasume', title: 'Creasume', client: 'Creator platform', image: '/1.jpeg', depth: 1.15, yOffset: 8, layer: 'front', aspect: '344 / 212', width: 344, xOffset: 16, url: 'https://creasume.com' },
  { id: 'ugcad', title: 'UGCad.io', client: 'UGC marketplace', image: '/2.jpeg', depth: 0.7, yOffset: 14, layer: 'behind', aspect: '244 / 219', width: 244, xOffset: -6, url: 'http://ugcad.io' },
  { id: 'showreel', title: 'Showreel', client: 'Personal', image: '/showreel-tux.jpeg', depth: 1.45, yOffset: 56, layer: 'front', aspect: '244 / 219', width: 250, xOffset: 34, url: '#work' },
  { id: 'studio', title: 'Studio', client: 'Editorial', image: '/hover/3.jpeg', depth: 0.85, yOffset: 8, layer: 'behind', aspect: '463 / 285', width: 463, xOffset: 44, url: '#work' },
  { id: 'portrait', title: 'Portrait', client: 'Editorial', image: '/showreel-poster.jpeg', depth: 1.0, yOffset: 52, layer: 'front', aspect: '157 / 178', width: 160, xOffset: 2, url: '#work' },
  { id: 'field', title: 'Field notes', client: 'Editorial', image: '/hover/5.jpeg', depth: 0.6, yOffset: 60, layer: 'behind', aspect: '344 / 212', width: 344, xOffset: 24, url: '#work' },
]

const PIN_LENGTH = 1000 // vh of scroll the pin consumes — bigger = slower / more scroll
const COPIES = 12 // stacked "OUR WORKS" repeats — only the LAST is ever full
const GAP = 9 // px between stacked lines — they must NOT overlap
const RISE_END = 0.2 // scrub fraction by which the whole stack has risen into place
const STACK_END = 0.21 // …when the echoes start to blink out
const SETTLE_END = 0.27 // …when the word starts travelling sideways
const IMG_END = 0.6 // …by which the floating images have crossed the screen
const VID_START = 0.42 // …when the video cards start sliding in from the right
const TRAVEL = 150 // vw a depth-1.0 image covers over its IMG_END window
const CAPTION =
  'Our visual is a type of marketing strategy that pushes boundaries and takes risks.'
const CAPTION2 =
  'Built end to end — design, code and deploy — with the same care on every pixel.'

export type WorkVideo = { id: string; title: string; year: string; src: string }

const DEFAULT_VIDEOS: WorkVideo[] = [
  { id: 'creasume', title: 'Creasume', year: '2025', src: '/creasume2.mp4' },
  { id: 'ugcad', title: 'UGCad.io', year: '2025', src: '/ugc2.mp4' },
  { id: 'creasume-app', title: 'Creasume — App', year: '2025', src: '/creasume.mp4' },
  { id: 'ugcad-feed', title: 'UGCad — Feed', year: '2025', src: '/ugcad.mp4' },
]

// geometric grotesque (Century Gothic stand-in) at the reference's size; the
// 0.74 leading makes each line box ≈ the cap height, so a sliver of height h
// shows exactly the top h px of the letterforms
const TYPE_CLS =
  'block whitespace-nowrap font-display font-bold text-white leading-[0.74] tracking-[-0.02em] text-[23.4vw]'

/* lazy image with a blur-up placeholder: starts blurred/transparent over a dark
   well, resolves on load (also handles already-cached images via el.complete) */
const BLUR_STYLE: React.CSSProperties = {
  opacity: 0,
  filter: 'blur(14px)',
  transition: 'opacity 0.5s ease, filter 0.5s ease',
}
const revealImg = (el: HTMLImageElement | null) => {
  if (!el) return
  el.style.opacity = '1'
  el.style.filter = 'none'
}

function Brackets() {
  return (
    <>
      <span aria-hidden="true" className="absolute -left-3.5 -top-3.5 h-6 w-6 border-l border-t border-white" />
      <span aria-hidden="true" className="absolute -right-3.5 -top-3.5 h-6 w-6 border-r border-t border-white" />
      <span aria-hidden="true" className="absolute -bottom-3.5 -left-3.5 h-6 w-6 border-b border-l border-white" />
      <span aria-hidden="true" className="absolute -bottom-3.5 -right-3.5 h-6 w-6 border-b border-r border-white" />
    </>
  )
}

function RecIndicator() {
  return (
    <div className="flex items-center gap-2 font-mono text-[14px] uppercase tracking-[0.1em] text-[#B5B5B5]">
      <span className="h-2 w-2 rounded-full bg-[#FF3B21] animate-[ow-pulse_1.2s_ease-in-out_infinite]" />
      REC
    </div>
  )
}

/**
 * A framed video: thin outline, pause button bottom-right, and a caption row
 * (title · [VOLUME OFF] · year). Plays only while on screen — four autoplaying
 * videos at once would be heavy — and `preload="none"` defers the big files.
 */
function VideoCard({
  v,
  className = '',
  style,
}: {
  v: WorkVideo
  className?: string
  style?: React.CSSProperties
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.3,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (inView && !paused) el.play().catch(() => {})
    else el.pause()
  }, [inView, paused])

  return (
    <div className={`ow-vcard shrink-0 ${className}`} style={style}>
      <div className="relative aspect-[983/515] border border-white/70 bg-black">
        <video
          ref={ref}
          src={v.src}
          muted={muted}
          loop
          playsInline
          preload="none"
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? `Play ${v.title}` : `Pause ${v.title}`}
          className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="white" aria-hidden="true">
            {paused ? (
              <path d="M3 1.5v13l11-6.5z" />
            ) : (
              <path d="M2.5 1h4v14h-4zM9.5 1h4v14h-4z" />
            )}
          </svg>
        </button>
      </div>
      {/* the side rules run down through the caption row, like the reference */}
      <div className="flex items-center justify-between border-x border-white/50 px-5 py-6 font-mono text-[13px] uppercase tracking-[0.1em] text-[#B5B5B5] md:px-6">
        <span>{v.title}</span>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={!muted}
          className="relative px-5 py-3 uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Volume {muted ? 'off' : 'on'}
          <Brackets />
        </button>
        <span>{v.year}</span>
      </div>
    </div>
  )
}

export default function OurWorks({
  projects = DEFAULT_PROJECTS,
  videos = DEFAULT_VIDEOS,
}: {
  projects?: WorkProject[]
  videos?: WorkVideo[]
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const rigRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const stRef = useRef<ScrollTrigger | null>(null)
  const lenisRef = useRef<Lenis | null>(null)

  // read the real width up front: a wrong first guess flips `isTablet`, which
  // re-runs the pin effect AFTER later sections have measured their triggers
  const [vw, setVw] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth))
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    onResize()
    window.addEventListener('resize', onResize)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMq = () => setReduced(mq.matches)
    onMq()
    mq.addEventListener('change', onMq)
    return () => {
      window.removeEventListener('resize', onResize)
      mq.removeEventListener('change', onMq)
    }
  }, [])

  const isTablet = vw < 1024
  const mode: 'static' | 'mobile' | 'pinned' =
    reduced ? 'static' : vw < 768 ? 'mobile' : 'pinned'

  // tablet drops to 5 images; fill config defaults so the motion code below
  // never has to null-check
  const shown = useMemo(() => {
    const list = isTablet ? projects.slice(0, 5) : projects
    return list.map((p, i) => ({
      aspect: '4 / 5',
      width: 460,
      xOffset: ((i * 13) % 50) - 5,
      url: '#work',
      ...p,
    }))
  }, [projects, isTablet])

  useLayoutEffect(() => {
    if (mode !== 'pinned') return
    const section = sectionRef.current
    if (!section) return

    // Lenis gives the horizontal travel its weighted feel; ScrollTrigger stays
    // in sync by updating off Lenis' scroll events on the shared ticker
    const lenis = new Lenis({ lerp: 0.08 })
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    let tick: (() => void) | null = null
    let unmeasure: (() => void) | null = null

    const ctx = gsap.context(() => {
      const type = section.querySelector<HTMLElement>('.ow-type')!
      const full = section.querySelector<HTMLElement>('.ow-full')!
      const line = section.querySelector<HTMLElement>('.ow-line')!
      const echoes = gsap.utils.toArray<HTMLElement>('.ow-echo', section)
      const rigs = gsap.utils.toArray<HTMLElement>('.ow-rig', section)

      // ── start states (translate3d only — position is never animated) ──
      // PROGRESSIVE sliver masks: each copy down the stack shows a LITTLE more of
      // the letterforms than the one above — thin arc-tips at the top, most of a
      // glyph by the bottom — and ONLY the final full line ever shows the whole
      // word. A fixed GAP sits between every row, so they never overlap. Heights
      // are FIXED (no swell), so the slivers stay clean sliver bands.
      const H = window.innerHeight
      const fullH = full.offsetHeight
      // Row heights are measured off the reference (balans.studio): a LINEAR step,
      // 12% → 73% of the full word's height, then the full word. Never animated.
      let stackH = fullH
      echoes.forEach((echo, i) => {
        const h = fullH * (0.1225 + 0.0605 * i)
        gsap.set(echo, { height: h, marginBottom: GAP })
        stackH += h + GAP
      })
      // The type is CLIPPED at a fixed line just above where the full word comes
      // to rest (baseline at 80% of the viewport) — roughly mid-screen. Rows rise
      // up to that line and vanish; nothing ever shows above it, like the reference.
      const edge = Math.max(0, H * 0.8 - fullH - 12)
      gsap.set(section.querySelector('.ow-clip'), { clipPath: `inset(${edge}px 0 0 0)` })
      // start with the top sliver just under the clip line, so the stack is already
      // on screen the moment the section pins (no dead black scroll)
      gsap.set(type, { y: edge + H * 0.03 + stackH - H, force3D: true, willChange: 'transform' })
      // images start OFF THE RIGHT edge (staggered by depth) and travel RIGHT→LEFT
      // from the very start of the scroll — deeper/slower ones begin further out
      rigs.forEach((rig, i) => {
        const d = shown[i]?.depth ?? 1
        gsap.set(rig, { x: `${90 + d * 40}vw`, force3D: true, willChange: 'transform' })
      })
      gsap.set('.ow-caption, .ow-caption2', { opacity: 0, y: 24 })
      gsap.set('.ow-scroll, .ow-rec, .ow-ruler', { opacity: 0 })

      // the video cards ride one horizontal track. It starts with card 0 just off
      // the right edge and ends with the last card centred; card i is centred
      // when track x = cx0 - i * stride, which also drives the ruler below.
      const track = section.querySelector<HTMLElement>('.ow-track')!
      const cards = gsap.utils.toArray<HTMLElement>('.ow-vcard', track)
      const marker = section.querySelector<HTMLElement>('.ow-marker')!
      const plabels = gsap.utils.toArray<HTMLElement>('.ow-plabel', section)
      const cardW = () => cards[0].offsetWidth
      const stride = () => (cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1)
      const cx0 = () => (window.innerWidth - cardW()) / 2
      const endX = () => cx0() - (cards.length - 1) * stride()
      gsap.set(track, { x: () => window.innerWidth, force3D: true, willChange: 'transform' })

      // ── MASTER SCRUB: linear, tracks the wheel 1:1 (Lenis supplies the lerp) ──
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: `+=${PIN_LENGTH}%`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true, // the track's px targets depend on the viewport
          refreshPriority: 1, // earlier on the page than the Skills pin → measured first
          // will-change only while the layers actually move
          onLeave: () => gsap.set([type, line, track, ...rigs], { willChange: 'auto' }),
          onEnterBack: () => gsap.set([type, line, track, ...rigs], { willChange: 'transform' }),
        },
      })
      stRef.current = tl.scrollTrigger ?? null

      // PHASE A — the whole stack rises as ONE block, straight from the first
      // pixel of scroll (it's already on screen when the pin starts). The full
      // word ends with its baseline at ~80% of the viewport, as in the reference.
      tl.to(type, { y: -(H * 0.2), duration: RISE_END }, 0)

      // PHASE B — once the word has landed, the echoes blink out bottom-up
      tl.to(echoes, { opacity: 0, duration: 0.05, stagger: -0.004 }, STACK_END)

      // PHASE C — the word travels left while the video cards slide in over it
      tl.to(line, { xPercent: -75, duration: 0.8 - SETTLE_END }, SETTLE_END)
      tl.fromTo(
        track,
        { x: () => window.innerWidth },
        { x: endX, duration: 1 - VID_START },
        VID_START,
      )

      // images: they come in FROM THE RIGHT starting at the VERY BEGINNING (time 0),
      // not after the word is full — each travels LEFTward across the screen by
      // depth × TRAVEL, deeper ones slower, so they weave through the type.
      shown.forEach((p, i) => {
        const rig = rigs[i]
        if (rig) tl.to(rig, { x: `${90 + p.depth * 40 - TRAVEL * p.depth}vw`, duration: IMG_END }, 0)
      })

      // chrome: SCROLL ▶ cue, REC dot, the two captions, and the video ruler
      const fade = (sel: string, from: number, to: number, y = 0) => {
        tl.to(sel, { opacity: 1, y: 0, duration: 0.05, ease: 'power1.out' }, from)
        tl.to(sel, { opacity: 0, y: -y, duration: 0.05, ease: 'power1.in' }, to)
      }
      fade('.ow-scroll', 0.22, 0.42)
      fade('.ow-rec', 0.25, 0.5)
      fade('.ow-caption', 0.3, 0.52, 12)
      fade('.ow-caption2', 0.26, 0.46, 12)
      // the slow images would otherwise still hang behind the video captions
      tl.to(rigs, { opacity: 0, duration: 0.06 }, IMG_END - 0.08)
      tl.to('.ow-ruler', { opacity: 1, duration: 0.05 }, VID_START + 0.05)

      // ── per-frame loop: velocity-mapped RGB split + center-crossing scale ──
      const st = tl.scrollTrigger!
      const split = rigs.map((rig) => ({
        rig,
        setCyan: gsap.quickSetter(rig.querySelector('.ow-cyan') as HTMLElement, 'x', 'px'),
        setRed: gsap.quickSetter(rig.querySelector('.ow-red') as HTMLElement, 'x', 'px'),
        setScale: gsap.quickSetter(rig.querySelector('.ow-media') as HTMLElement, 'scale'),
        last: NaN,
        off: 0,
      }))
      // ruler: the red marker follows the track; the nearest card's label lights up
      let c0 = 0
      let span = 1
      const measure = () => {
        c0 = cx0()
        span = Math.max(1, (cards.length - 1) * stride())
      }
      measure()
      ScrollTrigger.addEventListener('refresh', measure)
      unmeasure = () => ScrollTrigger.removeEventListener('refresh', measure)

      tick = () => {
        const half = window.innerWidth / 2
        const active = st.isActive
        // not gated on `active`: the pin releases the instant the track lands, and
        // the last scrubbed frame would otherwise leave the marker short of 04
        const prog = gsap.utils.clamp(0, 1, (c0 - Number(gsap.getProperty(track, 'x'))) / span)
        marker.style.left = `${prog * 100}%`
        const idx = Math.round(prog * (cards.length - 1))
        plabels.forEach((l, i) => (l.style.opacity = i === idx ? '1' : '0.4'))
        for (const s of split) {
          const x = Number(gsap.getProperty(s.rig, 'x'))
          if (Number.isNaN(s.last)) s.last = x
          // offset follows this frame's velocity, decaying to 0 at rest
          const target = active ? gsap.utils.clamp(-6, 6, (x - s.last) * 0.35) : 0
          s.last = x
          s.off += (target - s.off) * 0.18
          const v = Math.abs(s.off) < 0.02 ? 0 : s.off
          s.setCyan(v)
          s.setRed(-v)
          if (active) {
            // subtle settle: 1.06 at the edges → 1.0 crossing the center
            const r = s.rig.getBoundingClientRect()
            const d = Math.min(1, Math.abs(r.left + r.width / 2 - half) / half)
            s.setScale(1 + 0.06 * d)
          }
        }
      }
      gsap.ticker.add(tick)
    }, section)

    // if this pin was (re)created after a later section's trigger, re-measure
    // everything so that section's start includes our pin spacer
    ScrollTrigger.refresh()

    return () => {
      if (tick) gsap.ticker.remove(tick)
      unmeasure?.()
      ctx.revert()
      gsap.ticker.remove(raf)
      lenis.destroy()
      lenisRef.current = null
      stRef.current = null
    }
  }, [mode, shown])

  // keyboard access: focusing a project drives the pinned track to the scroll
  // position where that project is centred in the viewport
  const focusProject = (i: number) => {
    const st = stRef.current
    const rig = rigRefs.current[i]
    const p = shown[i]
    if (!st || !rig || !p) return
    const halfVW = (rig.offsetWidth / 2 / window.innerWidth) * 100
    // the image travels x: startX → startX − TRAVEL·depth (right→left) over the
    // first IMG_END of the timeline. Solve for the t that puts its centre at 50vw.
    const startX = 90 + p.depth * 40
    const xCenter = 50 - p.xOffset - halfVW
    const t = gsap.utils.clamp(0, 1, (startX - xCenter) / (TRAVEL * p.depth)) * IMG_END
    const y = st.start + t * (st.end - st.start)
    if (lenisRef.current) lenisRef.current.scrollTo(y)
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  /* ─────────────── reduced motion: static type + simple grid ─────────────── */
  if (mode === 'static') {
    return (
      <section
        id="work"
        aria-label="Our works — selected projects"
        className="relative z-10 overflow-hidden bg-[#0A0A0A] py-24 text-white"
      >
        <h2 aria-label="Our works" className="pointer-events-none select-none">
          <span aria-hidden="true" className={`${TYPE_CLS} -ml-[6vw]`}>
            OUR WORKS
          </span>
        </h2>
        <p className="mt-8 max-w-[520px] px-6 text-[20px] leading-relaxed text-[#B5B5B5] md:px-10">
          {CAPTION}
        </p>
        <div className="mt-16 grid grid-cols-1 gap-14 px-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <a
              key={p.id}
              href={p.url}
              aria-label={`${p.title} — ${p.client}`}
              className="group relative block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <div className="relative w-full bg-[#161616]" style={{ aspectRatio: p.aspect }}>
                <img
                  src={p.image}
                  alt={`${p.title} — ${p.client}`}
                  loading="lazy"
                  style={BLUR_STYLE}
                  ref={(el) => {
                    if (el?.complete) revealImg(el)
                  }}
                  onLoad={(e) => revealImg(e.currentTarget)}
                  className="h-full w-full object-cover"
                />
                <Brackets />
              </div>
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.1em] text-[#B5B5B5]">
                {p.title} — {p.client}
              </p>
            </a>
          ))}
        </div>
        <div className="mt-16 grid grid-cols-1 gap-14 px-10 lg:grid-cols-2">
          {videos.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </div>
      </section>
    )
  }

  /* ───────── mobile: marquee type + native snap carousel, no pin ───────── */
  if (mode === 'mobile') {
    return (
      <section
        id="work"
        aria-label="Our works — selected projects"
        className="relative z-10 overflow-hidden bg-[#0A0A0A] py-20 text-white"
      >
        <h2 aria-label="Our works" className="pointer-events-none select-none overflow-hidden">
          <div aria-hidden="true" className="flex w-max animate-[ow-marquee_30s_linear_infinite]">
            {[0, 1].map((k) => (
              <span key={k} className={`${TYPE_CLS} pr-[8vw]`}>
                OUR WORKS
              </span>
            ))}
          </div>
        </h2>

        <div className="mt-10 flex snap-x snap-mandatory gap-10 overflow-x-auto px-6 pb-6 pt-4">
          {shown.map((p) => (
            <a
              key={p.id}
              href={p.url}
              aria-label={`${p.title} — ${p.client}`}
              className="relative block w-[78vw] shrink-0 snap-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <div className="relative w-full bg-[#161616]" style={{ aspectRatio: p.aspect }}>
                <img
                  src={p.image}
                  alt={`${p.title} — ${p.client}`}
                  loading="lazy"
                  style={BLUR_STYLE}
                  ref={(el) => {
                    if (el?.complete) revealImg(el)
                  }}
                  onLoad={(e) => revealImg(e.currentTarget)}
                  className="h-full w-full object-cover"
                />
                <Brackets />
              </div>
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.1em] text-[#B5B5B5]">
                {p.title} — {p.client}
              </p>
            </a>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-10 px-6">
          {videos.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </div>

        <p className="mt-6 max-w-[520px] px-6 text-[17px] leading-relaxed text-[#B5B5B5]">
          {CAPTION}
        </p>
        <div className="mt-8 flex justify-center">
          <RecIndicator />
        </div>
      </section>
    )
  }

  /* ─────────────────────── desktop / tablet: pinned ─────────────────────── */
  return (
    <section
      id="work"
      ref={sectionRef}
      aria-label="Our works — selected projects"
      className="relative z-10 bg-[#0A0A0A] text-white"
    >
      <div className="relative h-screen overflow-hidden">
        {/* ── THE TYPE — "OUR WORKS" repeated 12 times, bottom-anchored:
            11 sliver echoes (only the letter-tops show through thin masks)
            and the LAST copy in full. On scroll each copy rises one by one,
            then the echoes blink out and the surviving full line rides to the
            centre and travels sideways. z-20 keeps 'behind' images (z-10)
            occluded by the glyphs while 'front' images (z-30) pass over. ── */}
        <div className="ow-clip pointer-events-none absolute inset-0 z-20">
          <h2
            aria-label="Our works"
            className="ow-type absolute bottom-0 left-[7vw] select-none"
          >
            {Array.from({ length: COPIES - 1 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="ow-echo overflow-hidden">
                <span className={TYPE_CLS}>OUR WORKS</span>
              </div>
            ))}
            {/* the last copy — the only one ever seen in full */}
            <div className="ow-full overflow-hidden">
              <span aria-hidden="true" className={`ow-line ${TYPE_CLS}`}>
                OUR WORKS
              </span>
            </div>
          </h2>
        </div>

        {/* ── PROJECT RIGS — scattered vertically, parallax depths, z-woven ── */}
        {shown.map((p, i) => (
          <a
            key={p.id}
            ref={(el) => {
              rigRefs.current[i] = el
            }}
            href={p.url}
            onFocus={() => focusProject(i)}
            aria-label={`${p.title} — ${p.client}`}
            className={`ow-rig absolute block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              p.layer === 'front' ? 'z-30' : 'z-10'
            }`}
            style={{
              top: `${p.yOffset}vh`,
              left: `${p.xOffset}vw`,
              width: isTablet ? `min(${p.width}px, 300px)` : `min(${p.width}px, 34vw)`,
            }}
          >
            <div className="ow-media relative w-full bg-[#161616]" style={{ aspectRatio: p.aspect }}>
              {/* RGB-split layers — invisible at rest, smeared by velocity */}
              <img
                src={p.image}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="ow-cyan pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
                style={{ filter: 'sepia(1) saturate(5) hue-rotate(130deg)', opacity: 0.65 }}
              />
              <img
                src={p.image}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="ow-red pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
                style={{ filter: 'sepia(1) saturate(5) hue-rotate(-50deg)', opacity: 0.65 }}
              />
              <img
                src={p.image}
                alt={`${p.title} — ${p.client}`}
                loading="lazy"
                style={BLUR_STYLE}
                ref={(el) => {
                    if (el?.complete) revealImg(el)
                  }}
                onLoad={(e) => revealImg(e.currentTarget)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <Brackets />
            </div>
          </a>
        ))}

        {/* ── VIDEO TRACK — cards slide in from the right over the word (z-35:
            above the front images + type, below the header and chrome) ── */}
        <div
          className="ow-track absolute left-0 top-[11vh] z-[35] flex gap-[7vw]"
          style={{ width: 'max-content' }}
        >
          {videos.map((v) => (
            <VideoCard key={v.id} v={v} style={{ width: 'min(64vw, 118vh)' }} />
          ))}
        </div>

        {/* ── CHROME ── */}
        {/* SCROLL ▶ cue, upper-left of the word */}
        <div className="ow-scroll absolute left-[24vw] top-[24vh] z-40 flex items-center gap-3 font-mono text-[14px] uppercase tracking-[0.1em] text-white">
          Scroll
          <span className="h-0 w-0 border-y-[7px] border-l-[7px] border-y-transparent border-l-[#FF3B21] animate-[ow-nudge_1.2s_ease-in-out_infinite]" />
        </div>
        {/* REC dot, bottom-centre */}
        <div className="ow-rec absolute bottom-[7vh] left-1/2 z-40 -translate-x-1/2">
          <RecIndicator />
        </div>
        {/* body line, bottom-left */}
        <p className="ow-caption absolute bottom-[10%] left-6 z-40 max-w-[520px] text-[20px] leading-relaxed text-[#B5B5B5] md:left-[17vw]">
          {CAPTION}
        </p>
        {/* second line, upper-right */}
        <p className="ow-caption2 absolute left-[54vw] top-[17vh] z-40 max-w-[360px] text-[20px] leading-relaxed text-[#B5B5B5]">
          {CAPTION2}
        </p>
        {/* video ruler — ticks, one label per card, red marker follows the track */}
        <div
          aria-hidden="true"
          className="ow-ruler pointer-events-none absolute bottom-[3vh] left-1/2 z-40 w-[28vw] -translate-x-1/2"
        >
          <div
            className="relative h-3 w-full"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.55) 0 1px, transparent 1px 8px)',
            }}
          >
            <span className="ow-marker absolute -top-1 h-5 w-px bg-[#FF3B21]" style={{ left: 0 }} />
          </div>
          <div className="relative mt-2 h-5 font-mono text-[14px] text-white">
            {videos.map((v, i) => (
              <span
                key={v.id}
                className="ow-plabel absolute -translate-x-1/2 opacity-40"
                style={{ left: `${(i / Math.max(1, videos.length - 1)) * 100}%` }}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
