import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import MarqueeText from './MarqueeText'
import ExperienceCard, { type Experience } from './ExperienceCard'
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

gsap.registerPlugin(ScrollTrigger)

/**
 * Skills showcase. Two independent animation systems layered:
 *
 *  1. BACKGROUND — a giant "SKILLS" marquee looping left on a pure CSS
 *     timer (MarqueeText). Never tied to scroll; it keeps drifting while the
 *     user reads.
 *  2. FOREGROUND — a fan of tilted paper cards. The section pins and each
 *     discrete chunk of scroll reveals the next card: it flies in from an
 *     off-pose (extra tilt + offset, transparent) and settles into its resting
 *     tilt on top of the previous ones, building the stacked hand of cards.
 *     Scrolling back up plays the reveal in reverse, so it scrubs both ways —
 *     but in steps, not as a continuous blend.
 *
 * prefers-reduced-motion: no pin, no entrances — the full fan renders static,
 * and the marquee collapses to a single static line.
 */

// ── tunables ─────────────────────────────────────────────────────────────────
const SCROLL_PER_CARD = 620 // px of pinned scroll each card step owns
const MARQUEE_SPEED = 22 // seconds per marquee loop

// Content is data-driven: add / remove / reorder entries here and the pin
// distance, thresholds and z-order all follow. rotation/offset place each
// card's resting spot in the fan. Each card is one skill category.
const EXPERIENCES: Experience[] = [
  {
    index: 'ONE',
    label: 'SKILLS 01',
    items: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Framer Motion'],
    clientLabel: 'STACK:',
    client: 'FRONTEND',
    // every card RESTS dead centre with a small settle tilt; the corner it
    // waits in is described by `parkX` / `parkY` below.
    rotation: -3,
    offsetX: 0,
    offsetY: 0,
  },
  {
    index: 'TWO',
    label: 'SKILLS 02',
    items: ['Node.js', 'Express', 'REST APIs', 'Python'],
    clientLabel: 'STACK:',
    client: 'BACKEND',
    rotation: 2,
    offsetX: 0,
    offsetY: 0,
  },
  {
    index: 'THREE',
    label: 'SKILLS 03',
    items: ['MongoDB', 'PostgreSQL', 'Docker', 'Git', 'Figma'],
    clientLabel: 'STACK:',
    client: 'DATABASES & TOOLS',
    rotation: -1,
    offsetX: 0,
    offsetY: 0,
  },
]

// Where cards 2 and 3 WAIT before their turn: the left and right corners.
// Card 1 has no park pose — it is already centred when the section pins.
// Fractions of the stage, so the spread scales with the viewport.
const PARK = [
  null,
  { xf: -0.34, yf: -0.24, rotation: -16 }, // card TWO waits top-left
  { xf: 0.34, yf: 0.24, rotation: 15 }, // card THREE waits bottom-right
] as const

/** Tech-stack logos shown under the skill cards. */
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

// A waiting card sits in its corner: pushed out, over-rotated, shrunk back and
// dimmed so the centred card clearly reads as the active one.
const enterPose = (i: number, stage: { w: number; h: number }) => {
  const park = PARK[i]
  if (!park) return restPose(EXPERIENCES[i])
  return {
    x: park.xf * stage.w,
    y: park.yf * stage.h,
    rotation: park.rotation,
    scale: 0.78,
    opacity: 0.35,
  }
}

// The active pose: dead centre, full size.
const restPose = (e: Experience) => ({
  x: e.offsetX,
  y: e.offsetY,
  rotation: e.rotation,
  scale: 1,
  opacity: 1,
})

// Skeleton typography for the giant background word: hollow letterforms —
// transparent fill with a cream stroke — so the huge SKILLS reads as an
// outline the paper cards pass in front of.
const skeletonMarquee =
  'w-full font-display text-[34vh] font-black uppercase leading-none tracking-tight text-transparent md:text-[46vh] [-webkit-text-stroke:1px_rgba(245,243,235,0.28)] md:[-webkit-text-stroke:2px_rgba(245,243,235,0.28)]'

