import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  type MotionValue,
} from 'framer-motion'
import Matter from 'matter-js'

const PARTS = [
  { t: 'Development', dim: false },
  { t: 'is not just writing code, but', dim: true },
  { t: 'a tool for solving real problems and growth.', dim: false },
]

const WORDS = PARTS.flatMap((p) => p.t.split(' ').map((w) => ({ w, dim: p.dim })))

type Spawn = { gi: number; ch: string; dim: boolean; x: number; y: number; w: number; h: number }

/** A letter: lights up over scroll; hides once physics takes over. */
function Char({
  ch,
  dim,
  progress,
  rStart,
  rEnd,
  hidden,
  elRef,
}: {
  ch: string
  dim: boolean
  progress: MotionValue<number>
  rStart: number
  rEnd: number
  hidden: boolean
  elRef: (el: HTMLSpanElement | null) => void
}) {
  const color = useTransform(progress, [rStart, rEnd], ['#333333', dim ? '#6b6b6b' : '#eeece4'])
  return (
    <motion.span
      ref={elRef}
      style={{ color, opacity: hidden ? 0 : 1 }}
      className="inline-block"
    >
      {ch}
    </motion.span>
  )
}

/**
 * Pinned statement: words light up → the block drops → EVERY letter becomes an
 * independent physics body (Matter.js) and collapses into a pile on the floor.
 */
