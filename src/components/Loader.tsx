import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/** The icons in /public/icon — shown one by one as the bar fills. */
const ICONS = [
  '/icon/interface-content-file--empty-common-file--Streamline-Core.png',
  '/icon/computer-laptop--device-laptop-electronics-computer-notebook--Streamline-Core.png',
  '/icon/image-camera-1--photos-picture-camera-photography-photo-pictures--Streamline-Core.png',
  '/icon/mail-send-email--send-email-paper-airplane--Streamline-Core.png',
  '/icon/entertainment-walk-man--player-tapes-tape-headphones-music-walkman-headset-audio--Streamline-Core.png',
  '/icon/food-drinks-cocktail-1--cook-alcohol-food-cocktail-drink-cooking-nutrition-alcoholic-beverage-glass--Streamline-Core.png',
  '/icon/interface-user-edit--actions-close-edit-geometric-human-pencil-person-single-up-user-write--Streamline-Core.png',
  '/icon/interface-edit-skull-1--crash-death-delete-die-error-garbage-remove-skull-trash--Streamline-Core.png',
  '/icon/mail-smiley-happy-face--chat-message-smiley-smile-emoji-face-satisfied--Streamline-Core.png',
]

const DURATION = 2800 // ms for 0 → 100

export default function Loader({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let raf = 0
    let startTs = 0
    const step = (ts: number) => {
      if (!startTs) startTs = ts
      const e = Math.min(1, (ts - startTs) / DURATION)
      // ease-out so it decelerates toward 100
      const eased = 1 - Math.pow(1 - e, 2)
      setPct(Math.round(eased * 100))
      if (e < 1) raf = requestAnimationFrame(step)
      else window.setTimeout(onDone, 450)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [onDone])

  // which icon to show — advances one by one as the bar fills
  const iconIndex = Math.min(ICONS.length - 1, Math.floor((pct / 100) * ICONS.length))
  const ticks = Array.from({ length: 101 })

  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink text-cream"
    >
      {/* centre: reticle brackets open FIRST, then the icons appear inside */}
      <div className="relative h-48 w-48 md:h-56 md:w-56">
        {/* brackets — open from the centre outward */}
        <motion.span
          initial={{ opacity: 0, scale: 0.35 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          <span className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2 border-cream/70" />
          <span className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2 border-cream/70" />
        </motion.span>

        {/* icons — fade in only after the brackets have opened */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.3 }}
          className="absolute inset-0 grid place-items-center"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={iconIndex}
              src={ICONS[iconIndex]}
              alt=""
              initial={{ opacity: 0, scale: 0.5, filter: 'invert(1) blur(6px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'invert(1) blur(0px)' }}
              exit={{ opacity: 0, scale: 0.5, filter: 'invert(1) blur(6px)' }}
              transition={{ duration: 0.25 }}
              className="h-16 w-16 md:h-20 md:w-20"
            />
          </AnimatePresence>
        </motion.div>
      </div>

      {/* bottom: big counter + ruler with a red marker sliding 0 → 100% */}
      <div className="absolute inset-x-0 bottom-0 px-6 pb-8 md:px-10">
        <div className="flex items-end justify-between">
          <span className="font-display text-2xl font-bold leading-none tabular-nums md:text-4xl">
            {String(pct).padStart(2, '0')}
          </span>
          <span className="mb-1 font-mono text-[11px] tracking-[0.35em] text-cream/50 md:text-sm">
            LOADING
          </span>
        </div>

        <div className="relative mt-4 h-8">
          <div className="flex h-full items-end justify-between">
            {ticks.map((_, i) => (
              <span
                key={i}
                className={`w-px ${i % 10 === 0 ? 'h-4 bg-cream/60' : 'h-2 bg-cream/25'}`}
              />
            ))}
          </div>
          {/* red marker */}
          <div
            className="absolute bottom-0 top-0 w-[2px] -translate-x-1/2 bg-red-500"
            style={{ left: `${pct}%` }}
          />
        </div>
      </div>
    </motion.div>
  )
}