export default function ExperienceSection() {
  // the pin is scoped to the card-fan stage only — the skills block below it
  // scrolls normally once the fan is done
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const cards = cardRefs.current.filter(Boolean) as HTMLDivElement[]
    if (cards.length !== EXPERIENCES.length) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // the park corners are fractions of the stage, so they follow the viewport
    const stageSize = () => ({ w: stage.offsetWidth, h: stage.offsetHeight })

    const ctx = gsap.context(() => {
      // centre every card on the stage, then park it at its active pose
      cards.forEach((el, i) => {
        gsap.set(el, { xPercent: -50, yPercent: -50, ...restPose(EXPERIENCES[i]) })
      })

      // reduced motion: cards just sit stacked at centre — done
      if (reduced) return

      // cards 2 and 3 wait out in their corners until their step
      cards.forEach((el, i) => {
        if (i > 0) gsap.set(el, enterPose(i, stageSize()))
      })

      const N = EXPERIENCES.length
      // shown[i] mirrors whether card i is currently revealed, so onUpdate only
      // fires a tween when a threshold is actually crossed — discrete steps,
      // not a continuous scrub
      const shown = EXPERIENCES.map((_, i) => i === 0)

      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: `+=${N * SCROLL_PER_CARD}`,
        pin: true,
        anticipatePin: 1,
        // settle on the middle of a card's chunk, never between two states
        snap: {
          snapTo: EXPERIENCES.map((_, i) => (i + 0.5) / N),
          duration: { min: 0.2, max: 0.5 },
          ease: 'power1.inOut',
        },
        onUpdate(self) {
          // progress 0–1/N = card 1 alone, 1/N–2/N = cards 1+2, … (spec's
          // "which card is active is a discrete decision" mapping)
          const active = Math.min(N - 1, Math.floor(self.progress * N))
          for (let i = 1; i < N; i++) {
            const want = i <= active
            if (want === shown[i]) continue
            shown[i] = want
            // the card arriving at centre must sit on top of the stack
            gsap.set(cards[i], { zIndex: want ? 30 + i : 10 + i })
            gsap.to(
              cards[i],
              want
                ? {
                    ...restPose(EXPERIENCES[i]),
                    duration: 0.6,
                    ease: 'power2.out',
                    overwrite: 'auto',
                  }
                : {
                    ...enterPose(i, stageSize()),
                    duration: 0.45,
                    ease: 'power2.in',
                    overwrite: 'auto',
                  },
            )
          }
        },
      })

      // keep the parked corners correct when the viewport changes
      ScrollTrigger.addEventListener('refresh', () => {
        const size = stageSize()
        cards.forEach((el, i) => {
          if (i > 0 && !shown[i]) gsap.set(el, enterPose(i, size))
        })
      })
    }, stage)

    return () => ctx.revert()
  }, [])

  return (
    <section
      id="experience"
      ref={stageRef}
      className="relative z-10 h-screen overflow-hidden bg-ink text-cream"
    >
      {/* ── background marquee — time-driven, never tied to scroll ── */}
      <div className="absolute inset-0 z-0 flex items-center">
        <MarqueeText text="SKILLS" speed={MARQUEE_SPEED} className={skeletonMarquee} />
      </div>

      {/* small section tag so the pinned screen still says what it is */}
      <p className="absolute left-6 top-20 z-30 font-mono text-[10px] tracking-[0.3em] text-cream/50 md:left-10 md:top-24 md:text-xs">
        ( SKILLS )
      </p>

      {/* ── heading + caption — solid type, sits BEHIND the cards ── */}
      <div className="pointer-events-none absolute inset-x-0 top-[15%] z-10 flex flex-col items-center px-6 text-center">
        <h2 className="font-display text-2xl font-extrabold uppercase leading-[1.05] tracking-tight text-cream md:text-4xl">
          Types of Skills
          <br />
          I Have &mdash; You Might Need
        </h2>
        <p className="mt-4 max-w-md font-mono text-xs leading-relaxed text-cream/60 md:text-sm">
          The skills I reach for to design and ship fast, modern web products.
        </p>
      </div>

      {/* ── the cards — GSAP owns every transform ── */}
      <div className="absolute inset-0 z-20">
        {EXPERIENCES.map((exp, i) => (
          <ExperienceCard
            key={exp.label}
            data={exp}
            zIndex={10 + i}
            ref={(el) => {
              cardRefs.current[i] = el
            }}
          />
        ))}
      </div>

      {/* ── fixed key CTA, bottom-left, above the stack ── */}
      <a
        href="#contact"
        aria-label="Get in touch"
        className="group absolute bottom-6 left-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-[#2f7d6d] text-cream shadow-lg transition-transform duration-300 hover:scale-110 md:bottom-10 md:left-10 md:h-14 md:w-14"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45 md:h-6 md:w-6"
        >
          {/* key icon */}
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m11 12 10-10" />
          <path d="m16 7 3 3" />
        </svg>
      </a>

      {/* ── tech-stack logo row, under the fan ── */}
      <div className="absolute inset-x-0 bottom-8 z-30 flex flex-wrap items-center justify-center gap-5 px-6 md:bottom-10 md:gap-6">
        {STACK.map(({ Icon, name }) => (
          <Icon key={name} title={name} className="h-5 w-5 text-cream/60 md:h-7 md:w-7" />
        ))}
      </div>
    </section>
  )
}
