import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import './About.css'

const THREAD = 'M112 30 C240 72 300 96 460 126 S680 150 560 222 C450 290 240 320 106 382 C8 428 8 500 138 504 L1332 504 C1500 504 1516 530 1490 598 C1462 678 1326 684 1290 638 C1260 598 1296 560 1360 580'
const THREAD_TAIL = 'M1360 666 C1340 710 1370 714 1350 726 S1358 744 1336 752 S1346 772 1328 782 L1320 790'

export default function About() {
  const sectionRef = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 65%', 'end 30%'],
  })
  const mainProgress = useTransform(scrollYProgress, [0, 0.94], [0, 1])
  const tailProgress = useTransform(scrollYProgress, [0.94, 1], [0, 1])
  const startOpacity = useTransform(scrollYProgress, [0, 0.015], [0, 1])
  const tailOpacity = useTransform(scrollYProgress, [0.94, 0.945], [0, 1])
  const endOpacity = useTransform(scrollYProgress, [0.995, 1], [0, 1])

  return (
    <section ref={sectionRef} id="myself" className="about-statement" aria-labelledby="about-statement-heading">
      <h2 id="about-statement-heading" className="about-statement-heading">
        <span>I design</span>
        <span>products</span>
        <span>that think.</span>
      </h2>

      <svg className="about-thread" viewBox="0 0 1800 860" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <motion.circle cx="112" cy="30" r="5" fill="currentColor" style={{ opacity: reducedMotion ? 1 : startOpacity }} />
        <motion.path
          d={THREAD}
          initial={false}
          style={{ pathLength: reducedMotion ? 1 : mainProgress, opacity: reducedMotion ? 1 : startOpacity }}
        />
        <motion.path
          d={THREAD_TAIL}
          initial={false}
          style={{ pathLength: reducedMotion ? 1 : tailProgress, opacity: reducedMotion ? 1 : tailOpacity }}
        />
        <motion.g style={{ opacity: reducedMotion ? 1 : endOpacity }}>
          <circle cx="1320" cy="790" r="13" />
          <circle cx="1320" cy="790" r="4" fill="currentColor" stroke="none" />
        </motion.g>
      </svg>

      <div className="about-statement-footer">
        <p>
          Full-stack developer building thoughtful digital experiences,
          modern web apps, and the systems behind them.
        </p>
        <a href="#work" className="about-thread-link">
          <span>Scroll to follow the thread</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M12 4v16m-6-6 6 6 6-6" />
          </svg>
        </a>
      </div>
    </section>
  )
}

