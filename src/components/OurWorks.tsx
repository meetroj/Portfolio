import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { createPortal } from 'react-dom'
import { SiApple, SiGoogleplay } from 'react-icons/si'
import CurvedProjectMedia from './CurvedProjectMedia'
import './OurWorks.css'
import useMobileLayout from '../useMobileLayout'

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
  { id: 'creasume', title: 'Creasume', client: 'Web design & frontend development', image: '/work/creasume.jpg', video: '/projects/Creasume-Website-Editorial-Cut.mp4', url: 'https://creasume.com' },
  { id: 'shandeep', title: 'ShanDeep', client: 'Web design & frontend development', image: '/work/shandeep.jpg', video: '/projects/ShanDeep-Search-to-Tender.mp4', url: 'https://www.procure-brain.in/' },
  { id: 'ugcad', title: 'UGCad', client: 'Web design & frontend development', image: '/work/ugcad.jpg', video: '/projects/UGCad-Website-Interaction-Cut.mp4', url: 'https://ugcad.io/' },
  { id: 'homingo-customer-pro', title: 'Homingo App', client: 'Customer & pro Android app design & development', image: '/work/homingo-customer-pro.jpg', video: '/projects/Homingo-Customer-and-Pro.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.homingo&hl=en_IN', appStore: 'https://apps.apple.com/in/app/homingo/id6807281603' } },
  { id: 'ugcad-app', title: 'UGCad App', client: 'Android app design & development', image: '/work/ugcad-app.jpg', video: '/projects/UGCad-App-Design-Showcase.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.ugcapp&hl=en_IN', appStore: 'https://apps.apple.com/in/app/ugcad/id6808193338' } },
  { id: 'denz', title: 'DenZ', client: 'Web design & frontend development', image: '/work/denz.jpg', video: '/projects/DenZ-Website-Design-Clean-Cut.mp4', url: 'https://www.denzlabel.com/' },
  { id: 'homingo-portfolio', title: 'Homingo Website', client: 'Web design & frontend development', image: '/work/homingo-portfolio.jpg', video: '/projects/Homingo-Portfolio-Showcase.mp4', url: 'https://itshomingo.com/' },
  { id: 'actipro', title: 'Actipro', client: 'Web design & frontend development', image: '/work/actipro.jpg', video: '/projects/Actipro-Website-Design-Showcase.mp4', url: 'https://actiprofoods.com/' },
  { id: 'coracure-app', title: 'CoraCure App', client: 'Patient & doctor Android app design & development', image: '/work/coracure-app.jpg', video: '/projects/CoraCure-Patient-and-Doctor-Apps-Final.mp4', stores: { googlePlay: 'https://play.google.com/store/apps/details?id=com.coracure.doctor&hl=en_IN' } },
  { id: 'coracure-portfolio', title: 'CoraCure Website', client: 'Web design & frontend development', image: '/work/coracure-portfolio.jpg', video: '/projects/CoraCure-Portfolio-Showcase.mp4', url: 'https://coracure.in/' },
]
const DEFAULT_VIDEOS: WorkVideo[] = []
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const distance = (index: number, position: number) => index - position
const wrapIndex = (index: number, total: number) => ((index % total) + total) % total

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

