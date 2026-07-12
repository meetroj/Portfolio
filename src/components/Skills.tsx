import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  SiReact,
  SiTypescript,
  SiNextdotjs,
  SiTailwindcss,
  SiFramer,
  SiNodedotjs,
  SiExpress,
  SiPython,
  SiMongodb,
  SiPostgresql,
  SiDocker,
  SiGit,
  SiFigma,
} from 'react-icons/si'

/** Tech-stack logos that fade out as the heading splits apart. */
const STACK = [
  { Icon: SiReact, name: 'React' },
  { Icon: SiTypescript, name: 'TypeScript' },
  { Icon: SiNextdotjs, name: 'Next.js' },
  { Icon: SiTailwindcss, name: 'Tailwind CSS' },
  { Icon: SiFramer, name: 'Framer Motion' },
  { Icon: SiNodedotjs, name: 'Node.js' },
  { Icon: SiExpress, name: 'Express' },
  { Icon: SiPython, name: 'Python' },
  { Icon: SiMongodb, name: 'MongoDB' },
  { Icon: SiPostgresql, name: 'PostgreSQL' },
  { Icon: SiDocker, name: 'Docker' },
  { Icon: SiGit, name: 'Git' },
  { Icon: SiFigma, name: 'Figma' },
]

/** Skill categories revealed in the centre as the heading spreads to the edges. */
type SkillCard = { label: string; items: string[] }
const CARDS: SkillCard[] = [
  { label: 'Frontend', items: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Framer Motion'] },
  { label: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'Python'] },
  { label: 'Databases & Tools', items: ['MongoDB', 'PostgreSQL', 'Docker', 'Git', 'Figma'] },
  { label: 'Soft Skills', items: ['Communication', 'Problem-solving', 'Ownership', 'Fast learner', 'Collaboration'] },
]
const VISIBLE = 4 // cards shown at once

// How far this section is pulled UP under the Work panel, and the scroll it gets
// once pinned. The section is (OVERLAP + 100vh + SCROLL) tall in total; the pin
// lasts SCROLL, of which the first OVERLAP is spent being uncovered.
const OVERLAP = 100 // vh — how far it hides under the Work panel
const SCROLL = 480 // vh — the pinned runway; raise this to slow the whole thing down

/**
 * A single skill card BENT into a curved-glass panel: it unfolds from a thin
 * strip (scaleX) and sits on a shallow cylinder (rotateY) so the row bows.
 */
