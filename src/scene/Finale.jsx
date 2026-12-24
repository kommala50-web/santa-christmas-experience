import { useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import useHover from './useHover.js'
import softDot from './softDot.js'
import quality from '../quality.js'
import { sfx } from '../audio.js'

const MESSAGES = [
  'The greatest gift is the happiness we share.',
  'May your dreams shine brighter than the stars.',
  'A little kindness can light up the whole universe.',
  'May your life be filled with love, laughter and beautiful memories.',
  'Christmas magic lives in the moments we share.',
  'Never stop believing in the magic of little things.',
  'May your home be warm and your heart be light.',
]
const WISHES = ['Joy to you!', 'Make a wish ✨', 'You are loved.', 'Peace and cheer!']
const COLORS = ['#e0344c', '#2f7de0', '#35b56a', '#b05ce0', '#f2a93b', '#27bfc4', '#f06fa8']
// [x, z, size]: round the tree, clear of Santa and the story gift
const GIFTS = [[-2.3, 3.3, 0.55], [-3.7, 1.4, 0.7], [-3.6, -1.4, 0.5], [-2, -3.3, 0.65], [0.7, -3.8, 0.55], [2.9, -2.6, 0.7], [3.9, -0.3, 0.5]]
const damp = THREE.MathUtils.damp

function Gift({ i, onOpen }) {
  const [x, z, s] = GIFTS[i]
  const box = useRef()
  const lid = useRef()
  const outline = useRef()
  const age = useRef(-1)
  const [open, setOpen] = useState(false)
  const [hovered, bind] = useHover()
  const ribbon = COLORS[(i + 4) % 7]

  useFrame((_, delta) => {
    box.current.scale.setScalar(damp(box.current.scale.x, hovered && !open ? 1.12 : 1, 6, delta))
    outline.current.opacity = damp(outline.current.opacity, hovered ? 0.7 : 0, 8, delta)
    if (age.current < 0) return
    const t = (age.current += delta)
    box.current.rotation.z = t < 0.5 ? Math.sin(t * 40) * 0.12 : 0
    const k = THREE.MathUtils.smoothstep(t, 0.4, 1.4)
    const l = lid.current
    // three ways to open: tip back, spin up and off, or slide aside
    if (i % 3 === 0) { l.rotation.x = -2 * k; l.position.z = -k * s * 0.6 }
    else if (i % 3 === 1) { l.position.y = s + k * s * 1.3; l.rotation.y = k * 6; l.position.x = k * s }
    else { l.position.x = k * s * 1.05; l.position.y = s - k * s * 0.8; l.rotation.z = -k * 1.2 }
  })

  const click = (e) => {
    e.stopPropagation()
    if (open || e.delta > 12) return
    setOpen(true)
    age.current = 0
    sfx('open')
    sfx('balloons', 0.6)
    onOpen(i)
  }

  return (
    <group position={[x, 0, z]} rotation={[0, i * 0.8, 0]}>
      <group ref={box}>
        <mesh position={[0, s / 2, 0]} castShadow>
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial color={COLORS[i]} roughness={0.4} />
        </mesh>
        <mesh position={[0, s / 2, 0]}>
          <boxGeometry args={[s * 1.02, s, s * (0.12 + (i % 3) * 0.07)]} />
          <meshStandardMaterial color={ribbon} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, s / 2, 0]} scale={1.14}>
          <boxGeometry args={[s, s, s]} />
          <meshBasicMaterial ref={outline} color="#ffd36b" side={THREE.BackSide} transparent opacity={0} />
        </mesh>
        <group ref={lid} position={[0, s, 0]}>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[s * 1.1, 0.12, s * 1.1]} />
            <meshStandardMaterial color={COLORS[i]} roughness={0.3} />
          </mesh>
          {[-1, 1].map((d) => (
            <mesh key={d} position={[d * s * 0.16, 0.17, 0]} rotation={[0, d * 0.5, 0]}>
              <torusGeometry args={[s * 0.14, 0.03, 8, 20]} />
              <meshStandardMaterial color={ribbon} />
            </mesh>
          ))}
        </group>
      </group>
      {open && <Sparkles count={25} scale={[1, 2, 1]} position={[0, s + 0.8, 0]} size={5} speed={1.5} color="#ffd36b" />}
      <mesh position={[0, s / 2, 0]} visible={false} {...bind} onClick={click}>
        <sphereGeometry args={[s * 0.95]} />
      </mesh>
    </group>
  )
}

