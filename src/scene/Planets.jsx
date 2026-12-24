import quality from '../quality.js'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useHover from './useHover.js'

// Smooth 3D value noise, sampled on the sphere so textures have no seam
const hash = (x, y, z) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return n - Math.floor(n)
}
const mix = THREE.MathUtils.lerp
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const s = (t) => t * t * (3 - 2 * t)
  const u = s(x - i), v = s(y - j), w = s(z - k)
  const row = (b, c) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u)
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
}
const fbm = (x, y, z) =>
  noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.17

function makeTexture(colors, bands, seed) {
  const W = 384, H = 192
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(W, H)
  const stops = colors.map((c) => new THREE.Color(c).convertLinearToSRGB())
  const out = new THREE.Color()

  for (let py = 0; py < H; py++) {
    const lat = (py / H) * Math.PI
    for (let px = 0; px < W; px++) {
      const lon = (px / W) * Math.PI * 2
      const x = Math.sin(lat) * Math.cos(lon), y = Math.cos(lat), z = Math.sin(lat) * Math.sin(lon)
      let n = fbm(x * 3 + seed, y * 3, z * 3)
      if (bands) n = 0.5 + 0.5 * Math.sin(y * bands + n * 5)
      else n = THREE.MathUtils.clamp((n - 0.5) * 2.2 + 0.5, 0, 1)
      const t = n * (stops.length - 1)
      const i = Math.min(Math.floor(t), stops.length - 2)
      out.copy(stops[i]).lerp(stops[i + 1], t - i)
      const o = (py * W + px) * 4
      image.data.set([out.r * 255, out.g * 255, out.b * 255, 255], o)
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const PLANETS = [
  { pos: [-7.2, 5.6, -3], r: 1.15, colors: ['#5a2f1e', '#c9854f', '#f0d2a0'], bands: 11, glow: '#ffb070', move: 'ring', ring: true },
  { pos: [7, 4.2, -3.5], r: 0.95, colors: ['#0b2a6b', '#1f6fc4', '#cfeaff'], bands: 0, glow: '#59b7ff', move: 'spin' },
  { pos: [-6.4, 0.6, 1], r: 0.6, colors: ['#4a1410', '#a8432a', '#e0895a'], bands: 0, glow: '#ff6a45', move: 'bounce' },
  { pos: [5.6, 7.4, -2], r: 0.6, colors: ['#2c1456', '#7a48c2', '#e3c8ff'], bands: 7, glow: '#b98cff', move: 'wobble' },
  { pos: [7.2, 0.2, 0], r: 0.45, colors: ['#3b3b46', '#8b8b98', '#d8d8e2'], bands: 0, glow: '#dfe6ff', move: 'pulse' },
  { pos: [-3.8, 8.3, -5], r: 0.5, colors: ['#0c5a63', '#4cc6c0', '#e0fffb'], bands: 5, glow: '#6ffff0', move: 'spin' },
]

function Planet({ pos, r, colors, bands, glow, move, ring, seed }) {
  const group = useRef()
  const surface = useRef()
  const halo = useRef()
  const rings = useRef()
  const [hovered, bind] = useHover()
  const map = useMemo(() => makeTexture(colors, bands, seed * 13.7), [])
  const amount = useRef(0)

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime + seed * 3
    amount.current = THREE.MathUtils.damp(amount.current, hovered ? 1 : 0, 6, delta)
    const h = amount.current
    const g = group.current

    // float, plus a gentle lean toward the cursor
    g.position.set(
      pos[0] + pointer.x * 0.25,
      pos[1] + Math.sin(t * 0.6) * 0.18 + pointer.y * 0.18,
      pos[2]
    )
    surface.current.rotation.y += delta * (0.12 + h * (move === 'spin' ? 2.2 : 0.5))

    let scale = 1 + h * 0.18
    if (move === 'bounce') g.position.y += Math.abs(Math.sin(t * 4)) * 0.35 * h
    if (move === 'pulse') scale += Math.sin(t * 6) * 0.07 * h
    g.rotation.z = move === 'wobble' ? Math.sin(t * 7) * 0.25 * h : 0
    g.scale.setScalar(scale)
    if (rings.current) rings.current.rotation.x = -1.25 + Math.sin(t * 2) * 0.3 * h
    halo.current.opacity = 0.08 + h * 0.32
  })

  return (
    <group ref={group}>
      <mesh ref={surface} {...bind}>
        <sphereGeometry args={[r, quality.segments, quality.segments]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      <mesh scale={1.12} raycast={() => null}>
        <sphereGeometry args={[r, 48, 48]} />
        <meshBasicMaterial ref={halo} color={glow} transparent opacity={0.08} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {ring && (
        <group ref={rings} rotation={[-1.25, 0.2, 0]}>
          {[[1.35, 1.6, 0.55], [1.66, 1.95, 0.35]].map(([a, b, o]) => (
            <mesh key={a} raycast={() => null}>
              <ringGeometry args={[r * a, r * b, 96]} />
              <meshStandardMaterial color="#e8cfa4" transparent opacity={o} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}

export default function Planets({ flying }) {
  const ref = useRef()
  const camera = useRef(0)

  // During a flight, swing the planets behind the tree so they don't hide Santa
  useFrame((state, delta) => {
    if (flying) camera.current = Math.atan2(state.camera.position.x, state.camera.position.z)
    const goal = flying ? camera.current : 0
    const turn = goal - ref.current.rotation.y
    ref.current.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 2)
  })

  return (
    <group ref={ref}>
      {PLANETS.map((p, i) => <Planet key={i} seed={i + 1} {...p} />)}
    </group>
  )
}