const GalleryCard = memo(function GalleryCard({ project, index, total, position, bendPosition, stride, active, visible, reduced, mobile, select, chooseApp }: {
  project: GalleryProject
  index: number
  total: number
  position: MotionValue<number>
  bendPosition: MotionValue<number>
  stride: number
  active: boolean
  visible: boolean
  reduced: boolean
  mobile: boolean
  select: (index: number) => void
  chooseApp: (project: WorkProject) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [videoReady, setVideoReady] = useState(false)
  const transform = useTransform(position, value => {
    const offset = total === 1 ? 0 : distance(index, value)
    return `translate3d(${offset * stride}px, 0, 0)`
  })
  useEffect(() => {
    const element = video.current
    if (!element || !project.video || !visible || !active || reduced) return
    const showVideo = () => setVideoReady(true)
    const showPoster = () => setVideoReady(false)
    const syncPlayback = () => {
      if (!document.hidden) {
        element.play().catch(showPoster)
      } else element.pause()
    }
    element.addEventListener('playing', showVideo)
    element.addEventListener('waiting', showPoster)
    element.addEventListener('error', showPoster)
    element.src = project.video
    syncPlayback()
    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      element.pause()
      element.removeEventListener('playing', showVideo)
      element.removeEventListener('waiting', showPoster)
      element.removeEventListener('error', showPoster)
      element.removeAttribute('src')
      element.load()
      setVideoReady(false)
      document.removeEventListener('visibilitychange', syncPlayback)
    }
  }, [project.video, visible, reduced, active])

  return (
    <motion.div
      className={`work-card${active ? ' is-active' : ''}`}
      style={{ transform, zIndex: active ? 20 : 10 }}
      role="group"
      aria-roledescription="slide"
      aria-label={`${wrapIndex(index, total) + 1} of ${total}: ${project.title}`}
      aria-hidden={!active}
    >
      <div className="work-card-surface">
      <img
        className="work-card-poster"
        src={project.image}
        alt=""
        draggable={false}
        decoding="async"
        loading="eager"
        fetchPriority={active ? 'high' : 'low'}
      />
      {project.video && <video
        ref={video}
        className={`work-card-video${videoReady && active ? ' is-visible' : ''}`}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={`${project.title} project preview`}
      />}
      {!mobile && <CurvedProjectMedia video={video} videoReady={videoReady && active} poster={project.image} index={index} position={position} bendPosition={bendPosition} stride={stride} enabled={!reduced && visible} />}
      </div>
      {active && project.url && <a draggable={false} className="work-card-link" href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${project.title}`} />}
      {active && project.stores && <button className="work-card-link" onClick={() => chooseApp(project)} aria-label={`Choose a store for ${project.title}`} aria-haspopup="dialog" />}
      {!active && <button className="work-card-select" tabIndex={-1} onClick={() => select(index)} aria-label={`Show ${project.title}`} />}
    </motion.div>
  )
})

export default function OurWorks({ projects = DEFAULT_PROJECTS, videos = DEFAULT_VIDEOS }: { projects?: WorkProject[]; videos?: WorkVideo[] }) {
  const mobile = useMobileLayout()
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
  const position = useMotionValue(0)
  const bendPosition = useSpring(position, { stiffness: 160, damping: 25, mass: 0.7 })
  const positionAnimation = useRef<{ stop: () => void } | null>(null)
  const settleTimer = useRef(0)
  const inputFrame = useRef(0)
  const inputTarget = useRef(0)
  const target = useRef(0)
  const activeRef = useRef(0)
  const gesture = useRef<{ id: number; x: number; y: number; position: number; lastX: number; lastTime: number; velocity: number; dragging: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const reduced = !!useReducedMotion()
  const [height, setHeight] = useState(() => typeof window === 'undefined' ? 900 : window.innerHeight)
  const [width, setWidth] = useState(() => typeof window === 'undefined' ? 1440 : window.innerWidth)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(false)
  const [dragging, setDragging] = useState(false)
  const cardWidth = width < 640 ? Math.min(width * 0.78, Math.max(200, (height - 220) / 0.7)) : Math.min(width * 0.52, 1000, Math.max(320, (height - 220) / 0.565))
  const stride = cardWidth + width * 0.035
  const renderRadius = Math.max(1, Math.floor((width + cardWidth) / (2 * stride) + 0.5))

  const followInput = useCallback((next: number) => {
    positionAnimation.current?.stop()
    inputTarget.current = clamp(next, position.get() - 1, position.get() + 1)
    if (inputFrame.current) return
    let last = performance.now()
    const advance = (now: number) => {
      const step = Math.min(32, now - last) / 1000 * 1.8
      last = now
      const remaining = inputTarget.current - position.get()
      position.set(position.get() + clamp(remaining, -step, step))
      inputFrame.current = Math.abs(remaining) > step ? requestAnimationFrame(advance) : 0
    }
    inputFrame.current = requestAnimationFrame(advance)
  }, [position])

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    resize.observe(element)
    // Warm the selected preview before the gallery reaches the viewport.
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '400px 0px' })
    observer.observe(element)
    const onResize = () => setHeight(window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => { resize.disconnect(); observer.disconnect(); window.removeEventListener('resize', onResize) }
  }, [])

  useMotionValueEvent(position, 'change', value => {
    const nearest = Math.round(value)
    if (activeRef.current !== nearest) {
      activeRef.current = nearest
      setActive(nearest)
    }
  })

  const settle = useCallback((next: number) => {
    if (!total) return
    window.clearTimeout(settleTimer.current)
    cancelAnimationFrame(inputFrame.current)
    inputFrame.current = 0
    // Repeated clicks cannot build an accelerating queue of distant projects.
    const destination = total === 1 ? 0 : clamp(next, Math.ceil(position.get()) - 1, Math.floor(position.get()) + 1)
    target.current = destination
    positionAnimation.current?.stop()
    if (reduced) {
      position.jump(destination)
    } else {
      positionAnimation.current = animate(position, destination, {
        duration: Math.max(0.55, Math.abs(destination - position.get()) * 0.85),
        ease: [0.25, 0.1, 0.25, 1],
      })
    }
  }, [total, reduced, position])

  useEffect(() => () => {
    positionAnimation.current?.stop()
    cancelAnimationFrame(inputFrame.current)
    window.clearTimeout(settleTimer.current)
  }, [])

  useEffect(() => {
    const element = stage.current
    if (!element || total < 2) return
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || gesture.current) return
      const horizontal = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX
      if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1
      positionAnimation.current?.stop()
      // Follow the whole swipe and its native momentum, then complete the
      // move to the nearest project once the gesture finishes.
      followInput((inputFrame.current ? inputTarget.current : position.get()) + horizontal * unit * 0.85 / stride)
      target.current = Math.round(inputTarget.current)
      window.clearTimeout(settleTimer.current)
      settleTimer.current = window.setTimeout(() => settle(Math.round(inputTarget.current)), 180)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [position, followInput, settle, stride, total, width])

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || total < 2) return
    window.clearTimeout(settleTimer.current)
    positionAnimation.current?.stop()
    cancelAnimationFrame(inputFrame.current)
    inputFrame.current = 0
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, position: position.get(), lastX: event.clientX, lastTime: performance.now(), velocity: 0, dragging: false }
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
    }
    event.preventDefault()
    const now = performance.now()
    const elapsed = Math.max(1, now - current.lastTime)
    current.velocity = (current.lastX - event.clientX) / elapsed / stride
    current.lastX = event.clientX
    current.lastTime = now
    followInput(current.position - dx / stride)
  }
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = gesture.current
    if (!current || current.id !== event.pointerId) return
    gesture.current = null
    if (!current.dragging) return
    suppressClickUntil.current = performance.now() + 400
    setDragging(false)
    const velocity = performance.now() - current.lastTime < 100 ? current.velocity : 0
    const destination = inputTarget.current + (cancelled || reduced ? 0 : clamp(velocity * 160, -0.25, 0.25))
    settle(Math.round(destination))
  }

  if (!total) return null
  const selected = items[wrapIndex(active, total)]
  const slots = total === 1 ? [0] : Array.from({ length: renderRadius * 2 + 1 }, (_, offset) => active + offset - renderRadius)

  return (
    <section id="work" className="curved-work" aria-labelledby="work-heading">
      <div className="work-intro">
        <p className="work-eyebrow">WEBSITES & ANDROID APPS I DESIGN AND DEVELOP</p>
        <span className="work-edition">SELECTED WORK / 01 to {String(total).padStart(2, '0')}</span>
      </div>
      <h2 id="work-heading" className="work-heading" aria-label="Work"><span aria-hidden="true">W<em>O</em>RK</span></h2>
      <div className="work-gallery-wrap">
      <div className="work-gallery">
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
          aria-label="Selected projects. Swipe horizontally, use Shift plus the mouse wheel, or use the arrow buttons to browse."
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
              settle(target.current - wrapIndex(target.current, total) + (event.key === 'Home' ? 0 : total - 1))
            }
          }}
        >
          {slots.map(index => <GalleryCard
            key={index}
            project={items[wrapIndex(index, total)]}
            index={index}
            total={total}
            position={position}
            bendPosition={bendPosition}
            stride={stride}
            active={index === active}
            visible={visible}
            reduced={reduced}
            mobile={mobile}
            select={settle}
            chooseApp={chooseApp}
          />)}
        </div>
        <div className="work-gallery-footer">
          <div className="work-controls">
            <button onClick={() => settle(target.current - 1)} aria-label="Previous project" disabled={total < 2}>←</button>
            <button onClick={() => settle(target.current + 1)} aria-label="Next project" disabled={total < 2}>→</button>
          </div>
        </div>
      </div>
      </div>
      {storeProject && <StoreChooser project={storeProject} close={closeStore} />}
    </section>
  )
}
