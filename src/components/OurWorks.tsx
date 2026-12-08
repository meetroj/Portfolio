import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue, type MotionStyle } from 'framer-motion'
import './OurWorks.css'

export type WorkProject = {
  id: string
  title: string
  client: string
  image: string
  url?: string
}
export type WorkVideo = { id: string; title: string; year: string; src: string }
type GalleryProject = WorkProject & { video?: string }

const DEFAULT_PROJECTS: WorkProject[] = [
  { id: 'creasume', title: 'Creasume', client: 'Creator platform', image: '/work/creasume.jpg', url: 'https://creasume.com' },
  { id: 'ugcad', title: 'UGCad.io', client: 'UGC marketplace', image: '/work/ugcad.jpg', url: 'http://ugcad.io' },
  { id: 'showreel', title: 'Showreel', client: 'Personal', image: '/showreel-tux.jpeg' },
  { id: 'studio', title: 'Studio', client: 'Editorial', image: '/hover/3.jpeg' },
  { id: 'portrait', title: 'Portrait', client: 'Editorial', image: '/showreel-poster.jpeg' },
  { id: 'field', title: 'Field notes', client: 'Editorial', image: '/hover/5.jpeg' },
]
const DEFAULT_VIDEOS: WorkVideo[] = [
  { id: 'creasume', title: 'Creasume', year: '2025', src: '/creasume2.mp4' },
  { id: 'ugcad', title: 'UGCad.io', year: '2025', src: '/ugc2.mp4' },
  { id: 'creasume-app', title: 'Creasume — App', year: '2025', src: '/creasume.mp4' },
  { id: 'ugcad-feed', title: 'UGCad — Feed', year: '2025', src: '/ugcad.mp4' },
]
const SLICES = 64
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const distance = (index: number, position: number) => index - position

function ProjectTitle({ title }: { title: string }) {
  return <>{Array.from(title).map((letter, index) => letter.toLowerCase() === 'o'
    ? <em key={index}>{letter}</em>
    : <span key={index}>{letter}</span>)}</>
}