function Slice({
  card,
  index,
  total,
  w,
}: {
  card: SkillCard
  index: number
  total: number
  w: number
}) {
  const off = index - (total - 1) / 2 // slot position, e.g. -1.5 … +1.5
  const progress = index / (total - 1) // 0 … 1 across the row
  const step = w * 0.215 // tight enough that the outer cards never leave the screen
  // cards are STATIC in their fan position — a single growing rectangle mask on
  // the parent reveals them (see Skills)
  const x = off * step
  const ty = Math.sin(progress * Math.PI) * 22
  const rotateY = -off * 7 // gentle wrap; left faces right, right faces left
  return (
    <div className="absolute left-1/2 top-1/2 w-[20vw] -translate-x-1/2 -translate-y-1/2 perspective-[1600px]">
      <div
        style={{ transform: `translateX(${x}px) translateY(${ty}px) rotateY(${rotateY}deg)` }}
        className="flex w-full flex-col rounded-2xl border border-cream/15 bg-[#141414] p-6 shadow-2xl md:p-7"
      >
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-cream/50">
            {card.label}
          </span>
          <span className="font-mono text-[11px] text-cream/30">0{index + 1}</span>
        </div>
        <div className="mt-4 h-px w-full bg-cream/15" />
        <ul className="mt-5 flex flex-col">
          {card.items.map((it, k) => (
            <li
              key={it}
              className={`py-2.5 font-display text-lg font-medium text-cream/90 transition-colors hover:text-cream md:text-xl ${
                k < card.items.length - 1 ? 'border-b border-cream/8' : ''
              }`}
            >
              {it}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function Skills() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })

  // measure the viewport so the spread is driven by real pixels
  const [dim, setDim] = useState({ w: 1440, h: 800 })
  useEffect(() => {
    const on = () => setDim({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const { w, h } = dim

  // This section is pulled up by 100vh (-mt-[100vh]) so it is ALREADY pinned and
  // in position behind the Work panel, and is uncovered as that panel's cream
  // sheet retracts. That reveal costs the first 100vh of this section's own
  // 280vh of scroll — so every keyframe is pushed back by LEAD, and the heading
  // simply HOLDS, untouched, for the whole time it's being revealed.
  const LEAD = OVERLAP / SCROLL // 100vh of 280vh
  const at = (v: number) => LEAD + v * (1 - LEAD)

  // heading fragments spread out from the centred stack toward the edges,
  // shrink, then fade away
  const aX = useTransform(p, [at(0), at(0.62)], [0, w * 0.62])
  const aY = useTransform(p, [at(0), at(0.62)], [0, -h * 0.32])
  const bX = useTransform(p, [at(0), at(0.62)], [0, -w * 0.68])
  const bY = useTransform(p, [at(0), at(0.62)], [0, h * 0.02])
  const cX = useTransform(p, [at(0), at(0.62)], [0, w * 0.62])
  const cY = useTransform(p, [at(0), at(0.62)], [0, h * 0.34])
  const tilt = useTransform(p, [at(0), at(0.62)], [0, 9])
  const tiltMid = useTransform(p, [at(0), at(0.62)], [0, -12]) // middle line tilts DOWN
  const headScale = useTransform(p, [at(0), at(0.62)], [1, 0.68])
  const headOpacity = useTransform(p, [at(0.34), at(0.5)], [1, 0])

  const capOpacity = useTransform(p, [at(0.58), at(0.72)], [0, 1])
  const logoOpacity = useTransform(p, [at(0.05), at(0.24)], [1, 0])

  // one rectangle mask grows from the centre outward, revealing the static
  // cards — fully open by 55%, then the pinned cards simply HOLD, unchanged,
  // for every remaining pixel of scroll down to the very end of the page
  const revealClip = useTransform(
    p,
    [at(0.3), at(0.55)],
    ['inset(50% 50% 50% 50%)', 'inset(0% 0% 0% 0%)'],
  )
  const shown = CARDS.map((card, index) => ({ card, index }))

  const line =
    'whitespace-nowrap font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight md:text-6xl'

  // MOBILE: the pinned 3-D card fan doesn't fit a phone (cards overlap and get
  // clipped), so serve a plain stacked layout instead — no sticky, no fan.
  if (w < 768) {
    return (
      <section id="skills" className="relative z-10 px-6 py-24 text-cream">
        <h2 className="font-display text-3xl font-extrabold uppercase leading-[1.05] tracking-tight">
          Types of Skills
          <br />
          I Have &mdash; You Might Need
        </h2>
        <p className="mt-4 font-mono text-xs leading-relaxed text-cream/70">
          The skills I reach for to design and ship fast, modern web products.
        </p>

        <div className="mt-10 flex flex-col gap-5">
          {CARDS.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-cream/15 bg-[#141414] p-5"
            >
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-cream/50">
                  {card.label}
                </span>
                <span className="font-mono text-[11px] text-cream/30">0{i + 1}</span>
              </div>
              <div className="mt-3 h-px w-full bg-cream/15" />
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                {card.items.map((it) => (
                  <li key={it} className="font-display text-base font-medium text-cream/90">
                    {it}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
          {STACK.map(({ Icon, name }) => (
            <Icon key={name} title={name} className="h-6 w-6 text-cream/60" />
          ))}
        </div>
      </section>
    )
  }

  return (
    // z-0 + a negative top margin: this slides UNDER the Work panel, so it is
    // already pinned and fully composed by the time that panel retracts off it.
    // Height = the overlap it spends being revealed + its real pinned timeline.
    <section
      id="skills"
      ref={ref}
      style={{ marginTop: `-${OVERLAP}vh`, height: `${OVERLAP + SCROLL}vh` }}
      className="relative z-0 text-cream"
    >
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        {/* centre skill cards — static fan; a single growing rectangle reveals them */}
        <motion.div style={{ clipPath: revealClip }} className="absolute inset-0 z-0">
          {shown.map(({ card, index }) => (
            <Slice key={card.label} card={card} index={index} total={VISIBLE} w={w} />
          ))}
        </motion.div>

        {/* caption */}
        <motion.p
          style={{ opacity: capOpacity }}
          className="absolute left-1/2 top-[13%] z-20 w-full max-w-md -translate-x-1/2 px-6 text-center font-mono text-sm leading-relaxed text-cream/80 md:text-base"
        >
          The skills I reach for to design and ship fast, modern web products.
        </motion.p>

        {/* heading — three fragments that split apart, shrink, then fade away
            (stays gone once the cards are revealed, so it can't glitch back on
            scroll up) */}
        <motion.div
          style={{ opacity: headOpacity }}
          className="relative z-10 flex flex-col items-center gap-1.5"
        >
          <motion.div style={{ x: aX, y: aY, rotate: tilt, scale: headScale }} className={line}>
            Types of Skills
          </motion.div>
          <motion.div style={{ x: bX, y: bY, rotate: tiltMid, scale: headScale }} className={line}>
            I Have &mdash;
          </motion.div>
          <motion.div style={{ x: cX, y: cY, rotate: tilt, scale: headScale }} className={line}>
            You Might Need
          </motion.div>
        </motion.div>

        {/* tech-stack logo row — fades out as the heading breaks apart */}
        <motion.div
          style={{ opacity: logoOpacity }}
          className="absolute bottom-[10%] left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-6 px-6"
        >
          {STACK.map(({ Icon, name }) => (
            <Icon key={name} title={name} className="h-7 w-7 text-cream/70 md:h-8 md:w-8" />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