function Balloon({ from, rest, color, size, wish, onPop }) {
  const ref = useRef()
  const age = useRef(0)
  const [, bind] = useHover()
  const [popped, setPopped] = useState(false)
  useFrame((_, delta) => {
    const t = (age.current += delta)
    if (popped) return
    const k = THREE.MathUtils.smoothstep(t, 0, 5)
    ref.current.position.set(
      THREE.MathUtils.lerp(from[0], rest[0], k) + Math.sin(t + size * 40) * 0.12,
      THREE.MathUtils.lerp(from[1], rest[1], k) + Math.sin(k * Math.PI) * 1.8 + Math.sin(t * 1.3) * 0.08,
      THREE.MathUtils.lerp(from[2], rest[2], k)
    )
    ref.current.scale.setScalar(Math.min(1, t * 1.5))
  })
  const pop = (e) => {
    e.stopPropagation()
    if (popped || e.delta > 12) return
    setPopped(true)
    sfx('pop')
    const at = ref.current.position.toArray()
    setTimeout(() => onPop(at, wish), 450)
  }
  return (
    <group ref={ref} position={from} scale={0.01}>
      {popped ? (
        <Sparkles count={30} scale={1} size={8} speed={4} color={color} />
      ) : (
        <group {...bind} onClick={pop}>
          <mesh scale={[1, 1.25, 1]}>
            <sphereGeometry args={[size, 20, 20]} />
            <meshStandardMaterial color={color} roughness={0.2} emissive={color} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, -size * 1.25 - 0.3, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.006, 0.006, 0.6, 4]} />
            <meshBasicMaterial color="#e8e8f0" />
          </mesh>
        </group>
      )}
    </group>
  )
}

// One particle pool serves rockets, trails and bursts
function Fireworks() {
  const size = Math.round(1800 * quality.particles)
  const data = useMemo(() => ({
    pos: new Float32Array(size * 3).fill(-99), col: new Float32Array(size * 3),
    sparks: Array.from({ length: size }, () => ({ life: 0 })), rockets: [], next: 0, time: 0, wave: 0,
  }), [])
  const ref = useRef()
  const camera = useThree((s) => s.camera)
  const screen = useThree((s) => s.size)

  const spark = (p, v, color, life) => {
    data.sparks[data.next] = { p: p.clone(), v, color, life, max: life }
    data.next = (data.next + 1) % size
  }
  const launch = (side, height) => {
    // always behind the tree as seen by the visitor, so it never covers it or Santa
    const spread = Math.min(8, (screen.width / screen.height) * 9)
    const to = new THREE.Vector3(side * spread, height, -10).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(camera.position.x, camera.position.z))
    data.rockets.push({ p: to.clone().setY(0), to, color: new THREE.Color(COLORS[Math.floor(Math.random() * 7)]) })
    sfx('launch')
  }
  const burst = ({ p, color }) => {
    const gold = new THREE.Color('#ffd36b')
    const n = Math.round(130 * quality.particles)
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(i % 4 ? 3.5 : 2)
      spark(p, v, i % 4 ? color : gold, 1.4 + Math.random())
    }
    sfx('boom')
  }

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05)
    const before = data.time
    data.time += d
    // three waves, then the grand finale
    const waves = [[1, [-0.6, 0.6]], [3.5, [-0.9, 0, 0.9]], [6, [-0.5, 0.5]], [9.5, [-1, -0.5, 0, 0.5, 1]]]
    for (const [at, sides] of waves) if (before < at && data.time >= at) sides.forEach((s, i) => launch(s, 8 + ((i * 2) % 5)))
    data.rockets = data.rockets.filter((r) => {
      r.p.y += d * 9
      spark(r.p, new THREE.Vector3((Math.random() - 0.5) * 0.4, -1, 0), r.color, 0.4)
      if (r.p.y < r.to.y) return true
      burst(r)
      return false
    })
    data.sparks.forEach((s, i) => {
      if (s.life <= 0) return
      s.life -= d
      s.v.multiplyScalar(1 - d * 1.1).y -= d * 1.2
      s.p.addScaledVector(s.v, d)
      const glow = Math.max(0, s.life / s.max)
      data.pos.set([s.p.x, s.p.y, s.p.z], i * 3)
      data.col.set([s.color.r * glow, s.color.g * glow, s.color.b * glow], i * 3)
    })
    const a = ref.current.geometry.attributes
    a.position.needsUpdate = a.color.needsUpdate = true
  })

  return (
    <points ref={ref} frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial map={softDot} size={0.32} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </points>
  )
}

export default function Finale() {
  const [balloons, setBalloons] = useState([])
  const [note, setNote] = useState(null)
  const timer = useRef()

  const say = (text, at) => {
    clearTimeout(timer.current)
    setNote({ text, at })
    timer.current = setTimeout(() => setNote(null), 7000)
  }
  const release = (i) => {
    const [x, z, s] = GIFTS[i]
    say(MESSAGES[i], [x, s + 1.5, z])
    const count = quality.particles < 0.5 ? 3 : 4
    setBalloons((list) => [...list, ...Array.from({ length: count }, (_, j) => {
      const a = (j / count) * Math.PI * 2 + i
      return {
        id: `${i}-${j}`, from: [x, s, z], rest: [x + Math.cos(a) * 0.6, 0.9 + (j % 3) * 0.4, z + Math.sin(a) * 0.6],
        color: COLORS[(i + j + 1) % 7], size: 0.2 + (j % 3) * 0.035, wish: j % 2 === 0 ? WISHES[(i + j) % 4] : null,
      }
    })])
  }
  const pop = (id) => (at, wish) => {
    setBalloons((list) => list.filter((b) => b.id !== id))
    if (wish) say(wish, at)
  }

  return (
    <>
      <Fireworks />
      {GIFTS.map((_, i) => <Gift key={i} i={i} onOpen={release} />)}
      {balloons.map((b) => <Balloon key={b.id} {...b} onPop={pop(b.id)} />)}
      {note && (
        <Html position={note.at} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <p className="note">{note.text}</p>
        </Html>
      )}
    </>
  )
}