function GalleryCard({ project, index, total, position, stride, active, settled, visible, reduced, select }: {
  project: GalleryProject
  index: number
  total: number
  position: MotionValue<number>
  stride: number
  active: boolean
  settled: boolean
  visible: boolean
  reduced: boolean
  select: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const delta = useTransform(position, value => total === 1 ? 0 : distance(index, value))
  const x = useTransform(delta, value => value * stride)
  const bend = useTransform(delta, value => reduced ? 0 : clamp(value, -1, 1))
  const rotateY = useTransform(delta, value => reduced ? 0 : clamp(value, -1.3, 1.3) * -18)
  const y = useTransform(delta, value => reduced ? 0 : -Math.min(Math.abs(value), 1.5) * 12)
  const filter = useTransform(delta, value => `blur(${reduced ? 0 : Math.min(Math.abs(value), 1) ** 1.5 * 3.2}px)`)
  const opacity = useTransform(delta, value => 1 - Math.min(Math.abs(value), 2) * 0.13)
  const zIndex = useTransform(delta, value => Math.round(10 - Math.abs(value) * 3))
  const visibility = useTransform(delta, value => Math.abs(value) > 1.8 ? 'hidden' : 'visible')
  const videoVisible = !!project.video && active && settled

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (videoVisible && visible && !paused && !reduced) element.play().catch(() => {})
    else element.pause()
  }, [videoVisible, visible, paused, reduced])

  return (
    <motion.div
      className={`work-card${active ? ' is-active' : ''}`}
      style={{ x, y, rotateY, filter, opacity, zIndex, visibility, '--card-bend': bend } as MotionStyle}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}: ${project.title}`}
      aria-hidden={!active}
    >
      <div className="work-card-surface" aria-hidden="true">
        {Array.from({ length: SLICES }, (_, slice) => (
          <span
            className="work-card-strip"
            key={slice}
            style={{
              '--strip-position': slice / (SLICES - 1) * 2 - 1,
              left: `${slice / SLICES * 100}%`,
              width: `${100 / SLICES + 0.06}%`,
              backgroundImage: `url(${JSON.stringify(project.image)})`,
              backgroundSize: `${SLICES * 100}% 100%`,
              backgroundPosition: `${slice / (SLICES - 1) * 100}% center`,
            } as CSSProperties}
          />
        ))}
      </div>
      {project.video && active && <video
        ref={video}
        className={`work-card-video${videoVisible ? ' is-visible' : ''}`}
        src={project.video}
        poster={project.image}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${project.title} project preview`}
      />}
      {active && project.url && <a draggable={false} className="work-card-link" href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${project.title}`}>
        <span>View project <span aria-hidden="true">↗</span></span>
      </a>}
      {!active && <button className="work-card-select" tabIndex={-1} onClick={select} aria-label={`Show ${project.title}`} />}
      {active && project.video && <button className="work-video-toggle" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play preview' : 'Pause preview'}>
        {paused ? 'Play' : 'Pause'} <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>
      </button>}
    </motion.div>
  )
}

export default function OurWorks({ projects = DEFAULT_PROJECTS, videos = DEFAULT_VIDEOS }: { projects?: WorkProject[]; videos?: WorkVideo[] }) {
  const items: GalleryProject[] = [
    ...projects,
    ...videos.map(video => ({
      id: `video-${video.id}`,
      title: video.title,
      client: `Motion / ${video.year}`,
      image: `/work/${video.id}.jpg`,
      video: video.src,
    })),
  ]
  const total = items.length
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const gallery = useRef<HTMLDivElement>(null)
  const geometry = useRef({ start: 0, travel: 0 })
  const position = useSpring(0, { stiffness: 170, damping: 30, mass: 0.8 })
  const target = useRef(0)
  const gesture = useRef<{ id: number; x: number; y: number; position: number; time: number; dragging: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const reduced = !!useReducedMotion()
  const [height, setHeight] = useState(() => typeof window === 'undefined' ? 900 : window.innerHeight)
  const [width, setWidth] = useState(() => typeof window === 'undefined' ? 1440 : window.innerWidth)
  const [active, setActive] = useState(0)
  const [settled, setSettled] = useState(true)
  const [visible, setVisible] = useState(false)
  const [dragging, setDragging] = useState(false)
  const cardWidth = width < 640 ? Math.min(width * 0.78, Math.max(200, (height - 250) / 0.7)) : Math.min(width * 0.58, 1100, Math.max(320, (height - 250) / 0.565))
  const stride = cardWidth + width * 0.035

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    resize.observe(element)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '200px' })
    observer.observe(element)
    const onResize = () => setHeight(window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => { resize.disconnect(); observer.disconnect(); window.removeEventListener('resize', onResize) }
  }, [])

  // A native sticky gallery turns the page's vertical travel into slide travel.
  // Its spacer contains one scroll interval per project, including the last one.
  useLayoutEffect(() => {
    const container = track.current
    const pinned = gallery.current
    if (!container || !pinned || total < 2) return
    let frame = 0
    const sync = () => {
      frame = 0
      if (gesture.current?.dragging) return
      const { start, travel } = geometry.current
      const value = clamp((window.scrollY - start) / travel * (total - 1), 0, total - 1)
      target.current = Math.round(value)
      if (reduced) position.jump(value)
      else position.set(value)
    }
    const measure = () => {
      const galleryHeight = pinned.offsetHeight
      const top = Math.max(80, (window.innerHeight - galleryHeight) / 2)
      const travel = Math.max(440, window.innerHeight * 0.8) * (total - 1)
      container.style.height = `${galleryHeight + travel}px`
      container.style.setProperty('--work-pin-top', `${top}px`)
      geometry.current = { start: container.getBoundingClientRect().top + window.scrollY - top, travel }
      sync()
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(pinned)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
      cancelAnimationFrame(frame)
    }
  }, [total, cardWidth, reduced, position])

  useMotionValueEvent(position, 'change', value => {
    const nearest = clamp(Math.round(value), 0, Math.max(0, total - 1))
    setActive(previous => previous === nearest ? previous : nearest)
    const isSettled = Math.abs(value - nearest) < 0.035
    setSettled(previous => previous === isSettled ? previous : isSettled)
  })

  const settle = (next: number) => {
    if (!total) return
    const bounded = clamp(next, 0, total - 1)
    target.current = bounded
    setSettled(false)
    if (total > 1) {
      const { start, travel } = geometry.current
      // The pinned view stays in place while its page position catches up.
      window.scrollTo({ top: start + bounded / (total - 1) * travel, behavior: 'instant' })
    }
    if (reduced) position.jump(bounded)
    else position.set(bounded)
  }

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || total < 2 || (event.target as HTMLElement).closest('.work-video-toggle')) return
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, position: position.get(), time: performance.now(), dragging: false }
  }
  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (!current.dragging) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { gesture.current = null; return }
      if (Math.abs(dx) < 8) return
      current.dragging = true
      position.jump(position.get())
      event.currentTarget.setPointerCapture(event.pointerId)
      setDragging(true)
      setSettled(false)
    }
    position.jump(clamp(current.position - clamp(dx / stride, -1.5, 1.5), 0, total - 1))
  }
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = gesture.current
    if (!current || current.id !== event.pointerId) return
    gesture.current = null
    if (!current.dragging) return
    suppressClickUntil.current = performance.now() + 400
    setDragging(false)
    const elapsed = Math.max(1, performance.now() - current.time)
    const velocity = (current.x - event.clientX) / elapsed / stride
    const next = cancelled ? target.current : Math.round(position.get() + clamp(velocity * 180, -0.65, 0.65))
    settle(next)
  }

  if (!total) return null
  const selected = items[active % total]

  return (
    <section id="work" className="curved-work" aria-labelledby="work-heading">
      <div className="work-intro">
        <p className="work-eyebrow">A FEW THINGS I'VE PUT INTO THE WORLD</p>
        <span className="work-edition">SELECTED WORK / 01—{String(total).padStart(2, '0')}</span>
      </div>
      <h2 id="work-heading" className="work-heading" aria-label="Work"><span aria-hidden="true">W<em>O</em>RK</span></h2>
      <div className="work-scroll-track" ref={track}>
      <div className="work-gallery" ref={gallery}>
        <div className="work-project-heading" aria-live="polite" aria-atomic="true">
          <h3><ProjectTitle title={selected.title} /></h3>
          <p>{selected.client}</p>
        </div>
        <div
          ref={stage}
          className={`work-stage${dragging ? ' is-dragging' : ''}`}
          style={{ '--work-card-width': `${cardWidth}px` } as CSSProperties}
          role="region"
          aria-roledescription="carousel"
          aria-label="Selected projects. Scroll, swipe, or use arrow keys to browse."
          tabIndex={0}
          onDragStart={event => event.preventDefault()}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={event => endDrag(event)}
          onPointerCancel={event => endDrag(event, true)}
          onLostPointerCapture={event => {
            // Touch starts with implicit capture on the card. Its release bubbles
            // when we capture on the stage; only a stage capture loss cancels us.
            if (event.target === event.currentTarget) endDrag(event, true)
          }}
          onClickCapture={event => {
            if (event.detail && performance.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation() }
          }}
          onKeyDown={event => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
              event.preventDefault()
              settle(target.current + (event.key === 'ArrowRight' ? 1 : -1))
            } else if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault()
              settle(event.key === 'Home' ? 0 : total - 1)
            }
          }}
        >
          {items.map((project, index) => Math.abs(distance(index, active)) <= 2 && <GalleryCard
            key={project.id}
            project={project}
            index={index}
            total={total}
            position={position}
            stride={stride}
            active={index === active}
            settled={settled && !dragging}
            visible={visible}
            reduced={reduced}
            select={() => settle(index)}
          />)}
        </div>
        <div className="work-gallery-footer">
          <p className="work-swipe-hint"><span aria-hidden="true">↔</span> SCROLL TO EXPLORE</p>
          <p className="work-pagination" aria-label={`Project ${active + 1} of ${total}`}><span>{String(active + 1).padStart(2, '0')}</span><span className="work-pagination-divider">/</span>{String(total).padStart(2, '0')}</p>
          <div className="work-controls">
            <button onClick={() => settle(target.current - 1)} aria-label="Previous project" disabled={active === 0}>←</button>
            <button onClick={() => settle(target.current + 1)} aria-label="Next project" disabled={active === total - 1}>→</button>
          </div>
        </div>
      </div>
      </div>
      <div className="work-outro"><span>DESIGNED WITH INTENTION. BUILT TO WORK.</span><span>KEEP EXPLORING ↓</span></div>
    </section>
  )
}
