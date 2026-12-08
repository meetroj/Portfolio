import { useRef } from 'react'
import { motion, useScroll, useTransform, useMotionTemplate } from 'framer-motion'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const ref = useRef<HTMLElement>(null)

  // 0 → footer's top edge is a full screen BELOW the fold
  // 1 → footer's bottom edge is at the bottom of the viewport (= page bottom)
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start 2', 'end end'],
  })

  const opacity = useTransform(p, [0.15, 0.95], [0.15, 1])

  // smeared → razor sharp, landing just before the colour finishes filling
  const blur = useTransform(p, [0.15, 0.8], [30, 0])
  const filter = useMotionTemplate`blur(${blur}px)`

  return (
    <footer
      ref={ref}
      className="sticky bottom-0 z-0 overflow-hidden bg-ink pt-4 md:pt-6"
    >
      <motion.a
        href="#home"
        aria-label="Meet Roj - back to home"
        style={{ filter, opacity }}
        className="footer-brand"
      >
        <BrandLogo full />
      </motion.a>
    </footer>
  )
}

