import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Sparkles } from '@react-three/drei'
import useHover from './useHover.js'
import quality from '../quality.js'

function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
const radiusAt = (y) => 2.4 * (1 - (y - 0.9) / 4.9) + 0.25

// One twig covered in needles, pointing along +Z
function makeSprig() {
  const up = new THREE.Vector3(0, 1, 0)
  const parts = []
  for (let i = 0; i < quality.needles; i++) {
    const angle = i * 2.4
    const dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.8).normalize()
    const needle = new THREE.ConeGeometry(0.018, 0.24, 3, 1, true)
    needle.translate(0, 0.12, 0)
    needle.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir))
    needle.translate(0, 0, i / quality.needles)
    parts.push(needle)
  }
  return mergeGeometries(parts)
}

function Foliage() {
  const ref = useRef()
  const geometry = useMemo(makeSprig, [])
  const sprigs = useMemo(() => {
    const rand = seeded(7)
    const list = []
    const layout = [[0, 0.6, 0], [0.4, 0.6, 0], [0.4, 0.5, 0.6], [0.4, 0.5, -0.6]]
    for (let i = 0; i < 20; i++) {
      const y = 0.9 + (i / 19) * 4.9
      const radius = radiusAt(y)
      const count = Math.round(radius * 8) + 5
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + i * 0.7 + rand() * 0.3
        layout.forEach(([start, len, spread]) => {
          const base = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(start * radius)
          base.y = y + (rand() - 0.5) * 0.15
          const length = len * radius * (0.85 + rand() * 0.3)
          const tip = new THREE.Vector3(Math.cos(a + spread), -0.25, Math.sin(a + spread))
            .multiplyScalar(length)
            .add(base)
          list.push({ base, tip, length, shade: rand() })
        })
      }
    }
    return list
  }, [])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    sprigs.forEach((s, i) => {
      dummy.position.copy(s.base)
      dummy.lookAt(s.tip)
      const width = THREE.MathUtils.clamp(s.length, 0.45, 0.85)
      dummy.scale.set(width, width, s.length)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
      ref.current.setColorAt(i, color.setHSL(0.38, 0.55, 0.09 + s.shade * 0.12))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [sprigs])

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, sprigs.length]} castShadow receiveShadow>
      <meshStandardMaterial roughness={0.75} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

