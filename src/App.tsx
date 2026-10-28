import { useEffect, useState } from 'react'
import {
  motion,
  AnimatePresence,
  animate,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import GalleryLoader from './components/GalleryLoader'
import About from './components/About'
import OurWorks from './components/OurWorks'
import ExperienceSection from './components/ExperienceSection'
import Contact from './components/Contact'
import Footer from './components/Footer'

// each entry points at the id of the section it scrolls to
const nav = [
  { label: 'ABOUT ME', href: '#myself' },
  { label: 'SKILLS', href: '#experience' },
  { label: 'CONNECT', href: '#contact' },
]

/** A centred nav link with a per-letter roll-up on hover; blurs in on load. */
function NavItem({
  label,
  href,
  index,
}: {
  label: string
  href: string
  index: number
}) {
  return (
    <motion.a
      href={href}
      initial={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ delay: 0.25 + index * 0.08, duration: 0.5, ease: 'easeOut' }}
      className="group relative inline-flex items-center font-mono text-[11px] tracking-[0.15em] text-white md:text-sm"
    >
      <span className="mr-1.5">[</span>
      <span className="inline-flex">
        {label.split('').map((ch, i) => (
          <span key={i} className="relative inline-block overflow-hidden align-top">
            <span
              className="block transition-transform duration-300 ease-out group-hover:-translate-y-full"
              style={{ transitionDelay: `${(label.length - 1 - i) * 30}ms` }}
            >
              {ch === ' ' ? ' ' : ch}
            </span>
            <span
              className="absolute inset-0 block translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0"
              style={{ transitionDelay: `${(label.length - 1 - i) * 30}ms` }}
            >
              {ch === ' ' ? ' ' : ch}
            </span>
          </span>
        ))}
      </span>
      <span className="ml-1.5">]</span>
    </motion.a>
  )
}

/** A word whose letters drop out of a mask on load, radiating from the centre. */
function AutoRevealWord({
  text,
  base,
  className,
}: {
  text: string
  base: number
  className?: string
}) {
  const chars = text.split('')
  let li = -1
  const letterIdx = chars.map((c) => (c === ' ' ? -1 : ++li))
  const center = li / 2
  return (
    // nowrap: the letters are separate inline-blocks, so without this the word
    // can break mid-word on narrow screens (e.g. "SOFTWAR / E")
    <span className={`whitespace-nowrap ${className ?? ''}`}>
      {chars.map((ch, i) =>
        ch === ' ' ? (
          <span key={i} className="inline-block">
            &nbsp;
          </span>
        ) : (
          <span key={i} className="inline-block overflow-hidden pt-[0.12em]">
            <motion.span
              className="inline-block"
              initial={{ y: '-120%' }}
              animate={{ y: '0%' }}
              transition={{
                delay: base + Math.abs(letterIdx[i] - center) * 0.07,
                duration: 0.6,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {ch}
            </motion.span>
          </span>
        ),
      )}
    </span>
  )
}

/** A number that ticks up to `to`, kicking off once the headline has landed. */
function CountUp({
  to,
  delay,
  duration,
}: {
  to: number
  delay: number
  duration: number
}) {
  const mv = useMotionValue(0)
  const [n, setN] = useState(0)

  useEffect(() => {
    const controls = animate(mv, to, { delay, duration, ease: [0.16, 1, 0.3, 1] })
    const unsub = mv.on('change', (v) => setN(Math.round(v)))
    return () => {
      controls.stop()
      unsub()
    }
  }, [mv, to, delay, duration])

  return <>{n}</>
}

/** Fixed line at the very top that fills left→right as you scroll the page. */
function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div
      style={{ scaleX: scrollYProgress }}
      className="fixed left-0 top-0 z-80 h-1 w-full origin-left bg-ink"
    />
  )
}

/**
 * Fixed top bar, sticks over every section. `mix-blend-difference` inverts it
 * against whatever is behind, so it stays legible on both cream and black.
 */
