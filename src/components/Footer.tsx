import { useRef } from 'react'
import { motion, useScroll, useTransform, useMotionTemplate } from 'framer-motion'

const TEXT = 'Meet Røj'

/**
 * Footer-reveal: stuck to the bottom of the viewport BEHIND the page. As the
 * cream contact card lifts away, Meet Røj resolves out of a heavy blur while
 * colour floods INTO the letterforms from the BOTTOM UP.
 *
 * The scrub is measured against the footer's OWN rise into the viewport, not
 * the page scroll, otherwise the whole animation plays out below the fold and
 * you only ever see the finished state.
 */
export default function Footer() {
  const ref = useRef<HTMLElement>(null)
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
      className="site-footer sticky bottom-0 z-0 overflow-hidden bg-ink"
    >
      <motion.h2
        style={{ backgroundImage: bg, filter }}
        className="footer-name relative z-10 w-full pointer-events-none whitespace-nowrap bg-clip-text text-center font-display font-black leading-[1.1] tracking-tight text-transparent"
      >
        {TEXT}
      </motion.h2>
    </footer>
  )
}
