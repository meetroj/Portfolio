import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import RevealText from './RevealText'
import FramedImage, { type Shot } from './FramedImage'

gsap.registerPlugin(ScrollTrigger)

/**
 * The work showcase — a standalone pinned section, scrubbed by scroll.
 *
 * While pinned: the giant OUR WORK headline grows letter by letter out of a
 * bottom mask (background layer), the shots fly in from off-screen right with
 * a velocity-proportional RGB-split smear that clears as each one settles,
 * viewfinder brackets snap around each shot on arrival, and the subtitle fades
 * in last. One master timeline with labels (textReveal / image1In / image2In /
 * image3In / subtitleIn) owns all relative timing.
 */

// ONE knob: how many px of scroll drive the whole pinned sequence.
const SCROLL_LENGTH = 3400

// Config-driven shot list — swap sources / rest spots / travel here; the
// timeline logic below reads it and never needs touching.
const SHOTS: Shot[] = [
  {
    // two-stage: enters as a small thumbnail high on the right, then grows
    // into the main content area while still sliding right → left
    src: '/1.jpeg',
    rest: { left: '16%', top: '9%' },
    width: 'min(30vw, 460px)',
    aspect: '3 / 2',
    from: { x: '100vw', y: '-4vh', scale: 0.45 },
    mid: { x: '46vw', y: '-2vh', scale: 0.5, at: 0.45 },
  },
  {
    src: '/2.jpeg',
    rest: { left: '56%', top: '46%' },
    width: 'min(24vw, 330px)',
    aspect: '1 / 1',
    from: { x: '55vw', y: '0vh', scale: 1 },
  },
  {
    src: '/showreel-tux.jpeg',
    rest: { left: '76%', top: '7%' },
    width: 'min(22vw, 300px)',
    aspect: '3 / 4',
    from: { x: '35vw', y: '0vh', scale: 1 },
  },
]

// where each shot's travel begins on the master timeline (timeline seconds are
// relative units under scrub — only the ratios matter)
const IMG_START = [0.7, 2.0, 3.0]

