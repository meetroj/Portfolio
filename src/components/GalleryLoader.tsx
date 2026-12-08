import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

const languages = [
  { text: 'Experiencia', lang: 'es' },
  { text: 'Expérience', lang: 'fr' },
  { text: 'Esperienza', lang: 'it' },
  { text: 'Erfahrung', lang: 'de' },
  { text: 'Experiência', lang: 'pt' },
  { text: 'अनुभव', lang: 'hi' },
  { text: 'અનુભવ', lang: 'gu' },
  { text: '経験', lang: 'ja' },
  { text: 'Experience', lang: 'en' },
]
const ease = [0.76, 0, 0.24, 1] as const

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

  useEffect(() => { complete.current = onComplete; reveal.current = onReveal }, [onComplete, onReveal])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.scrollTo({ top: 0, behavior: 'instant' })
    let frame = 0
    const started = performance.now()
    const leadIn = reduced ? 100 : 1000
    const duration = reduced ? 600 : 2100
    const hold = reduced ? 150 : 300
    const tick = (now: number) => {
      const elapsed = now - started
      const fraction = Math.max(0, Math.min(1, (elapsed - leadIn) / duration))
      setProgress(Math.round(fraction * 100))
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
    const wipeDuration = reduced ? 150 : 900
    const exitDuration = reduced ? 200 : 950
    const revealTimer = window.setTimeout(() => {
      setLeaving(true)
      reveal.current()
    }, wipeDuration)
    const completeTimer = window.setTimeout(() => complete.current(), wipeDuration + exitDuration + 100)
    return () => {
      window.clearTimeout(revealTimer)
      window.clearTimeout(completeTimer)
    }
  }, [wiping, reduced])

  const language = progress === 100
    ? languages[languages.length - 1]
    : languages[Math.min(languages.length - 2, Math.floor(progress / 100 * (languages.length - 1)))]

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
          initial={{ opacity: 0, y: reduced ? 0 : 48 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0.1 : 0.6, delay: reduced ? 0 : 0.65, ease }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={language.lang}
              lang={language.lang}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.07 }}
            >{language.text}</motion.span>
          </AnimatePresence>
        </motion.div>
      </div>
      <div className="experience-loader-progress" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span aria-hidden="true">{String(progress).padStart(3, '0')}</span>
      </div>
    </div>
  )
}
