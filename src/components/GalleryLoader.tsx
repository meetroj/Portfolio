import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useAnimations, ContactShadows, useProgress } from '@react-three/drei'
import { cubicBezier } from 'framer-motion'
import * as THREE from 'three'
import type { Group } from 'three'

/* ══════════════════════════════════════════════════════════════════════════
   TWEAKABLES — the camera must be eyeballed against the corridor photo. The
   avatar's travel axis has to land on the photo's vanishing point (~50% width,
   62% height). Nudge FOV / CAM_Y / TARGET_Y until the runner tracks the floor
   line straight to that point.
   ══════════════════════════════════════════════════════════════════════════ */
const FOV = 38
const FOV_MOBILE = 45
const CAM_POS: [number, number, number] = [0, 1.5, 6]
const TARGET: [number, number, number] = [0, 1.1, -40]

const Z_START = -38 // deep in the corridor — tiny at the vanishing point
const Z_END = 1.2 // past the camera plane — fills / overflows the frame
const AVATAR_HEIGHT = 1.7 // metres; real height, so perspective does the growth
const MODEL_YAW = Math.PI // flip 180° if the model runs away from camera; set 0 if not

const RUN_EASE = cubicBezier(0.45, 0, 0.9, 0.6) // slow+small, then rushes the lens
const BOB_AMP = 0.04
const BOB_FREQ = 9 // rough stride cadence
const ROLL = (1.5 * Math.PI) / 180 // ±1.5° Z roll

const FOG_COLOR = '#EDE7DE'
const FOG_NEAR = 20
const FOG_FAR = 45

const EXIT_AT = 0.85 // fraction of the run where the handoff fires
const HARD_CAP_MS = 8000 // never trap the site behind the loader
const SESSION_KEY = 'galleryLoaderShown'

/* ───────────────────────────── helpers ───────────────────────────── */

function webglOK() {
  try {
    const c = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl') || c.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

/** Aims the default camera at the vanishing-point target once on mount. */
function CameraAim() {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = size.width < 768 ? FOV_MOBILE : FOV
    cam.position.set(...CAM_POS)
    cam.lookAt(new THREE.Vector3(...TARGET))
    cam.updateProjectionMatrix()
  }, [camera, size.width])
  return null
}

/**
 * The running avatar. Normalized once to a real height with feet at y=0, then
 * ONLY translated along Z — no manual scale, so the growth is genuine perspective.
 * Reports run progress up via `onProgress` so the parent can fire the exit.
 */
function Runner({
  modelUrl,
  clipName,
  duration,
  started,
  reduced,
  onProgress,
  mobile,
}: {
  modelUrl: string
  clipName?: string
  duration: number
  started: boolean
  reduced: boolean
  onProgress: (t: number) => void
  mobile: boolean
}) {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(modelUrl, true)
  const { actions, names } = useAnimations(animations, group)
  const model = useMemo(() => scene.clone(true), [scene])

  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const s = AVATAR_HEIGHT / (size.y || 1)
    return {
      scale: s,
      offset: new THREE.Vector3(-center.x * s, -box.min.y * s, -center.z * s),
    }
  }, [model])

  useEffect(() => {
    const name = clipName && actions[clipName] ? clipName : (names.find((n) => /run|walk|sprint/i.test(n)) ?? names[0])
    const a = name ? actions[name] : undefined
    a?.reset().fadeIn(0.2).play()
    return () => {
      a?.fadeOut(0.15)
    }
  }, [actions, names, clipName])

  const startAt = useRef<number | null>(null)

  useFrame((state) => {
    const g = group.current
    if (!g) return
    const clock = state.clock.elapsedTime

    // hold at the far end until the run is triggered (assets fully loaded)
    if (!started || reduced) {
      g.position.set(0, 0, Z_START)
      return
    }
    if (startAt.current == null) startAt.current = clock

    const raw = Math.min(1, (clock - startAt.current) / duration)
    const t = RUN_EASE(raw)
    onProgress(raw)

    g.position.z = Z_START + (Z_END - Z_START) * t
    g.position.x = 0
    // run bob + roll so it isn't on rails
    g.position.y = Math.abs(Math.sin(clock * BOB_FREQ)) * BOB_AMP
    g.rotation.z = Math.sin(clock * BOB_FREQ) * ROLL
  })

  return (
    <group ref={group} position={[0, 0, Z_START]} rotation={[0, MODEL_YAW, 0]}>
      <group position={fit.offset.toArray()} scale={fit.scale}>
        <primitive object={model} />
      </group>
      {/* contact shadow rides under the feet and tightens as it nears */}
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.45}
        blur={2.5}
        scale={mobile ? 3 : 4}
        far={3}
        frames={Infinity}
      />
    </group>
  )
}

/** Falls back to just the photo + bar if the Canvas / GLB throws. */
class CanvasBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/* ───────────────────────────── main ───────────────────────────── */

