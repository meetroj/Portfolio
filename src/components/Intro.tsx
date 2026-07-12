import { useEffect } from 'react'
import { motion } from 'framer-motion'

const IMAGES = [
  '/images/img-1.jpg',
  '/images/img-2.jpg',
  '/images/img-3.jpg',
  '/images/img-4.jpg',
  '/images/img-1.jpg',
  '/images/img-2.jpg',
]

/**
 * Plays right after the loader: the photos drop in from the top ONE BY ONE,
 * each filling the screen and stacking over the previous. Calls onDone once the
 * last one has landed so the hero can take over.
 */
export default function Intro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 1150)
    return () => window.clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[90] overflow-hidden bg-ink"
    >
      {IMAGES.map((src, i) => (
        <motion.img
          key={i}
          src={src}
          alt=""
          initial={{ y: '-100%' }}
          animate={{ y: '0%' }}
          transition={{
            delay: i * 0.13,
            duration: 0.4,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="absolute inset-0 h-full w-full object-cover grayscale"
        />
      ))}
    </motion.div>
  )
}
