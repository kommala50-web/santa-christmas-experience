import quality from '../quality.js'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import softDot from './softDot.js'
import useHover from './useHover.js'

function Star({ onTouch }) {
  const ref = useRef()
  const [hovered, bind] = useHover()
  useFrame(({ clock }, delta) => {
    ref.current.rotation.y += delta
    ref.current.position.y = 3.6 + Math.sin(clock.elapsedTime * 2) * 0.15
    ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, hovered ? 1.4 : 1, 4, delta))
  })
  return (
    <group ref={ref} position={[0, 3.6, 6.5]} scale={0.01}>
      <mesh>
        <octahedronGeometry args={[0.4]} />
        <meshStandardMaterial color="#ffd36b" emissive="#ffb020" emissiveIntensity={3} />
      </mesh>
      <Sparkles count={40} scale={1.8} size={5} color="#ffd98a" />
      <mesh visible={false} {...bind} onClick={onTouch}>
        <sphereGeometry args={[0.9]} />
      </mesh>
    </group>
  )
}

function Gift({ open, onTouch }) {
  const lid = useRef()
  const [, bind] = useHover()
  useFrame((_, delta) => {
    lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, open ? -2 : 0, 3, delta)
  })
  return (
    <group position={[-1, 0, 4]} {...bind} onClick={onTouch}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.7, 0.6, 0.7]} />
        <meshStandardMaterial color="#5b2a9e" emissive="#ffb020" emissiveIntensity={0.15} />
      </mesh>
      {/* lid hinges on its back edge */}
      <group ref={lid} position={[0, 0.6, -0.38]}>
        <mesh position={[0, 0.07, 0.38]}>
          <boxGeometry args={[0.8, 0.14, 0.8]} />
          <meshStandardMaterial color="#e8b64c" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <Sparkles count={open ? 90 : 20} scale={open ? [2, 4, 2] : 1.2} position={[0, open ? 2 : 0.6, 0]} size={open ? 7 : 3} speed={open ? 2 : 0.4} color="#ffd98a" />
      {/* larger tap area for fingers */}
      <mesh position={[0, 0.5, 0]} visible={false}>
        <sphereGeometry args={[0.9]} />
      </mesh>
      <pointLight position={[0, 1, 0]} intensity={open ? 12 : 3} color="#ffc45c" />
    </group>
  )
}

function Snow({ count, total, size, speed, spread = 18 }) {
  const ref = useRef()
  const shown = useRef(0)
  const positions = useMemo(
    () => Float32Array.from({ length: total * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * 12 : (Math.random() - 0.5) * spread)),
    [total]
  )
  useFrame(({ clock }, delta) => {
    shown.current = THREE.MathUtils.damp(shown.current, count, 0.7, delta)
    const g = ref.current.geometry
    g.setDrawRange(0, Math.round(shown.current))
    if (shown.current < 1) return
    const p = g.attributes.position
    const d = Math.min(delta, 0.05)
    for (let i = 0; i < p.count; i++) {
      p.setX(i, p.getX(i) + Math.sin(clock.elapsedTime * 0.7 + i) * d * 0.25 + Math.sin(clock.elapsedTime * 0.2) * d * 0.15) // drift and gusts
      p.setY(i, (p.getY(i) - d * speed * (0.7 + (i % 5) * 0.15) + 12) % 12)
    }
    p.needsUpdate = true
  })
  return (
    <points ref={ref} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={softDot} color="#ffffff" size={size} transparent opacity={0.8} depthWrite={false} />
    </points>
  )
}

export default function StoryProps({ stage, directorApi }) {
  const snow = { start: 0, intro: 0, tree: 200, star: 200 }[stage] ?? 700
  const gift = ['gift', 'opened', 'celebrate', 'leaving', 'explore'].includes(stage)
  const light = quality.particles // fewer flakes on phones
  const touch = (id) => (e) => { e.stopPropagation(); directorApi.current.touch(id) }
  return (
    <>
      <Snow count={Math.round(snow * light)} total={Math.round(700 * light)} size={0.08} speed={0.6} />
      <Snow count={Math.round((snow / 5) * light)} total={Math.round(140 * light)} size={0.18} speed={1} />
      {/* extra flakes close round the tree for the finale */}
      <Snow count={['celebrate', 'explore'].includes(stage) ? Math.round(300 * light) : 0} total={Math.round(300 * light)} size={0.1} speed={0.45} spread={8} />
      {stage === 'star' && <Star onTouch={touch('star')} />}
      {gift && <Gift open={!['gift', 'leaving'].includes(stage)} onTouch={touch('gift')} />}
    </>
  )
}