// boost: ref, 1 = normal brightness
function FairyLights({ boost, count = 260 }) {
  const ref = useRef()
  const color = useMemo(() => new THREE.Color(), [])
  const level = useRef(0)

  const paint = (time) => {
    for (let i = 0; i < count; i++) {
      const glow = (2.5 + Math.sin(time * 2 * level.current + i * 1.7) * 1.2) * level.current * THREE.MathUtils.clamp((level.current * 1.4 - i / count) * 5, 0, 1)
      ref.current.setColorAt(i, color.set('#ffc45c').multiplyScalar(glow))
    }
    ref.current.instanceColor.needsUpdate = true
  }

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const u = i / count
      const y = 0.95 + u * 4.75
      const a = u * Math.PI * 2 * 9
      const r = radiusAt(y) * 0.98
      dummy.position.set(Math.cos(a) * r, y - 0.1, Math.sin(a) * r)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
    paint(0)
  }, [count])

  useFrame(({ clock }, delta) => {
    level.current = THREE.MathUtils.damp(level.current, boost.current, 1.1, delta)
    paint(clock.elapsedTime)
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.035, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

const touchOnly = window.matchMedia('(hover: none)').matches

function Ornaments({ lit, count = 55 }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count
    const y = 1 + u * 4.3
    const r = radiusAt(y) + 0.05
    const color = ['#c8102e', '#e8b64c', '#1f4fbf', '#d9dde8'][i % 4]
    return {
      position: new THREE.Vector3(Math.cos(i * 2.39996) * r, y - 0.2, Math.sin(i * 2.39996) * r),
      scale: 0.14 - u * 0.05,
      material: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, metalness: 0.9, roughness: 0.18 }),
    }
  }), [])
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 20, 20), [])
  const gl = useThree((s) => s.gl)
  const moved = useRef(-1e9)
  const dust = useRef()
  useEffect(() => {
    const mark = () => (moved.current = performance.now())
    const events = ['pointermove', 'pointerdown']
    events.forEach((e) => gl.domElement.addEventListener(e, mark))
    return () => {
      events.forEach((e) => gl.domElement.removeEventListener(e, mark))
      items.forEach((o) => o.material.dispose())
      geometry.dispose()
    }
  }, [])
  useFrame(({ clock, raycaster }, delta) => {
    // a tap glows for a moment on phones; a mouse glows while it rests nearby
    const since = performance.now() - moved.current
    const active = lit && moved.current > 0 && (!touchOnly || since < 1800)
    let best = 0.9
    let found = null
    items.forEach((o, i) => {
      const gap = active ? raycaster.ray.distanceToPoint(o.position) : 9
      if (gap < best) { best = gap; found = o }
      const near = THREE.MathUtils.clamp(1 - gap / 0.9, 0, 1)
      const idle = lit ? 0.3 + Math.sin(clock.elapsedTime * 1.5 + i) * 0.12 : 0
      o.material.emissiveIntensity = THREE.MathUtils.damp(o.material.emissiveIntensity, idle + near * (1.8 + Math.sin(clock.elapsedTime * 7) * 0.4), 6, delta)
    })
    dust.current.visible = Boolean(found)
    if (found) dust.current.position.copy(found.position)
  })
  return (
    <>
      {items.map((o, i) => <mesh key={i} position={o.position} scale={o.scale} geometry={geometry} material={o.material} castShadow />)}
      <group ref={dust} visible={false}>
        <Sparkles count={20} scale={1.1} size={5} speed={1.2} color="#ffe2a0" />
      </group>
    </>
  )
}

function TopStar({ excited, lit }) {
  const ref = useRef()
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.42 : 0.18
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      shape[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelThickness: 0.04, bevelSize: 0.03 })
    g.center()
    return g
  }, [])

  useFrame((_, delta) => (ref.current.rotation.y += delta * (excited ? 3 : 0.6)))

  return (
    <group position={[0, 6.35, 0]}>
      <mesh ref={ref} geometry={geometry}>
        <meshStandardMaterial color="#ffd36b" emissive="#ffb020" emissiveIntensity={lit ? 2.5 : 0} />
      </mesh>
      <pointLight intensity={!lit ? 0 : excited ? 18 : 8} color="#ffcc66" />
    </group>
  )
}

export default function ChristmasTree({ lit }) {
  const [hovered, bind] = useHover()
  const boost = useRef(1)
  const burst = useRef(false)
  boost.current = !lit ? 0 : burst.current ? 2.2 : hovered ? 1.5 : 1

  const click = (e) => {
    e.stopPropagation()
    if (e.delta > 12 || burst.current) return
    burst.current = true
    boost.current = 2.2
    setTimeout(() => { burst.current = false; boost.current = 1 }, 1500)
  }

  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.38, 1.2, 16]} />
        <meshStandardMaterial color="#4a2c1a" roughness={1} />
      </mesh>
      {/* dark core hides gaps between branches */}
      <mesh position={[0, 3.3, 0]}>
        <coneGeometry args={[1.3, 5, 32]} />
        <meshStandardMaterial color="#062315" roughness={1} />
      </mesh>
      <Foliage />
      <FairyLights boost={boost} />
      <Ornaments lit={lit} />
      <TopStar excited={hovered} lit={lit} />
      {/* invisible hover and click area */}
      <mesh position={[0, 3.6, 0]} visible={false} {...bind} onClick={click}>
        <coneGeometry args={[2.6, 5.8, 16]} />
      </mesh>
    </group>
  )
}