function Header({ hidden }: { hidden: boolean }) {
  const [open, setOpen] = useState(false)

  // lock body scroll while the mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      {/* ── mobile menu overlay ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-60 flex flex-col items-center justify-center gap-8 bg-ink md:hidden"
          >
            {nav.map(({ label, href }, i) => (
              <motion.a
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + i * 0.06, duration: 0.35 }}
                className="font-display text-3xl font-black uppercase tracking-tight text-cream"
              >
                {label}
              </motion.a>
            ))}
            <motion.a
              href="#contact"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + nav.length * 0.06, duration: 0.35 }}
              className="mt-4 border-b border-cream/40 pb-1 font-mono text-sm tracking-[0.15em] text-cream"
            >
              CONTACT ME ↗
            </motion.a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── hamburger / close (mobile only) — above the overlay ── */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        className={`fixed right-6 top-7 z-70 flex h-8 w-8 flex-col items-center justify-center gap-1.5 md:hidden ${
          hidden && !open ? 'pointer-events-none opacity-0' : ''
        }`}
      >
        <span
          className={`block h-0.5 w-6 transition-all duration-300 ${
            open ? 'translate-y-2 rotate-45 bg-cream' : 'bg-ink'
          }`}
        />
        <span
          className={`block h-0.5 w-6 transition-all duration-300 ${
            open ? 'opacity-0' : 'bg-ink'
          }`}
        />
        <span
          className={`block h-0.5 w-6 transition-all duration-300 ${
            open ? '-translate-y-2 -rotate-45 bg-cream' : 'bg-ink'
          }`}
        />
      </button>

      <motion.header
        animate={{ opacity: hidden ? 0 : 1, y: hidden ? -24 : 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className={`fixed inset-x-6 top-6 z-50 flex items-start justify-between mix-blend-difference md:inset-x-10 md:top-8 ${
          hidden ? 'pointer-events-none' : ''
        }`}
      >
      <a
        href="#"
        className="font-display text-lg font-black uppercase leading-[0.85] tracking-tight text-white md:text-2xl"
      >
        Meet
        <br />
        RØJ
      </a>

      <nav className="absolute left-1/2 hidden -translate-x-1/2 gap-6 md:flex lg:gap-12">
        {nav.map((l, i) => (
          <NavItem key={l.label} label={l.label} href={l.href} index={i} />
        ))}
      </nav>

      <motion.a
        href="#contact"
        initial={{ opacity: 0, filter: 'blur(6px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="group relative hidden items-center gap-2 overflow-hidden pb-1 font-mono text-[11px] tracking-[0.15em] text-white md:inline-flex md:text-sm"
      >
        CONTACT&nbsp;ME
        {/* arrow starts diagonal (↗) and rotates to horizontal (→) on hover */}
        <span className="inline-block transition-transform duration-300 ease-out group-hover:rotate-45">
          ↗
        </span>
        {/* base underline — dim so the bright shine reads against it */}
        <span className="pointer-events-none absolute bottom-0 left-0 h-px w-full bg-white/35" />
        {/* shine travels ALONG the line, left → right, on hover */}
        <span className="pointer-events-none absolute bottom-0 left-0 h-px w-1/2 -translate-x-full bg-linear-to-r from-transparent via-white to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[200%]" />
      </motion.a>
      </motion.header>
    </>
  )
}

/* ── peel-off sticker: sliced into strips that roll onto a cylinder ─────────── */
const STICKER_W = 340
const STICKER_H = 140 // snug to the 3 lines — no dead space at the bottom
const STRIPS = 56 // more strips = finer facets = no visible seam lines
const ROLL_R = 26 // radius of the roll the sticker curls into

/** The printed face of the sticker. Each strip renders this, offset, to show its slice. */
function StickerFace() {
  return (
    <div
      style={{
        width: STICKER_W,
        height: STICKER_H,
        background: 'linear-gradient(160deg, #f9edaa 0%, #f3e18c 78%, #e8d478 100%)',
      }}
      className="px-7 pb-6 pt-5 font-display text-lg font-semibold uppercase leading-tight tracking-tight text-ink md:text-2xl"
    >
      <p>/ Designer</p>
      <p>/ Developer</p>
      <p>/ Problem Solver</p>
    </div>
  )
}

/**
 * One vertical slice. `peel` is 1 when the sticker is fully rolled into a tube,
 * 0 when it's stuck flat. The peel line sits at STICKER_W * (1 - peel); anything
 * to the RIGHT of it is wrapped around a cylinder of radius ROLL_R.
 * Animating peel 1 → 0 on load makes the sticker UNROLL onto the page.
 */
function PeelStrip({ peel, i }: { peel: MotionValue<number>; i: number }) {
  const stripW = STICKER_W / STRIPS
  const xi = (i + 0.5) * stripW // this strip's centre, from the sticker's left edge

  // how far this strip has wrapped around the roll (arc length → angle)
  const theta = (v: number) => {
    const amt = Math.min(1, Math.max(0, v))
    const front = STICKER_W * (1 - amt) // peel line moves right → left
    return Math.max(0, xi - front) / ROLL_R // radians
  }

  const x = useTransform(peel, (v) => {
    const th = theta(v)
    return ROLL_R * Math.sin(th) - th * ROLL_R // slide onto the cylinder
  })
  const z = useTransform(peel, (v) => ROLL_R * (1 - Math.cos(theta(v)))) // lift off the surface
  const rotateY = useTransform(peel, (v) => (theta(v) * 180) / Math.PI)

  return (
    <motion.div
      style={{ x, z, rotateY, left: i * stripW, width: stripW + 1.6 }}
      className="absolute top-0 h-full transform-3d"
    >
      {/* printed side */}
      <div className="absolute inset-0 overflow-hidden backface-hidden">
        <div style={{ position: 'absolute', left: -i * stripW, top: 0 }}>
          <StickerFace />
        </div>
      </div>
      {/* blank paper back — seen once a strip rolls past 90° */}
      <div
        className="absolute inset-0 backface-hidden"
        style={{ transform: 'rotateY(180deg)', background: '#e3d49a' }}
      />
    </motion.div>
  )
}

/** Editorial hero: giant role headline, centred portrait, corner meta. */
function Hero() {
  // the stack sticker is APPLIED on load: it starts rolled into a tube (peel=1)
  // and unrolls flat onto the page (peel→0), then just stays there.
  const peel = useMotionValue(1)
  useEffect(() => {
    // late enough that the headline / portrait / nav have all settled first
    const controls = animate(peel, 0, {
      delay: 1.2,
      duration: 1.3,
      ease: [0.16, 1, 0.3, 1],
    })
    return () => controls.stop()
  }, [peel])
  // hidden while it's still fully rolled (during the delay) — it only appears
  // once it actually starts unrolling, so nothing sits on screen beforehand
  const stickerOpacity = useTransform(peel, [1, 0.97], [0, 1])

  return (
    // a plain screen that scrolls up and away normally; the next section's
    // curved black cap follows directly beneath it in the flow, so the curve
    // replaces the straight boundary line as it enters from the bottom
    <div className="relative h-screen bg-cream text-ink">
      <div className="relative h-full overflow-hidden">
        <motion.div
          initial={{ y: '-100%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-full w-full"
        >
          {/* ── giant role headline + index number ── */}
          <div className="absolute inset-x-6 top-[16%] z-10 md:inset-x-10">
            {/* counts up to 2027 once the Software/Developer reveal lands */}
            <span className="mb-1 block font-mono text-xs tabular-nums tracking-[0.25em] text-ink/70 md:text-sm">
              @<CountUp to={2027} delay={1.55} duration={1.4} />
            </span>
            <h1 className="font-display font-black uppercase leading-[0.85] tracking-tight text-[13vw] md:text-[12.5vw]">
              <AutoRevealWord text="Software" base={0.35} className="block" />
              <AutoRevealWord
                text="Developer"
                base={0.6}
                className="block pl-[6vw] md:pl-[14vw]"
              />
            </h1>
          </div>

          {/* ── portrait — reveals in place (top→bottom wipe) after the headline.
                 The dive into its hole is driven by the wrapper's scale above. ── */}
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            transition={{ delay: 0.4, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            style={{ x: '-50%' }}
            className="absolute left-1/2 top-[34%] z-20 w-[52vw] max-w-56 md:top-[36%] md:w-[44vw] md:max-w-75"
          >
            <img
              src="/showreel-poster.jpeg"
              alt="Meet Roj"
              className="aspect-4/5 w-full object-cover grayscale"
            />
          </motion.div>

          {/* ── left: what I do — a sticker that UNROLLS onto the page on load ── */}
          <motion.div
            style={{ opacity: stickerOpacity }}
            className="absolute bottom-[9%] left-6 z-30 origin-bottom-left -rotate-4 scale-[0.66] md:left-10 md:scale-100"
          >
            <div
              style={{ width: STICKER_W, height: STICKER_H, perspective: 700 }}
              className="relative transform-3d drop-shadow-[0_14px_22px_rgba(13,13,13,0.45)]"
            >
              {Array.from({ length: STRIPS }).map((_, i) => (
                <PeelStrip key={i} peel={peel} i={i} />
              ))}
            </div>

            {/* tape — slapped on once the sticker has finished unrolling */}
            <motion.span
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 2.05, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute -top-3 left-1/2 z-10 h-6 w-24 -translate-x-1/2 -rotate-3 bg-cream/75 shadow-sm backdrop-blur-[1px]"
            />
          </motion.div>

          {/* ── right: location meta (sits under the photo on phones) ──
                 Desktop `top` is derived, not guessed: the headline block starts
                 at 16% and its two lines are vw-sized (2 × 12.5vw × 0.85 leading
                 = 21.25vw) plus the @year span, so a fixed % would slide back
                 under the letters on wider screens. The calc keeps it clear of
                 the headline's baseline at every aspect ratio. */}
          <span className="absolute right-6 top-[68%] z-30 font-mono text-[9px] tracking-[0.3em] text-ink md:right-10 md:top-[calc(16%_+_21.25vw_+_3.5rem)] md:text-sm md:tracking-[0.45em]">
            BASED&nbsp;&nbsp;IN&nbsp;&nbsp;INDORE
          </span>

          {/* ── bottom-centre intro line ── */}
          <p className="absolute inset-x-0 bottom-8 z-30 mx-auto max-w-lg px-6 text-center font-mono text-[10px] uppercase leading-relaxed tracking-wide text-ink/80 md:text-xs">
            I&rsquo;m a MERN stack developer who takes client projects from an
            empty folder to a finished, working product.
          </p>
        </motion.div>

      </div>
    </div>
  )
}

function App() {
  // cover → ready (hero mounts + animates in)
  const [phase, setPhase] = useState<'cover' | 'ready'>('cover')

  return (
    <main className="relative">
      <AnimatePresence>
        {phase === 'cover' && (
          <GalleryLoader key="loading" onComplete={() => setPhase('ready')} />
        )}
      </AnimatePresence>

      {/* mount the hero fresh once the intro is done, so its entrance + scroll
          animations play when it's actually visible */}
      {phase === 'ready' && (
        <>
          <ScrollProgress />
          <Header hidden={false} />
          {/* the hero scrolls up normally; the 2nd section follows flush behind
              it — an 18vh cap whose black dome curve leads (its transparent
              corners show the cream body behind, same cream as the hero), with
              the About content directly after. Nothing black above the fold at
              rest, no blank band, no pinning. */}
          <div className="relative">
            <Hero />
            {/* NO z-index here — a positioned later sibling already paints over
                the sticky hero, and a z-index would trap About's fixed -z-10
                backdrop inside this wrapper, painting it OVER the hero (blank
                cream screen) */}
            <div className="relative">
              {/* big reference-sized dome: same curve, but the strip is cropped
                  to 36vh (the minimum that still keeps the seam corners black)
                  so the section content sits higher, closer under the crest */}
              {/* bg-cream on the strip: the corners beside the arc are OPAQUE
                  cream, never the fixed backdrop mid-flip (which reads gray) */}
              <div aria-hidden="true" className="relative -mb-px h-[36vh] overflow-hidden bg-cream">
                <div
                  style={{ borderRadius: '50% 50% 0 0 / 100% 100% 0 0' }}
                  className="absolute left-[-4%] top-0 h-[52vh] w-[108%] bg-ink"
                />
              </div>
              <About />
            </div>
          </div>
          {/* pinned OUR WORKS horizontal-scroll showcase — opaque black panel */}
          <OurWorks />
          <ExperienceSection />
          {/* footer-reveal is scoped to this wrapper: the sticky footer can
              only pin while THIS block is on screen — never earlier */}
          <div className="relative">
            <Contact />
            <Footer />
          </div>
        </>
      )}
    </main>
  )
}

export default App