export default function GalleryLoader({
  onComplete,
  modelUrl = '/hero-run.glb',
  clipName,
  duration = 4.5,
  backgroundImage = '/loading.png',
}: {
  onComplete: () => void
  modelUrl?: string
  clipName?: string
  duration?: number
  backgroundImage?: string
}) {
  const reduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  )
  const [supports3D, setSupports3D] = useState(true)
  const mobile = useMemo(() => typeof window !== 'undefined' && window.innerWidth < 768, [])
  const use3D = supports3D && !reduced

  const [pct, setPct] = useState(0)
  const [started, setStarted] = useState(false) // run begins only at 100% loaded
  const [exiting, setExiting] = useState(false)
  const done = useRef(false)

  // ── once-per-session guard ──
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) {
      done.current = true
      onComplete()
    }
    if (!webglOK()) setSupports3D(false)
  }, [onComplete])

  // ── lock the page while the loader is up ──
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // ── the exit handoff, fired once ──
  const finish = useMemo(
    () => () => {
      if (done.current) return
      done.current = true
      sessionStorage.setItem(SESSION_KEY, '1')
      setExiting(true)
      window.setTimeout(onComplete, 700) // matches the fade/scale below
    },
    [onComplete],
  )

  // ── hard cap: never block the site ──
  useEffect(() => {
    const id = window.setTimeout(finish, HARD_CAP_MS)
    return () => window.clearTimeout(id)
  }, [finish])

  // ── real asset progress (drei useProgress) drives the bar in 3D mode; the
  //    no-3D fallback ramps a timer so the bar still moves ──
  const progress = useDreiProgress()
  useEffect(() => {
    if (use3D) {
      setPct(Math.round(progress))
      if (progress >= 100 && !started) setStarted(true)
    }
  }, [use3D, progress, started])

  useEffect(() => {
    if (use3D) return
    // fallback: ramp to 100 over ~1.1s then fade out
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const v = Math.min(100, ((now - t0) / 1100) * 100)
      setPct(Math.round(v))
      if (v >= 100) {
        window.setTimeout(finish, 500)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [use3D, finish])

  const EXIT_EASE = 'cubic-bezier(0.65,0,0.35,1)'

  return (
    <div
      className="fixed inset-0 z-120 overflow-hidden"
      style={{
        transform: exiting ? 'scale(1.15)' : 'scale(1)',
        opacity: exiting ? 0 : 1,
        transition: `transform 700ms ${EXIT_EASE}, opacity 700ms ${EXIT_EASE}`,
      }}
    >
      {/* corridor backdrop — slow push-in on exit so it reads as the camera
          continuing forward, not a crossfade */}
      <img
        src={backgroundImage}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{
          transform: exiting ? 'scale(1.08)' : 'scale(1)',
          transition: `transform 700ms ${EXIT_EASE}`,
        }}
      />

      {/* transparent 3D layer, above the photo, not interactive */}
      {use3D && (
        <div className="pointer-events-none absolute inset-0">
          <CanvasBoundary onError={() => setSupports3D(false)}>
            <Canvas
              dpr={[1, 2]}
              gl={{ antialias: !mobile, alpha: true }}
              camera={{ fov: mobile ? FOV_MOBILE : FOV, position: CAM_POS }}
              shadows={!mobile}
              style={{ background: 'transparent' }}
            >
              <CameraAim />
              <fog attach="fog" args={[FOG_COLOR, mobile ? FOG_NEAR / 2 : FOG_NEAR, mobile ? FOG_FAR / 2 : FOG_FAR]} />
              <ambientLight intensity={0.7} color="#FFF6EC" />
              <directionalLight position={[0, 8, 2]} intensity={1.1} color="#FFFFFF" castShadow={!mobile} />
              {/* weak below-front fill to lift the face */}
              <directionalLight position={[0, 0.5, 6]} intensity={0.25} color="#FFFFFF" />
              <Suspense fallback={null}>
                <Runner
                  modelUrl={modelUrl}
                  clipName={clipName}
                  duration={duration}
                  started={started}
                  reduced={reduced}
                  mobile={mobile}
                  onProgress={(t) => {
                    if (t >= EXIT_AT) finish()
                  }}
                />
              </Suspense>
            </Canvas>
          </CanvasBoundary>
        </div>
      )}

      {/* ── loading UI ── */}
      <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-3">
        <div className="h-0.5 w-[220px] overflow-hidden" style={{ background: '#D8D2C8' }}>
          <div
            className="h-full origin-left"
            style={{
              width: `${pct}%`,
              background: '#1A1A1A',
              transition: 'width 120ms linear',
            }}
          />
        </div>
        <span
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 16,
            letterSpacing: '0.05em',
            color: '#2A2A2A',
          }}
        >
          {pct}
        </span>
      </div>

      {/* skip → jump straight to the exit */}
      <button
        onClick={finish}
        className="absolute bottom-6 right-8"
        style={{ fontSize: 13, color: '#6B6B6B' }}
      >
        Skip
      </button>
    </div>
  )
}

/** the whole-store selector form of drei's useProgress — just the % number */
function useDreiProgress() {
  return useProgress((s) => s.progress)
}

useGLTF.preload('/hero-run.glb', true)
