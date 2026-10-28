import { useCallback, useEffect, useRef, useState } from 'react'
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import Avatar3D from './Avatar3D'

/** One masked letter whose rise is scrubbed by the shared scroll progress. */
function RevealLetter({
  ch,
  progress,
  start,
  end,
}: {
  ch: string
  progress: MotionValue<number>
  start: number
  end: number
}) {
  const y = useTransform(progress, [start, end], ['-120%', '0%'])
  return (
    <span className="inline-block overflow-hidden pt-[0.12em]">
      <motion.span className="inline-block" style={{ y }}>
        {ch === ' ' ? ' ' : ch}
      </motion.span>
    </span>
  )
}

const rise = {
  hidden: { opacity: 0, y: 40 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

/**
 * The media cycled through as the cursor moves — it trails behind like a tail.
 * From /public/hover, in order: six stills and three clips. The clips play muted
 * + looping in place rather than showing a dead first frame.
 */
const TRAIL_MEDIA = [
  '/hover/1.jpeg',
  '/hover/2.jpeg',
  '/hover/3.jpeg',
  '/hover/4.jpeg',
  '/hover/5.jpeg',
  '/hover/6.mp4',
  '/hover/7.mp4',
  '/hover/8.jpeg',
  '/hover/9.mp4',
]

const isVideo = (src: string) => src.endsWith('.mp4')

type TrailItem = { id: number; x: number; y: number; src: string; rot: number }

export default function About() {
  const [trail, setTrail] = useState<TrailItem[]>([])
  const sectionRef = useRef<HTMLElement>(null)
  const last = useRef({ x: 0, y: 0 })
  const pointer = useRef({ cx: -9999, cy: -9999 }) // latest cursor, viewport coords
  const idRef = useRef(0)
  const imgRef = useRef(0)

  // drop a new photo at (x,y) — in section coords — once it's far enough from the last
  const spawn = useCallback((x: number, y: number) => {
    if (Math.hypot(x - last.current.x, y - last.current.y) < 90) return
    last.current = { x, y }
    const id = idRef.current++
    const src = TRAIL_MEDIA[imgRef.current++ % TRAIL_MEDIA.length]
    const rot = (id % 2 ? 1 : -1) * (4 + (id % 4) * 3)
    setTrail((t) => [...t, { id, x, y, src, rot }])
    window.setTimeout(() => setTrail((t) => t.filter((it) => it.id !== id)), 850)
  }, [])

  // ABOUT ME heading — reveal is scrubbed as it scrolls from entering to centre
  const headingRef = useRef<HTMLHeadingElement>(null)
  // the heading now sits at the TOP of the section, so the reveal must run its
  // whole course while the heading climbs the lower half of the screen — start
  // as its top clears the bottom edge, done by the time its bottom passes 60%
  const { scrollYProgress: headingP } = useScroll({
    target: headingRef,
    offset: ['0 0.95', '1 0.6'],
  })
  // the FIXED backdrop still eases cream → black over the reveal so everything
  // AFTER About sits on black; the section itself is solid ink from the start —
  // it arrives riding its curved black top edge, content and all
  const bg = useTransform(headingP, [0.5, 1], ['#eeece4', '#0d0d0d'])


  const onMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const rect = e.currentTarget.getBoundingClientRect()
      pointer.current = { cx: e.clientX, cy: e.clientY }
      spawn(e.clientX - rect.left, e.clientY - rect.top)
    },
    [spawn],
  )

  // scrolling moves the section under a still cursor → also spawns a trail,
  // but ONLY while this section is in view and the cursor is over it
  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      const x = pointer.current.cx - rect.left
      const y = pointer.current.cy - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return
      spawn(x, y)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [spawn])

  return (
    <>
      {/* full-screen backdrop — flips cream → black when A,E land */}
      <motion.div
        style={{ backgroundColor: bg }}
        className="pointer-events-none fixed inset-0 -z-10"
      />
      <motion.section
        id="myself"
        ref={sectionRef}
        onMouseMove={onMove}
        className="relative z-10 flex min-h-screen flex-col justify-start overflow-hidden bg-ink px-8 pb-16 pt-8 text-cream md:px-16 md:pb-20 md:pt-10"
      >
      {/* cursor image-trail — photos appear at the pointer and fade, BEHIND the text */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <AnimatePresence>
          {trail.map((it) => (
            <motion.div
              key={it.id}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1, rotate: it.rot }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: it.x, top: it.y, x: '-50%', y: '-50%' }}
              className="absolute h-40 w-32 overflow-hidden rounded-xl shadow-2xl grayscale md:h-52 md:w-40"
            >
              {isVideo(it.src) ? (
                <video
                  src={it.src}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <img src={it.src} alt="" className="h-full w-full object-cover" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* giant ABOUT ME — each letter rises out of a mask as it scrolls in */}
      <h2
        ref={headingRef}
        className="relative z-10 -mt-8 mb-20 flex flex-nowrap whitespace-nowrap pl-8 font-display text-[11vw] font-medium uppercase leading-[0.85] tracking-tight md:-mt-10 md:mb-28 md:pl-115 md:text-[8.5vw]"
      >
        {(() => {
          // reveal radiates from the CENTRE letter outward in pairs:
          // U → (O,T) → (B,M) → (A,E)
          const chars = 'ABOUT ME'.split('')
          let li = -1
          const letterIdx = chars.map((c) => (c === ' ' ? -1 : ++li))
          const center = li / 2 // (count-1)/2
          return chars.map((ch, i) => {
            if (ch === ' ')
              return (
                <span key={i} className="inline-block">
                  &nbsp;&nbsp;
                </span>
              )
            const ring = Math.abs(letterIdx[i] - center)
            const start = 0.06 + ring * 0.22
            return (
              <RevealLetter
                key={i}
                ch={ch}
                progress={headingP}
                start={start}
                end={start + 0.24}
              />
            )
          })
        })()}
      </h2>

      <div className="relative z-10 mx-auto mt-4 grid w-full max-w-7xl grid-cols-1 gap-10 md:mt-6 md:grid-cols-2 md:gap-12">
        {/* left column: Hey! (top) + bold intro (bottom) */}
        <div className="flex flex-col justify-start gap-6 md:gap-10">
          <motion.h2
            custom={0}
            variants={rise}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.6 }}
            className="font-display text-6xl font-medium leading-none md:text-7xl"
          >
            Hey!
          </motion.h2>

          <motion.p
            custom={1}
            variants={rise}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.6 }}
            className="max-w-xs text-lg font-bold leading-snug md:text-2xl"
          >
            I&rsquo;m Meet Roj — I enjoy doing cool stuff. I write{' '}
            <span className="opacity-40 line-through decoration-2">broken</span> code, then
            I fix it. I have fun building cool projects, and that&rsquo;s how I
            keep improving as a software engineer.
          </motion.p>
        </div>

        {/* centre: animated 3D avatar, standing between the two text columns */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden h-136 w-96 -translate-x-1/2 -translate-y-1/2 md:block">
          <Avatar3D className="pointer-events-auto h-full w-full" />
        </div>

        {/* right column: description + CTA */}
        <motion.div
          custom={2}
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="flex flex-col justify-start gap-5 md:mt-6 md:pl-40"
        >
          <p className="text-base leading-relaxed opacity-80 md:text-lg">
            I build modern, scalable web apps with React on the front end and
            Node.js, Express &amp; MongoDB on the back end &mdash; clean
            interfaces backed by solid, well-structured APIs.
          </p>
          <p className="text-lg leading-relaxed opacity-80">
            Over the years I&rsquo;ve shipped multiple full-stack products for
            clients, owning the whole stack end-to-end and helping them launch
            faster.
          </p>
        </motion.div>
      </div>
      </motion.section>
    </>
  )
}
