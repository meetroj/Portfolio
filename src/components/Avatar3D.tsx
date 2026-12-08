import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations, Environment } from '@react-three/drei'
import type { Group } from 'three'

const MODEL = '/3d/2nd.glb'

function AvatarModel() {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(MODEL)
  const { actions } = useAnimations(animations, group)

  // play the baked idle animation (first clip in the file)
  useEffect(() => {
    const first = Object.values(actions)[0]
    first?.reset().fadeIn(0.4).play()
    return () => {
      first?.fadeOut(0.2)
    }
  }, [actions])

  // subtle turn toward the cursor
  useFrame(({ pointer }) => {
    if (!group.current) return
    const target = pointer.x * 0.45
    group.current.rotation.y += (target - group.current.rotation.y) * 0.06
  })

  return (
    <group ref={group} position={[0, -0.68, 0]} scale={0.75}>
      <primitive object={scene} />
    </group>
  )
}

/** The animated 3D avatar in a transparent canvas. */
export default function Avatar3D({ className = '' }: { className?: string }) {
  const container = useRef<HTMLDivElement>(null)
  const [activated, setActivated] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
      if (entry.isIntersecting) setActivated(true)
    }, { rootMargin: '200px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={className} ref={container}>
      {activated && <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.05, 2.6], fov: 32 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[2, 3, 4]} intensity={1.4} />
        <Suspense fallback={null}>
          <AvatarModel />
          <Environment preset="city" />
        </Suspense>
      </Canvas>}
    </div>
  )
}

