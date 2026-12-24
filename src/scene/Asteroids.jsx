import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useHover from './useHover.js'

function Asteroid({ position, size, speed, geometry }) {
  const ref = useRef()
  const [hovered, bind] = useHover()

  useFrame(({ clock }, delta) => {
    const m = ref.current
    m.rotation.x += delta * speed * (hovered ? 8 : 1)
    m.rotation.y += delta * speed * 0.7
    m.position.y = position[1] + Math.sin(clock.elapsedTime * speed * 2 + position[0]) * 0.25
    m.scale.setScalar(THREE.MathUtils.damp(m.scale.x, size * (hovered ? 1.5 : 1), 8, delta))
  })

  return (
    <mesh ref={ref} position={position} scale={size} geometry={geometry} {...bind}>
      <meshStandardMaterial color="#77728c" roughness={1} flatShading emissive="#9a7bff" emissiveIntensity={hovered ? 0.6 : 0} />
    </mesh>
  )
}

export default function Asteroids() {
  const geometry = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 1)
    const p = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      // same corner gets the same bump, so the rock has no cracks
      const n = Math.sin(v.x * 9.1 + v.y * 5.3 + v.z * 7.7)
      v.multiplyScalar(1 + n * 0.28)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  }, [])

  const rocks = useMemo(
    () => Array.from({ length: 36 }, (_, i) => {
      const a = i * 2.39996
      const radius = 9 + (i % 5)
      return {
        position: [Math.cos(a) * radius, ((i * 7) % 11) - 1.5, Math.sin(a) * radius - 2],
        size: 0.08 + ((i * 13) % 7) * 0.035,
        speed: 0.15 + (i % 4) * 0.08,
      }
    }),
    []
  )

  return rocks.map((rock, i) => <Asteroid key={i} geometry={geometry} {...rock} />)
}
