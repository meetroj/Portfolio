import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const word = 'Experience'
const scrambleCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const ease = [0.76, 0, 0.24, 1] as const
const loaderTiming = { scrambleStart: 650, resolveStart: 900, settle: 3100, hold: 300 }

export default function GalleryLoader({ onReveal, onComplete }: {
  onReveal: () => void
  onComplete: () => void
}) {
  const [progress, setProgress] = useState(0)
  const [wiping, setWiping] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const reduced = useReducedMotion()
  const complete = useRef(onComplete)
  const reveal = useRef(onReveal)
  const wordRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = wordRef.current
    if (!element || reduced) return
    const layers = element.querySelectorAll<HTMLElement>('[data-scramble-layer]')
    let frame = 0
    let lastUpdate = -Infinity
    const started = performance.now()
    const tick = (now: number) => {
      const elapsed = now - started
      // Resolve from left to right once, then leave the finished word readable.
      if (elapsed >= loaderTiming.scrambleStart && now - lastUpdate >= 45) {
        const resolved = Math.floor(Math.max(0, Math.min(1,
          (elapsed - loaderTiming.resolveStart) / (loaderTiming.settle - loaderTiming.resolveStart))) * word.length)
        const text = Array.from(word, (letter, index) => index < resolved
          ? letter
          : scrambleCharacters[Math.floor(Math.random() * scrambleCharacters.length)]).join('')
        layers.forEach(layer => { layer.textContent = text })
        lastUpdate = now
      }
      const glitching = elapsed >= 1450 && elapsed < 1560
      element.classList.toggle('is-glitching', glitching)
      if (elapsed < loaderTiming.settle) frame = requestAnimationFrame(tick)
      else {
        layers.forEach(layer => { layer.textContent = word })
        element.classList.remove('is-glitching')
      }
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      layers.forEach(layer => { layer.textContent = word })
      element.classList.remove('is-glitching')
    }
  }, [reduced])

  useEffect(() => { complete.current = onComplete; reveal.current = onReveal }, [onComplete, onReveal])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.scrollTo({ top: 0, behavior: 'instant' })
    let frame = 0
    const started = performance.now()
    const leadIn = reduced ? 100 : 1000
    const duration = reduced ? 600 : loaderTiming.settle - leadIn
    const hold = reduced ? 150 : loaderTiming.hold
    const tick = (now: number) => {
      const elapsed = now - started
      const fraction = Math.max(0, Math.min(1, (elapsed - leadIn) / duration))
      setProgress(Math.floor(fraction * 100))
      if (elapsed >= leadIn + duration + hold) setWiping(true)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
    }
  }, [reduced])

  // Keep the loader mounted through the entire reveal. Explicit cleanup timers
  // ensure a nested animation or page layout refresh cannot strand the overlay.
  useEffect(() => {
    if (!wiping) return
    const element = wordRef.current
    const wipeDuration = reduced ? 150 : 900
    const blackHold = reduced ? 0 : 250
    const exitDuration = reduced ? 200 : 950
    // The final pulse belongs to the settled black screen, before it lifts away.
    const glitchTimer = reduced ? undefined : window.setTimeout(() => {
      element?.classList.add('is-glitching')
    }, wipeDuration)
    const glitchEndTimer = reduced ? undefined : window.setTimeout(() => {
      element?.classList.remove('is-glitching')
    }, wipeDuration + 140)
    const revealTimer = window.setTimeout(() => {
      setLeaving(true)
      reveal.current()
    }, wipeDuration + blackHold)
    const completeTimer = window.setTimeout(() => complete.current(), wipeDuration + blackHold + exitDuration + 100)
    return () => {
      window.clearTimeout(glitchTimer)
      window.clearTimeout(glitchEndTimer)
      element?.classList.remove('is-glitching')
      window.clearTimeout(revealTimer)
      window.clearTimeout(completeTimer)
    }
  }, [wiping, reduced])

  return (
    <div
      className={`experience-loader${leaving ? ' is-leaving' : ''}`}
      style={{ pointerEvents: leaving ? 'none' : 'auto' }}
      role="status"
      aria-label="Loading the Meet experience"
    >
      <motion.div className="experience-loader-paper" animate={{ opacity: wiping ? 0 : 1 }} transition={{ delay: wiping ? (reduced ? 0.15 : 0.9) : 0, duration: 0 }} />
      <motion.div
        className="experience-loader-curtain"
        initial={{ y: '110vh' }}
        animate={{ y: wiping ? '-20vh' : '110vh' }}
        transition={{ duration: reduced ? 0.15 : 0.9, ease }}

      />
      <div className="experience-loader-content" aria-hidden="true">
        <div className="experience-loader-title-mask">
          <motion.h1
            initial={{ y: reduced ? 0 : '115%' }}
            animate={{ y: 0 }}
            transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 0.1, ease }}
          >MEET</motion.h1>
        </div>
        <motion.div
          className="experience-loader-subtitle-mask"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0.1 : 0.6, delay: reduced ? 0 : 0.65, ease }}
        >
          <span className="experience-loader-word" lang="en" ref={wordRef}>
            <span className="experience-loader-word-size">{word}</span>
            <span className="experience-loader-word-text" data-scramble-layer>{word}</span>
            {!reduced && [0, 1, 2].map(band => (
              <span className={`experience-loader-glitch-band band-${band}`} data-scramble-layer key={band}>{word}</span>
            ))}
          </span>
        </motion.div>
      </div>
      <div className="experience-loader-progress" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span aria-hidden="true">{String(progress).padStart(3, '0')}</span>
      </div>
    </div>
  )
}
