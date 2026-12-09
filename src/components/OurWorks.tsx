import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import { createPortal } from 'react-dom'
import { SiApple, SiGoogleplay } from 'react-icons/si'
import './OurWorks.css'

export type WorkProject = {
  id: string
  title: string
  client: string
  image: string
  url?: string
  video?: string
  stores?: { googlePlay: string; appStore?: string }
}
export type WorkVideo = { id: string; title: string; year: string; src: string }
type GalleryProject = WorkProject & { video?: string }

const DEFAULT_PROJECTS: WorkProject[] = [
  { id: 'creasume', title: 'Creasume', client: 'Creator platform', image: '/work/creasume.jpg', video: '/projects/Creasume-Spatial-Showcase (1).mp4', url: 'https://creasume.com' },
  { id: 'shandeep', title: 'ShanDeep', client: 'Search to tender', image: '/work/shandeep.jpg', video: '/projects/ShanDeep-Search-to-Tender.mp4', url: 'https://www.procure-brain.in/' },
  { id: 'ugcad', title: 'UGCad', client: 'UGC marketplace', image: '/work/ugcad.jpg', video: '/projects/UGCad-Website-Interaction-Cut.mp4', url: 'https://ugcad.io/' },
  { id: 'homingo-customer-pro', title: 'Homingo App', client: 'Customer and professional apps', image: '/work/homingo-customer-pro.jpg', video: '/projects/Homingo-Customer-and-Pro.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.homingo&hl=en_IN', appStore: 'https://apps.apple.com/in/app/homingo/id6807281603' } },
  { id: 'ugcad-app', title: 'UGCad App', client: 'App design', image: '/work/ugcad-app.jpg', video: '/projects/UGCad-App-Design-Showcase.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.ugcapp&hl=en_IN', appStore: 'https://apps.apple.com/in/app/ugcad/id6808193338' } },
  { id: 'denz', title: 'DenZ', client: 'Website design', image: '/work/denz.jpg', video: '/projects/DenZ-Website-Design-Clean-Cut.mp4', url: 'https://www.denzlabel.com/' },
  { id: 'homingo-portfolio', title: 'Homingo Portfolio', client: 'Portfolio showcase', image: '/work/homingo-portfolio.jpg', video: '/projects/Homingo-Portfolio-Showcase.mp4', url: 'https://itshomingo.com/' },
  { id: 'actipro', title: 'Actipro', client: 'Website design', image: '/work/actipro.jpg', video: '/projects/Actipro-Website-Design-Showcase.mp4', url: 'https://actiprofoods.com/' },
  { id: 'coracure-app', title: 'CoraCure App', client: 'Patient and doctor apps', image: '/work/coracure-app.jpg', video: '/projects/CoraCure-Patient-and-Doctor-Apps-Final.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.coracure.doctor&hl=en_IN' } },
  { id: 'coracure-portfolio', title: 'CoraCure Portfolio', client: 'Portfolio showcase', image: '/work/coracure-portfolio.jpg', video: '/projects/CoraCure-Portfolio-Showcase.mp4', url: 'https://coracure.in/' },
]
const DEFAULT_VIDEOS: WorkVideo[] = []
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const distance = (index: number, position: number) => index - position

function ProjectTitle({ title }: { title: string }) {
  return <>{Array.from(title).map((letter, index) => letter.toLowerCase() === 'o'
    ? <em key={index}>{letter}</em>
    : <span key={index}>{letter}</span>)}</>
}