export default function Statement() {
  const ref = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const textEls = useRef<Record<number, HTMLSpanElement | null>>({})
  const overlayEls = useRef<Record<number, HTMLSpanElement | null>>({})
  const spawnRef = useRef<Spawn[]>([])
  const pointer = useRef({ x: -9999, y: -9999 }) // cursor in viewport coords

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })
  const [dropped, setDropped] = useState(false)
  const [physics, setPhysics] = useState(false)
  // which letters are currently physics-active (grows: chosen first, then the rest)
  const [active, setActive] = useState<Set<number>>(new Set())
  useMotionValueEvent(scrollYProgress, 'change', (v) => setDropped(v >= 0.5))

  // once the block has dropped, capture EVERY letter and switch to physics
  useEffect(() => {
    if (!dropped) {
      setPhysics(false)
      setActive(new Set())
      spawnRef.current = []
      return
    }
    const t = window.setTimeout(() => {
      const stage = stageRef.current
      if (!stage) return
      const sr = stage.getBoundingClientRect()
      const spawn: Spawn[] = []
      for (const [key, el] of Object.entries(textEls.current)) {
        if (!el) continue
        const r = el.getBoundingClientRect()
        spawn.push({
          gi: Number(key),
          ch: el.textContent ?? '',
          dim: el.dataset.dim === '1',
          x: r.left - sr.left,
          y: r.top - sr.top,
          w: r.width,
          h: r.height,
        })
      }
      spawnRef.current = spawn
      setPhysics(true)
    }, 340)
    return () => window.clearTimeout(t)
  }, [dropped])

  // STRUCTURAL COLLAPSE: every letter is a physics body from the start, frozen
  // (static) in place so the text holds. The chosen letters are released first
  // and fall; as a falling letter STRIKES a still-standing one, that letter is
  // knocked loose too — a real chain reaction, not letters passing through text.
  useEffect(() => {
    if (!physics) return
    const stage = stageRef.current
    const spawn = spawnRef.current
    if (!stage || !spawn.length) return

    const W = stage.clientWidth
    const H = stage.clientHeight
    const { Engine, Runner, Bodies, Composite, Body, Events } = Matter

    const engine = Engine.create()
    engine.gravity.y = 1.1
    engine.positionIterations = 12
    engine.velocityIterations = 10

    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, H + 120, W + 1200, 240, { isStatic: true }), // floor (top at H)
      Bodies.rectangle(-120, H / 2, 240, H * 5, { isStatic: true }), // left wall
      Bodies.rectangle(W + 120, H / 2, 240, H * 5, { isStatic: true }), // right wall
    ])

    const spawnByGi: Record<number, Spawn> = {}
    spawn.forEach((s) => (spawnByGi[s.gi] = s))

    // x extents — used for the sideways topple (left half → left, right → right)
    const centers = spawn.map((s) => s.x + s.w / 2)
    const minX = Math.min(...centers)
    const maxX = Math.max(...centers)
    const span = maxX - minX || 1
    const mid = (minX + maxX) / 2
    const NUM_COLS = 14
    const STEP = 120 // ms between each column as the break rolls inward

    // The CHOSEN letters — D, T of DEVELOPMENT · I(is) · T(just) · W(writing) ·
    // E(code,) — snap off FIRST, all together and fast. Every OTHER letter then
    // caves in slowly after them (both-sides columns inward, centre slowest).
    const CHOSEN = new Set([0, 10, 11, 19, 20, 30])
    const LEAD = 450 // ms — how long the rest wait before they start collapsing
    const fallTime: Record<number, number> = {}
    for (const s of spawn) {
      if (CHOSEN.has(s.gi)) {
        fallTime[s.gi] = 0
        continue
      }
      const c = s.x + s.w / 2
      const band = Math.min(NUM_COLS - 1, Math.floor(((c - minX) / span) * NUM_COLS))
      const rank = Math.min(band, NUM_COLS - 1 - band) // outer columns = rank 0
      // mild rank² term: centre is last, but the gaps stay small so the collapse
      // keeps flowing instead of freezing on the middle columns
      fallTime[s.gi] = LEAD + Math.round(STEP * rank * (1 + rank * 0.4)) // eases toward centre
    }

    // Build a body for EVERY letter up-front, all frozen (static) in place. A
    // frozen letter is an invisible collider whose TEXT stays visible; releasing
    // it (setStatic false) drops it, hides the text and shows the driven glyph.
    // Bodies are a bit smaller than the letter cell, so there are gaps between
    // neighbours — nothing collides until a letter actually moves.
    type LetterBody = Matter.Body & { gi?: number }
    const bodyByGi: Record<number, LetterBody> = {}
    for (const s of spawn) {
      const body = Bodies.rectangle(
        s.x + s.w / 2,
        s.y + s.h / 2,
        Math.max(10, s.w * 0.78),
        Math.max(10, s.h * 0.6),
        { restitution: 0.2, friction: 0.6, frictionAir: 0.02 },
      ) as LetterBody
      // freeze via setStatic (NOT the isStatic option) so the body records its
      // real mass — otherwise setStatic(false) later leaves it with ∞ mass and
      // it never falls.
      Body.setStatic(body, true)
      body.gi = s.gi
      bodyByGi[s.gi] = body
      Composite.add(engine.world, body)
    }

    // release = let a frozen letter fall. It leans outward (left half → left,
    // right → right) with a gentle tumble; physics + any impact do the rest.
    const released = new Set<number>()
    const release = (gi: number) => {
      if (released.has(gi)) return
      const body = bodyByGi[gi]
      const s = spawnByGi[gi]
      if (!body || !s) return
      released.add(gi)
      Body.setStatic(body, false)
      const c = s.x + s.w / 2
      const dir = c < mid ? -1 : 1
      const dist = Math.abs(c - mid) / (span / 2) // 0 (centre) → 1 (edge)
      const jitter = Math.random() - 0.5
      Body.setVelocity(body, { x: dir * (0.2 + dist * 0.8) + jitter * 1.1, y: 0 })
      Body.setAngularVelocity(body, dir * (0.02 + dist * 0.04) + jitter * 0.02)
      setActive((prev) => new Set(prev).add(gi))
    }

    // scheduled release: chosen at t=0, the rest on the slow inward timing
    const timers = Object.entries(fallTime).map(([giStr, t]) =>
      window.setTimeout(() => release(Number(giStr)), t),
    )

    // COLLISION reaction: when a falling (dynamic) letter hits a letter that is
    // still standing (static), knock that one loose too, so a collapsing letter
    // takes its neighbours down with it instead of passing straight through.
    const onHit = (evt: Matter.IEventCollision<Matter.Engine>) => {
      for (const pair of evt.pairs) {
        const a = pair.bodyA as LetterBody
        const b = pair.bodyB as LetterBody
        if (a.gi == null || b.gi == null) continue // one side is a wall/floor
        if (!a.isStatic && b.isStatic) release(b.gi)
        else if (!b.isStatic && a.isStatic) release(a.gi)
      }
    }
    Events.on(engine, 'collisionStart', onHit)

    // track the cursor so fallen letters can flee from it
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', onMove)

    const REPEL_R = 180 // px radius the cursor pushes letters within
    const REPEL_K = 0.007 // soft push strength (anticipation zone)
    const CORE_R = 78 // hard no-touch radius — the cursor can never enter this

    // Run the repel on EVERY physics tick (afterUpdate), not the RAF loop, so a
    // fast-FALLING letter is deflected/clamped the same step it moves. Because
    // this fires before the DOM sync reads positions, no letter is ever rendered
    // inside the core — you can't touch one even while it's still falling.
    const repel = () => {
      const rect = stage.getBoundingClientRect()
      const mx = pointer.current.x - rect.left // cursor in stage-local coords
      const my = pointer.current.y - rect.top
      released.forEach((gi) => {
        const body = bodyByGi[gi]
        if (!body) return
        const dx = body.position.x - mx
        const dy = body.position.y - my
        const d2 = dx * dx + dy * dy
        if (d2 >= REPEL_R * REPEL_R || d2 <= 0.5) return
        const d = Math.sqrt(d2)
        const nx = dx / d
        const ny = dy / d
        if (d < CORE_R) {
          // ease the letter out to the boundary but KEEP its sideways motion —
          // only cancel the inward part and add a gentle outward drift, so it
          // slides away smoothly instead of snapping/flinging.
          Body.setPosition(body, { x: mx + nx * CORE_R, y: my + ny * CORE_R })
          const v = body.velocity
          const vin = v.x * nx + v.y * ny // velocity along the outward normal
          const out = vin < 2 ? 2 : vin // keep faster escapes, else drift gently
          Body.setVelocity(body, {
            x: v.x - vin * nx + out * nx,
            y: v.y - vin * ny + out * ny,
          })
        } else {
          const f = (1 - d / REPEL_R) * REPEL_K * body.mass
          Body.applyForce(body, body.position, { x: nx * f, y: ny * f })
        }
      })
    }
    Events.on(engine, 'afterUpdate', repel)

    const runner = Runner.create()
    Runner.run(runner, engine)

    // RAF loop only mirrors body positions to the DOM (physics + repel already ran)
    let raf = 0
    const sync = () => {
      released.forEach((gi) => {
        const body = bodyByGi[gi]
        const s = spawnByGi[gi]
        const el = overlayEls.current[gi]
        if (body && s && el) {
          el.style.transform = `translate(${body.position.x - s.w / 2}px, ${
            body.position.y - s.h / 2
          }px) rotate(${body.angle}rad)`
        }
      })
      raf = requestAnimationFrame(sync)
    }
    sync()

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      Events.off(engine, 'collisionStart', onHit)
      Events.off(engine, 'afterUpdate', repel)
      Runner.stop(runner)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    }
  }, [physics])

  const wStep = 0.4 / WORDS.length
  let gi = -1

  return (
    <section ref={ref} className="relative z-10 h-[260vh] text-[#eeece4]">
      <div
        ref={stageRef}
        className="sticky top-0 flex h-screen cursor-default select-none items-center justify-center overflow-hidden px-6 md:px-16"
      >
        <motion.h2
          animate={{ y: dropped ? '11vh' : '0vh' }}
          transition={{ duration: 0.32, ease: [0.6, 0, 1, 1] }}
          className="max-w-4xl text-left font-display text-[10vw] font-black uppercase leading-[0.92] tracking-tight md:text-[6.5vw]"
        >
          {WORDS.flatMap(({ w, dim }, wi) => {
            const rStart = 0.03 + wi * wStep
            const span = (
              <span key={`w${wi}`} className="inline-block">
                {[...w].map((ch, k) => {
                  gi++
                  const g = gi
                  return (
                    <Char
                      key={k}
                      ch={ch}
                      dim={dim}
                      progress={scrollYProgress}
                      rStart={rStart}
                      rEnd={rStart + wStep * 2}
                      hidden={active.has(g)}
                      elRef={(el) => {
                        if (el) el.dataset.dim = dim ? '1' : '0'
                        textEls.current[g] = el
                      }}
                    />
                  )
                })}
              </span>
            )
            return [span, ' ']
          })}
        </motion.h2>

        {/* physics letters — every letter, spawned where it sat, driven by Matter.js */}
        {physics && (
          <div className="pointer-events-none absolute inset-0 z-10 font-display text-[10vw] font-black uppercase leading-none md:text-[6.5vw]">
            {spawnRef.current
              .filter((s) => active.has(s.gi))
              .map((s) => (
              <span
                key={s.gi}
                ref={(el) => {
                  overlayEls.current[s.gi] = el
                }}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: s.w,
                  height: s.h,
                  color: s.dim ? '#6b6b6b' : '#eeece4',
                  transform: `translate(${s.x}px, ${s.y}px)`,
                }}
                className="grid place-items-center"
              >
                {s.ch}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