export default function HeroReveal() {
  const sectionRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let tick: (() => void) | null = null

    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray<HTMLElement>('.rt-char', section)
      const rigs = gsap.utils.toArray<HTMLElement>('.fi-rig', section)

      if (reduced) {
        // reduced-motion fallback: no pin, no smear, no scrub — everything
        // simply fades/slides in once as the section scrolls into view
        gsap.set(section.querySelectorAll('.fi-red, .fi-cyan'), { opacity: 0 })
        gsap.from(chars, {
          yPercent: 40,
          opacity: 0,
          stagger: 0.02,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: section, start: 'top 65%', once: true },
        })
        gsap.from([...rigs, '.hr-subtitle'], {
          y: 32,
          opacity: 0,
          stagger: 0.15,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: section, start: 'top 45%', once: true },
        })
        return
      }

      // ── start states ──
      // headline letters parked fully below their masks, slightly stretched so
      // the rise reads as GROWING, not sliding
      gsap.set(chars, { yPercent: 112, scaleY: 1.3, transformOrigin: '50% 100%' })
      SHOTS.forEach((s, i) => {
        if (rigs[i]) gsap.set(rigs[i], { x: s.from.x, y: s.from.y, scale: s.from.scale })
      })
      gsap.set(section.querySelectorAll('.fi-bk'), { opacity: 0, scale: 1.6 })
      gsap.set('.hr-subtitle', { opacity: 0, y: 30 })

      // ── the master timeline, scrubbed by the pin ──
      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: `+=${SCROLL_LENGTH}`,
          pin: true,
          scrub: 1, // slight smoothing, still fully scroll-driven
          anticipatePin: 1,
        },
      })

      tl.addLabel('textReveal', 0).to(
        chars,
        { yPercent: 0, scaleY: 1, duration: 1.6, stagger: 0.09, ease: 'power3.out' },
        'textReveal',
      )

      SHOTS.forEach((shot, i) => {
        const rig = rigs[i]
        if (!rig) return
        const label = `image${i + 1}In`
        const dur = shot.mid ? 1.8 : 1.3
        tl.addLabel(label, IMG_START[i])

        if (shot.mid) {
          // one continuous scrubbed tween through the thumbnail stage — the
          // position, scale and (implicitly) bracket geometry interpolate
          // together, never as two separate animations
          tl.to(
            rig,
            {
              keyframes: [
                {
                  x: shot.mid.x,
                  y: shot.mid.y,
                  scale: shot.mid.scale,
                  duration: dur * shot.mid.at,
                  ease: 'power1.inOut',
                },
                {
                  x: 0,
                  y: 0,
                  scale: 1,
                  duration: dur * (1 - shot.mid.at),
                  ease: 'power2.out',
                },
              ],
            },
            label,
          )
        } else {
          tl.to(rig, { x: 0, y: 0, scale: 1, duration: dur }, label)
        }

        // focus lock: brackets pop around the shot right as it arrives —
        // a slight overshoot-in, settle, like a camera finding focus
        tl.to(
          rig.querySelectorAll('.fi-bk'),
          {
            keyframes: [
              { opacity: 1, scale: 0.9, duration: 0.16 },
              { scale: 1, duration: 0.1 },
            ],
            stagger: 0.03,
          },
          `${label}+=${dur - 0.13}`,
        )
      })

      tl.addLabel('subtitleIn', IMG_START[2] + 1.5)
        .to('.hr-subtitle', { opacity: 1, y: 0, duration: 0.7 }, 'subtitleIn')
        // settle beat: dead scroll at the end so the unpin releases from a
        // fully-resolved frame — no snap when normal scrolling resumes
        .to({}, { duration: 0.5 })

      // ── velocity-proportional chromatic aberration ──
      // Every frame, each rig's red/cyan channels are offset by how fast the
      // rig moved THIS frame (smoothed) — a real motion smear that trails
      // during travel and converges to zero as the shot settles.
      const split = rigs.map((rig) => ({
        rig,
        setRed: gsap.quickSetter(rig.querySelector('.fi-red') as HTMLElement, 'x', 'px'),
        setCyan: gsap.quickSetter(rig.querySelector('.fi-cyan') as HTMLElement, 'x', 'px'),
        last: NaN,
        off: 0,
      }))
      tick = () => {
        for (const s of split) {
          const x = Number(gsap.getProperty(s.rig, 'x'))
          if (Number.isNaN(s.last)) s.last = x
          const target = gsap.utils.clamp(-20, 20, (x - s.last) * 0.55)
          s.last = x
          s.off += (target - s.off) * 0.22 // ease toward the live velocity
          const v = Math.abs(s.off) < 0.03 ? 0 : s.off
          s.setRed(v)
          s.setCyan(-v)
        }
      }
      gsap.ticker.add(tick)
    }, section)

    return () => {
      if (tick) gsap.ticker.remove(tick)
      ctx.revert()
    }
  }, [])

  return (
    <section
      id="work"
      ref={sectionRef}
      className="relative z-10 bg-ink text-cream"
    >
      <div className="relative h-screen overflow-hidden">
        {/* the headline — BACKGROUND layer, everything else stacks on top */}
        <h2 className="poster pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center text-[19vw] leading-none tracking-[0.01em]">
          <RevealText text="OUR WORK" />
        </h2>

        {/* the shots — z-10, layered over the type */}
        {SHOTS.map((shot) => (
          <FramedImage key={shot.src} shot={shot} />
        ))}

        {/* subtitle — fades in last, also on top of the background text */}
        <p className="hr-subtitle absolute inset-x-0 bottom-[13%] z-20 mx-auto max-w-xl px-6 text-center font-sans text-base text-cream/70 md:text-xl">
          A selection of client work &mdash; taken from an empty folder to a
          live, working product.
        </p>

        {/* pinned side tab — sits still on the right edge for the whole ride */}
        <div className="absolute right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-5 bg-cream px-2.5 pb-5 pt-3 text-ink">
          <span className="font-display text-lg font-black leading-none">W.</span>
          <span
            style={{ writingMode: 'vertical-rl' }}
            className="font-mono text-[10px] tracking-[0.25em]"
          >
            WORKS
          </span>
        </div>
      </div>
    </section>
  )
}