function StoreChooser({ project, close }: { project: WorkProject; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const isUgcad = project.id === 'ugcad-app'
  const isHomingo = project.id === 'homingo-customer-pro'
  const isCoracure = project.id === 'coracure-app'
  const isCompact = isUgcad || isHomingo || isCoracure
  useEffect(() => {
    const element = dialog.current
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element?.showModal()
    return () => {
      element?.close()
      document.body.style.overflow = previousOverflow
      previousFocus?.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <dialog ref={dialog} className={`work-store-dialog${isCompact ? ' is-compact' : ''}${isUgcad ? ' is-ugcad' : ''}${isHomingo ? ' is-homingo' : ''}${isCoracure ? ' is-coracure' : ''}`} aria-labelledby="work-store-title" aria-describedby="work-store-description"
      style={{ '--store-accent': project.id.startsWith('homingo') ? '#c0d3ac' : project.id.startsWith('ugcad') ? '#b6aff2' : '#9fcfc0' } as CSSProperties}
      onCancel={close} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="work-store-layout">
        <button className="work-store-close" onClick={close} aria-label="Close store chooser"><span aria-hidden="true">×</span></button>
        {!isCompact && <div className="work-store-art">
          <span className="work-store-art-label">SELECTED WORK / MOBILE</span>
          <span className="work-store-art-type" aria-hidden="true">APP</span>
          <img src={project.image} alt={`${project.title} preview`} className="work-store-preview" />
          <span className="work-store-art-caption">{project.client}<span aria-hidden="true">↗</span></span>
        </div>}
        <div className="work-store-content">
        <p className="work-store-eyebrow"><span aria-hidden="true" />GET THE APP</p>
        <h2 id="work-store-title">{isCompact ? 'Get the app' : project.title}</h2>
        <p id="work-store-description">{isCompact ? `Choose a store for ${project.title}.` : 'Choose your platform. Take a closer look.'}</p>
        <div className="work-store-options">
          <a href={project.stores!.googlePlay} target="_blank" rel="noopener noreferrer" onClick={close}>
            <span className="work-store-icon">{isCompact ? <svg viewBox="0 0 40 44" aria-hidden="true"><path fill="#22b8ef" d="M3 2v40l20-20Z" /><path fill="#33d77b" d="m3 2 25 14-8 7Z" /><path fill="#ffd336" d="m28 16 10 6-10 6-8-6Z" /><path fill="#f44255" d="M3 42 28 28l-8-7Z" /></svg> : <SiGoogleplay aria-hidden="true" />}</span><span><small>EXPLORE ON</small><strong>Google Play</strong></span><span className="work-store-arrow" aria-hidden="true">↗</span>
          </a>
          {project.stores!.appStore && <a href={project.stores!.appStore} target="_blank" rel="noopener noreferrer" onClick={close}>
            <span className="work-store-icon"><SiApple aria-hidden="true" /></span><span><small>EXPLORE ON</small><strong>App Store</strong></span><span className="work-store-arrow" aria-hidden="true">↗</span>
          </a>}
          {isCoracure && !project.stores!.appStore && <div className="work-store-pending" aria-label="App Store release under review">
            <span className="work-store-icon"><SiApple aria-hidden="true" /></span><span><strong>App Store</strong><small>Under review</small></span>
          </div>}
        </div>
        <p className="work-store-note">{project.stores!.appStore ? 'Available for Android & iPhone.' : 'App Store release under review.'}</p>
        </div>
      </div>
    </dialog>, document.body,
  )
}

const GalleryCard = memo(function GalleryCard({ project, index, total, position, stride, active, settled, visible, reduced, select, chooseApp }: {
  project: GalleryProject
  index: number
  total: number
  position: MotionValue<number>
  stride: number
  active: boolean
  settled: boolean
  visible: boolean
  reduced: boolean
  select: (index: number) => void
  chooseApp: (project: WorkProject) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const transform = useTransform(position, value => {
    const offset = total === 1 ? 0 : distance(index, value)
    const lift = reduced ? 0 : -Math.min(Math.abs(offset), 1.5) * 12
    const angle = reduced ? 0 : clamp(offset, -1.3, 1.3) * -18
    return `translate3d(${offset * stride}px, ${lift}px, 0) rotateY(${angle}deg)`
  })
  const videoVisible = !!project.video && active && settled

  useEffect(() => {
    const element = video.current
    if (!element) return
    let timer = 0
    const syncPlayback = () => {
      window.clearTimeout(timer)
      if (videoVisible && visible && !paused && !reduced && !document.hidden) {
        timer = window.setTimeout(() => { element.play().catch(() => {}) }, 180)
      } else element.pause()
    }
    syncPlayback()
    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      window.clearTimeout(timer)
      element.pause()
      document.removeEventListener('visibilitychange', syncPlayback)
    }
  }, [videoVisible, visible, paused, reduced])

  return (
    <motion.div
      className={`work-card${active ? ' is-active' : ''}`}
      style={{ transform, zIndex: active ? 20 : 10 }}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}: ${project.title}`}
      aria-hidden={!active}
    >
      <img
        className="work-card-poster"
        src={project.image}
        alt=""
        draggable={false}
        decoding="async"
      />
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
      {active && project.stores && <button className="work-app-trigger" onClick={() => chooseApp(project)} aria-label={`Choose a store for ${project.title}`} aria-haspopup="dialog">
        View app <span aria-hidden="true">↗</span>
      </button>}
      {!active && <button className="work-card-select" tabIndex={-1} onClick={() => select(index)} aria-label={`Show ${project.title}`} />}
      {active && project.video && <button className="work-video-toggle" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play preview' : 'Pause preview'}>
        {paused ? 'Play' : 'Pause'} <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>
      </button>}
    </motion.div>
  )
})

export default function OurWorks({ projects = DEFAULT_PROJECTS, videos = DEFAULT_VIDEOS }: { projects?: WorkProject[]; videos?: WorkVideo[] }) {
  const [storeProject, setStoreProject] = useState<WorkProject | null>(null)
  const chooseApp = useCallback((project: WorkProject) => setStoreProject(project), [])
  const closeStore = useCallback(() => setStoreProject(null), [])
  const items = useMemo<GalleryProject[]>(() => [
    ...projects,
    ...videos.map(video => ({
      id: `video-${video.id}`,
      title: video.title,
      client: `Motion / ${video.year}`,
      image: `/work/${video.id}.jpg`,
      video: video.src,
    })),
  ], [projects, videos])
  const total = items.length
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const gallery = useRef<HTMLDivElement>(null)
  const geometry = useRef({ start: 0, travel: 0 })
  const position = useMotionValue(0)
  const positionAnimation = useRef<{ stop: () => void } | null>(null)
  const target = useRef(0)
  const scrollTarget = useRef(0)
  const activeRef = useRef(0)
  const settledRef = useRef(true)
  const gesture = useRef<{ id: number; x: number; y: number; position: number; time: number; dragging: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const reduced = !!useReducedMotion()
  const [height, setHeight] = useState(() => typeof window === 'undefined' ? 900 : window.innerHeight)
  const [width, setWidth] = useState(() => typeof window === 'undefined' ? 1440 : window.innerWidth)
  const [active, setActive] = useState(0)
  const [settled, setSettled] = useState(true)
  const [visible, setVisible] = useState(false)
  const [dragging, setDragging] = useState(false)
  const updateSettled = useCallback((value: boolean) => {
    if (settledRef.current === value) return
    settledRef.current = value
    setSettled(value)
  }, [])
  const cardWidth = width < 640 ? Math.min(width * 0.78, Math.max(200, (height - 250) / 0.7)) : Math.min(width * 0.58, 1100, Math.max(320, (height - 250) / 0.565))
  const stride = cardWidth + width * 0.035
  const renderRadius = Math.max(1, Math.floor((width + cardWidth) / (2 * stride) + 0.5))

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    resize.observe(element)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '0px' })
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
      if (Math.abs(value - scrollTarget.current) < 0.001) return
      scrollTarget.current = value
      target.current = Math.round(value)
      positionAnimation.current?.stop()
      position.set(value)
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
    if (activeRef.current !== nearest) {
      activeRef.current = nearest
      setActive(nearest)
    }
    const isSettled = Math.abs(value - nearest) < 0.035
    updateSettled(isSettled)
  })

  const settle = useCallback((next: number) => {
    if (!total) return
    const bounded = clamp(next, 0, total - 1)
    target.current = bounded
    scrollTarget.current = bounded
    updateSettled(false)
    if (total > 1) {
      const { start, travel } = geometry.current
      // The pinned view stays in place while its page position catches up.
      window.scrollTo({ top: start + bounded / (total - 1) * travel, behavior: 'instant' })
    }
    positionAnimation.current?.stop()
    if (reduced) {
      position.jump(bounded)
      updateSettled(true)
    } else {
      positionAnimation.current = animate(position, bounded, {
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => updateSettled(true),
      })
    }
  }, [total, reduced, position, updateSettled])

  useEffect(() => () => positionAnimation.current?.stop(), [])

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || total < 2 || (event.target as HTMLElement).closest('.work-video-toggle, .work-app-trigger')) return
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
      positionAnimation.current?.stop()
      position.jump(position.get())
      event.currentTarget.setPointerCapture(event.pointerId)
      setDragging(true)
      updateSettled(false)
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
        <span className="work-edition">SELECTED WORK / 01 to {String(total).padStart(2, '0')}</span>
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
          {items.map((project, index) => Math.abs(distance(index, active)) <= renderRadius && <GalleryCard
            key={project.id}
            project={project}
            index={index}
            total={total}
            position={position}
            stride={stride}
            active={index === active}
            settled={index === active && settled && !dragging}
            visible={visible}
            reduced={reduced}
            select={settle}
            chooseApp={chooseApp}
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
      {storeProject && <StoreChooser project={storeProject} close={closeStore} />}
    </section>
  )
}
