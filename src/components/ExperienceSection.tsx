import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import {
  SiReact, SiTypescript, SiNextdotjs, SiTailwindcss, SiFramer,
  SiJavascript, SiAndroid, SiHtml5, SiCss, SiGit, SiFigma,
  SiGsap, SiThreedotjs, SiWebgl,
} from 'react-icons/si'
import { Sparkles, Waves } from 'lucide-react'
import './ExperienceSection.css'
import useMobileLayout from '../useMobileLayout'

const STACK = [
  { Icon: SiFigma, name: 'Figma', color: '#f24e1e' },
  { Icon: SiReact, name: 'React', color: '#61dafb' },
  { Icon: SiTypescript, name: 'TypeScript', color: '#3178c6' },
  { Icon: SiNextdotjs, name: 'Next.js', color: '#ffffff' },
  { Icon: SiTailwindcss, name: 'Tailwind CSS', color: '#38bdf8' },
  { Icon: SiFramer, name: 'Framer Motion', color: '#bb4bff' },
  { Icon: SiGsap, name: 'GSAP', color: '#88ce02' },
  { Icon: SiThreedotjs, name: 'Three.js', color: '#ffffff' },
  { Icon: SiReact, name: 'React Three Fiber', color: '#61dafb' },
  { Icon: SiWebgl, name: 'WebGL', color: '#e44444' },
  { Icon: Sparkles, name: 'CSS Animation', color: '#ffd166' },
  { Icon: Waves, name: 'Lenis', color: '#c7b5ff' },
  { Icon: SiJavascript, name: 'JavaScript', color: '#f7df1e' },
  { Icon: SiReact, name: 'React Native', color: '#61dafb' },
  { Icon: SiAndroid, name: 'Android', color: '#3ddc84' },
  { Icon: SiHtml5, name: 'HTML', color: '#e34f26' },
  { Icon: SiCss, name: 'CSS', color: '#1572b6' },
  { Icon: SiGit, name: 'Git', color: '#f05032' },
]

function SkillReveal({ row, progress, reducedMotion, elementRef, className, children }: {
  row: number
  progress: MotionValue<number>
  reducedMotion: boolean
  elementRef: (element: HTMLLIElement | null) => void
  className: string
  children: ReactNode
}) {
  const start = 0.3 + row * 0.12
  const opacity = useTransform(progress, [start, start + 0.14], [0, 1])
  const y = useTransform(progress, [start, start + 0.14], [100, 0])
  const [visible, setVisible] = useState(false)
  useMotionValueEvent(opacity, 'change', (value) => setVisible(value > 0.5))
  return (
    <motion.li
      ref={elementRef}
      className={className}
      inert={!reducedMotion && !visible}
      style={{ opacity: reducedMotion ? 1 : opacity, y: reducedMotion ? 0 : y }}
    >
      {children}
    </motion.li>
  )
}

export default function ExperienceSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const mobile = useMobileLayout()
  const reducedMotion = useReducedMotion() || mobile
  const [columns, setColumns] = useState(() => window.innerWidth <= 600 ? 3 : 5)
  const [interaction, setInteraction] = useState<{ active: number; neighbors: number[] } | null>(null)
  const scrollYProgress = useMotionValue(0)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const section = sectionRef.current
      if (!section) return
      setColumns(window.innerWidth <= 600 ? 3 : 5)
      const rect = section.getBoundingClientRect()
      const distance = rect.height - window.innerHeight
      scrollYProgress.set(distance > 0 ? Math.max(0, Math.min(1, -rect.top / distance)) : 1)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [scrollYProgress])
  const headingOpacity = useTransform(scrollYProgress, [0.06, 0.3], [1, 0.045])
  const headingScale = useTransform(scrollYProgress, [0.08, 0.5], [1, 0.94])

  function activate(index: number) {
    const current = itemRefs.current[index]
    if (!current) return
    const origin = { x: current.offsetLeft, y: current.offsetTop }
    const closest: Record<string, { index: number; distance: number }> = {}
    itemRefs.current.forEach((item, candidate) => {
      if (!item || candidate === index) return
      const dx = item.offsetLeft - origin.x
      const dy = item.offsetTop - origin.y
      const direction = Math.abs(dy) < 5 ? (dx < 0 ? 'left' : 'right')
        : Math.abs(dx) < 5 ? (dy < 0 ? 'up' : 'down') : null
      if (!direction) return
      const distance = Math.abs(dx) + Math.abs(dy)
      if (!closest[direction] || distance < closest[direction].distance) closest[direction] = { index: candidate, distance }
    })
    setInteraction({ active: index, neighbors: Object.values(closest).map(({ index: neighbor }) => neighbor) })
  }

  return (
    <section ref={sectionRef} id="experience" className="skills-section relative z-10 bg-ink text-cream" aria-labelledby="skills-heading">
      <div className="skills-stage">
        <motion.h2
          id="skills-heading"
          className="skills-heading font-display font-extrabold"
          style={{ opacity: reducedMotion ? 0.045 : headingOpacity, scale: reducedMotion ? 1 : headingScale }}
        >
          My Stack
        </motion.h2>
        <ul
          className="skills-grid"
          aria-label="My technology stack"
        >
          {STACK.map(({ Icon, name, color }, index) => (
            <SkillReveal
              key={name}
              row={Math.floor(index / columns)}
              progress={scrollYProgress}
              reducedMotion={!!reducedMotion}
              elementRef={(element) => { itemRefs.current[index] = element }}
              className={`skills-item${interaction?.active === index ? ' is-active' : ''}${interaction?.neighbors.includes(index) ? ' is-neighbor' : ''}`}
            >
              <div
                className="skill-logo"
                tabIndex={0}
                role="img"
                aria-label={name}
                style={{ '--skill-color': color } as CSSProperties}
                onPointerEnter={(event) => { if (event.pointerType !== 'touch') activate(index) }}
                onPointerLeave={() => setInteraction(null)}
                onFocus={() => activate(index)}
                onBlur={() => setInteraction(null)}
              >
                <Icon className="skill-icon" aria-hidden="true" />
                <span className="skill-name" aria-hidden="true">{name}</span>
              </div>
            </SkillReveal>
          ))}
        </ul>
        <p className="skills-caption">My toolkit for design, development, motion and interactive effects.</p>
      </div>
    </section>
  )
}
