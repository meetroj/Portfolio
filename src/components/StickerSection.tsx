import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import './StickerSection.css'
import useMobileLayout from '../useMobileLayout'
import { STICKER_OUTLINES } from './stickerOutlines'

const STICKERS = [
  { id: 'product', label: 'Product thinking', image: 'product (2).png', gif: 'Product Thinking.gif', tilt: -7 },
  { id: 'interaction', label: 'Interaction & UX design', image: 'ux.png', gif: 'interaction.gif', tilt: 5 },
  { id: 'ai', label: 'AI-assisted design', image: 'ai.png', gif: 'ai.gif', tilt: -5 },
  { id: '3d', label: 'Purpose-driven 3D', image: '3d.png', gif: '3d.gif', tilt: -10 },
  { id: 'motion', label: 'Motion design', image: 'motion.png', gif: 'motion.gif', tilt: 4 },
  { id: 'brand', label: 'Brand design', image: 'brand.png', gif: 'brand.gif', tilt: 7 },
]

const asset = (name: string) => `/sticker/${encodeURIComponent(name)}`

function StickerTargetShape({ image }: { image: string }) {
  return (
    <svg className="sticker-target-shape" viewBox="0 0 320 200" aria-hidden="true">
      <path d={STICKER_OUTLINES[image]} fill="#090909" stroke="#383838" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  )
}

function StickerTile({ sticker, index }: { sticker: typeof STICKERS[number]; index: number }) {
  const mobile = useMobileLayout()
  const tileRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef<HTMLDivElement>(null)
  const stickerRef = useRef<HTMLButtonElement>(null)
  const dragging = useRef(false)
  const [placed, setPlaced] = useState(false)
  const [revealReady, setRevealReady] = useState(false)
  const [overTarget, setOverTarget] = useState(false)
  const reducedMotion = useReducedMotion()
  const [bounds, setBounds] = useState({ left: 0, right: 0, top: 0, bottom: 0 })
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  useEffect(() => {
    const tile = tileRef.current
    if (!tile) return
    // Fetch before the first interaction, without delaying the site's initial load.
    const image = new Image()
    const preload = () => {
      if (!image.src) image.src = asset(sticker.gif)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      preload()
      observer.disconnect()
    }, { rootMargin: '1200px' })
    observer.observe(tile)
    tile.addEventListener('pointerdown', preload)
    tile.addEventListener('focusin', preload)
    return () => {
      observer.disconnect()
      tile.removeEventListener('pointerdown', preload)
      tile.removeEventListener('focusin', preload)
    }
  }, [sticker.gif])

  useEffect(() => {
    if (!placed) setRevealReady(false)
  }, [placed])

  useEffect(() => {
    const tile = tileRef.current
    if (!tile) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setBounds({ left: -width * 0.17, right: width * 0.25, top: -height * 0.49, bottom: height * 0.15 })
      x.set(0)
      y.set(0)
      setPlaced(false)
      setOverTarget(false)
    })
    observer.observe(tile)
    return () => observer.disconnect()
  }, [x, y])

  function moveToTarget() {
    const target = targetRef.current?.getBoundingClientRect()
    const paper = stickerRef.current?.getBoundingClientRect()
    if (!target || !paper) return
    const nextX = x.get() + target.left + target.width / 2 - paper.left - paper.width / 2
    const nextY = y.get() + target.top + target.height / 2 - paper.top - paper.height / 2
    animate(x, nextX, { duration: reducedMotion ? 0 : 0.35 })
    animate(y, nextY, { duration: reducedMotion ? 0 : 0.35 })
    setPlaced(true)
    setOverTarget(false)
  }

  function isOverTarget() {
    const target = targetRef.current?.getBoundingClientRect()
    const paper = stickerRef.current?.getBoundingClientRect()
    if (!target || !paper) return false
    const centerX = paper.left + paper.width / 2
    const centerY = paper.top + paper.height / 2
    return centerX >= target.left - 24 && centerX <= target.right + 24
      && centerY >= target.top - 24 && centerY <= target.bottom + 24
  }

  function reset() {
    setPlaced(false)
    setOverTarget(false)
    animate(x, 0, { duration: reducedMotion ? 0 : 0.35 })
    animate(y, 0, { duration: reducedMotion ? 0 : 0.35 })
  }

  return (
    <div ref={tileRef} className={`sticker-tile${placed ? ' is-placed' : ''}${revealReady ? ' is-reveal-ready' : ''}${overTarget ? ' is-over-target' : ''}`}>
      {placed && <img className="sticker-reveal" src={asset(sticker.gif)} alt={`${sticker.label} animation`}
        onLoad={async event => {
          const image = event.currentTarget
          try { await image.decode() } catch { return }
          if (image.isConnected) setRevealReady(true)
        }} />}
      <div ref={targetRef} className="sticker-target" aria-hidden="true">
        <StickerTargetShape image={sticker.image} />
        <span>Drop it<br />here</span>
      </div>
      <div className="sticker-entrance">
        <motion.button
          ref={stickerRef}
          type="button"
          className="draggable-sticker"
          style={{ x, y, rotate: sticker.tilt }}
          drag={!mobile}
          dragConstraints={bounds}
          dragMomentum={false}
          dragElastic={0.08}
          whileDrag={{ scale: 1.06, rotate: 0, cursor: 'grabbing' }}
          aria-label={placed ? `Remove ${sticker.label} sticker` : `Place ${sticker.label} sticker`}
          aria-pressed={placed}
          onDragStart={() => {
            dragging.current = true
            setPlaced(false)
            setOverTarget(isOverTarget())
          }}
          onDrag={() => setOverTarget(isOverTarget())}
          onDragEnd={() => {
            if (isOverTarget()) moveToTarget()
            else {
              animate(x, 0, { type: 'spring', stiffness: 180, damping: 20 })
              animate(y, 0, { type: 'spring', stiffness: 180, damping: 20 })
              setOverTarget(false)
            }
            requestAnimationFrame(() => { dragging.current = false })
          }}
          onClick={() => {
            if (dragging.current) return
            if (placed) reset()
            else moveToTarget()
          }}
        >
          <img src={asset(sticker.image)} alt={sticker.label} loading="lazy" draggable={false} />
        </motion.button>
      </div>
      {!placed && <span className="sticker-instruction" aria-hidden="true">{mobile ? 'Tap to place' : 'Drag & drop'} <span>&#8599;</span></span>}
      <span className="sticker-tile-number" aria-hidden="true">0{index + 1}</span>
      <span className="sticker-status" role="status">{placed ? `${sticker.label} sticker placed. ${revealReady ? 'Animation revealed.' : 'Loading animation.'}` : ''}</span>
    </div>
  )
}

export default function StickerSection() {
  return (
    <section id="sticker-playground" className="sticker-section" aria-labelledby="sticker-heading">
      <div className="sticker-section-header">
        <h2 id="sticker-heading">A little play goes a long way.</h2>
        <p>Pick a sticker. Find its place.</p>
      </div>
      <div className="sticker-grid">
        {STICKERS.map((sticker, index) => <StickerTile key={sticker.id} sticker={sticker} index={index} />)}
      </div>
    </section>
  )
}
