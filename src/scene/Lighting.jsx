import quality from '../quality.js'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { Environment, Lightformer } from '@react-three/drei'

export default function Lighting({ lit }) {
  const sky = useRef()
  const moon = useRef()
  useFrame(({ scene }, delta) => {
    const to = (from, goal) => MathUtils.damp(from, goal, 0.8, delta)
    sky.current.intensity = to(sky.current.intensity, lit ? 0.6 : 0.12)
    moon.current.intensity = to(moon.current.intensity, lit ? 1.8 : 0.25)
    scene.environmentIntensity = to(scene.environmentIntensity, lit ? 1 : 0.12)
  })
  return (
    <>
      {/* haze pushes distant planets back */}
      <fogExp2 attach="fog" args={['#0b0a2a', 0.012]} />
      <hemisphereLight ref={sky} args={['#8fa8ff', '#1a1030', 0.6]} />
      <directionalLight
        ref={moon}
        position={[5, 9, 6]}
        intensity={1.8}
        color="#cbd8ff"
        castShadow
        shadow-mapSize={[quality.shadow, quality.shadow]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={9}
        shadow-camera-bottom={-4}
      />
      <pointLight position={[-5, 4, -4]} intensity={40} color="#8b4dff" />
      <pointLight position={[0, 2, 2.8]} intensity={10} color="#ffb45a" />
      {/* soft panels give metal surfaces something to reflect */}
      <Environment resolution={quality.env}>
        <Lightformer position={[0, 5, 8]} scale={[8, 3, 1]} intensity={1.5} color="#ffe2b0" />
        <Lightformer position={[-7, 2, -3]} scale={[4, 6, 1]} intensity={1.2} color="#7b5cff" />
        <Lightformer position={[7, 3, 0]} scale={[3, 5, 1]} intensity={1} color="#5aa0ff" />
      </Environment>
    </>
  )
}
