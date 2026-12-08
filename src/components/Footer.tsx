import { useEffect, useRef } from 'react'
import { motion, useScroll, useTransform, useMotionTemplate } from 'framer-motion'

const TEXT = 'Meet Røj'

/**
 * Footer-reveal: stuck to the bottom of the viewport BEHIND the page. As the
 * cream contact card lifts away, Meet Røj resolves out of a heavy blur while
 * colour floods INTO the letterforms from the BOTTOM UP.
 *
 * The scrub is measured against the footer's OWN rise into the viewport — not
 * the page scroll — otherwise the whole animation plays out below the fold and
 * you only ever see the finished state.
 */
export default function Footer() {
  const ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hasPlayed = useRef(false)

  useEffect(() => {
    let frame = 0
    const playWhenUncovered = () => {
      frame = 0
      if (hasPlayed.current) return
      const footer = ref.current
      const video = videoRef.current
      if (!footer || !video) return
      const rect = footer.getBoundingClientRect()
      const coverBottom = footer.previousElementSibling?.getBoundingClientRect().bottom ?? 0
      const exposedHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, coverBottom, 0)
      if (exposedHeight < Math.min(64, rect.height * 0.2)) return
      hasPlayed.current = true
      video.play().catch(() => { hasPlayed.current = false })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(playWhenUncovered) }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  // 0 → footer's top edge is a full screen BELOW the fold
  // 1 → footer's bottom edge is at the bottom of the viewport (= page bottom)
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start 2', 'end end'],
  })

  // 0% → colour line sits at the baseline (letters dark)
  // 100% → colour line has swept past the cap-height (letters full cream)
  const stop = useTransform(p, [0.15, 0.95], ['0%', '100%'])
  // `to top`: the first colour is at the BOTTOM, so cream grows upward
  const bg = useMotionTemplate`linear-gradient(to top, #eeece4 ${stop}, #262626 ${stop})`

  // smeared → razor sharp, landing just before the colour finishes filling
  const blur = useTransform(p, [0.15, 0.8], [30, 0])
  const filter = useMotionTemplate`blur(${blur}px)`

  return (
    <footer
      ref={ref}
      className="signature-footer sticky bottom-0 z-0 overflow-hidden bg-ink"
    >
      <div className="footer-signature-layer" aria-hidden="true">
        <video
          ref={videoRef}
          src="/sticker/Video%20Project%206.mp4"
          muted
          playsInline
          preload="metadata"
          tabIndex={-1}
          disablePictureInPicture
        />
      </div>
      <motion.h2
        style={{ backgroundImage: bg, filter }}
        className="relative z-10 w-full pointer-events-none whitespace-nowrap bg-clip-text text-center font-display text-[17vw] font-black leading-[0.78] tracking-tight text-transparent"
      >
        {TEXT}
      </motion.h2>
    </footer>
  )
}
