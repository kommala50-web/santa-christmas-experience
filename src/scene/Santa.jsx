import { useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { sfx } from '../audio.js'
import softDot from './softDot.js'
import useHover from './useHover.js'

const HOME = new THREE.Vector3(2.5, 0.03, 3)
const HEADING = new THREE.Vector3(-1, 0, 0.3).normalize()
const UP = new THREE.Vector3(0, 1, 0)

function Ball({ p, r, c, s = [1, 1, 1], glow = 0 }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[r, 24, 24]} />
      <meshStandardMaterial color={c} roughness={0.55} emissive={c} emissiveIntensity={glow} />
    </mesh>
  )
}

function Rod({ a, b, r = 0.03, c = '#d9a441', metal = 0.8 }) {
  const { position, quaternion, length } = useMemo(() => {
    const from = new THREE.Vector3(...a)
    const to = new THREE.Vector3(...b)
    const dir = to.clone().sub(from)
    return {
      position: from.clone().add(to).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()),
      length: dir.length(),
    }
  }, [])
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[r, r, length, 10]} />
      <meshStandardMaterial color={c} metalness={metal} roughness={0.35} />
    </mesh>
  )
}

function SantaFigure() {
  return (
    <group position={[0, 0.55, -0.15]}>
      <Ball p={[0, 0.15, 0]} r={0.33} c="#b3131f" s={[1, 1.15, 0.9]} />
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.9, 1]}>
        <torusGeometry args={[0.325, 0.04, 8, 32]} />
        <meshStandardMaterial color="#151515" />
      </mesh>
      <Ball p={[0, 0.06, 0.31]} r={0.055} c="#f2c14e" />
      <Ball p={[0, 0.66, 0.02]} r={0.19} c="#f0b496" />
      {/* beard */}
      {[[-0.13, 0.57, 0.12], [0.13, 0.57, 0.12], [-0.07, 0.49, 0.17], [0.07, 0.49, 0.17], [0, 0.43, 0.17]].map((p, i) => (
        <Ball key={i} p={p} r={0.095} c="#f7f7ff" />
      ))}
      <Ball p={[0, 0.65, 0.2]} r={0.045} c="#e58f7e" />
      <Ball p={[-0.065, 0.71, 0.18]} r={0.022} c="#10131f" />
      <Ball p={[0.065, 0.71, 0.18]} r={0.022} c="#10131f" />
      {/* hat */}
      <mesh position={[0, 0.97, -0.06]} rotation={[-0.35, 0, 0]} castShadow>
        <coneGeometry args={[0.18, 0.42, 24]} />
        <meshStandardMaterial color="#b3131f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.79, 0]} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
        <torusGeometry args={[0.175, 0.045, 10, 32]} />
        <meshStandardMaterial color="#f7f7ff" />
      </mesh>
      <Ball p={[0, 1.17, -0.14]} r={0.07} c="#f7f7ff" />
      {/* arms and mittens */}
      {[-1, 1].map((x) => (
        <group key={x}>
          <Rod a={[x * 0.27, 0.34, 0]} b={[x * 0.2, 0.16, 0.34]} r={0.085} c="#b3131f" metal={0} />
          <Ball p={[x * 0.19, 0.14, 0.38]} r={0.09} c="#1c1c22" />
        </group>
      ))}
    </group>
  )
}

function Sleigh() {
  return (
    <group position={[0, 0, -0.7]}>
      {/* floor, sides, back and front of the tub */}
      {[
        [[0, 0.3, 0], [0.9, 0.12, 1.3]],
        [[-0.45, 0.55, 0], [0.08, 0.45, 1.3]],
        [[0.45, 0.55, 0], [0.08, 0.45, 1.3]],
        [[0, 0.72, -0.65], [0.98, 0.8, 0.1]],
        [[0, 0.55, 0.65], [0.98, 0.45, 0.08]],
      ].map(([p, s], i) => (
        <mesh key={i} position={p} castShadow receiveShadow>
          <boxGeometry args={s} />
          <meshStandardMaterial color="#8e0f1c" metalness={0.5} roughness={0.25} />
        </mesh>
      ))}
      {[-0.46, 0.46].map((x) => (
        <group key={x}>
          <Rod a={[x, 0, -0.8]} b={[x, 0, 0.75]} r={0.04} />
          <Rod a={[x, 0, 0.75]} b={[x, 0.18, 1]} r={0.04} />
          <Rod a={[x, 0.18, 1]} b={[x, 0.38, 0.92]} r={0.04} />
          <Rod a={[x, 0, -0.45]} b={[x, 0.3, -0.45]} />
          <Rod a={[x, 0, 0.4]} b={[x, 0.3, 0.4]} />
          <Rod a={[x, 0.79, -0.65]} b={[x, 0.79, 0.65]} />
        </group>
      ))}
      <Ball p={[0, 0.85, -0.42]} r={0.3} c="#6b4a26" s={[1.1, 1.15, 0.8]} />
      <group position={[0, 0, 0.15]}><SantaFigure /></group>
    </group>
  )
}

function Reindeer({ position, lead, gallop }) {
  const legs = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 11
    legs.current.forEach((leg, i) => {
      if (leg) leg.rotation.x = Math.sin(t + (i < 2 ? 0 : Math.PI)) * 0.7 * gallop.current
    })
  })
  const fur = '#8a5a34'
  return (
    <group position={position}>
      <Ball p={[0, 0.6, 0]} r={0.2} c={fur} s={[0.95, 0.95, 1.7]} />
      <Rod a={[0, 0.65, 0.22]} b={[0, 0.98, 0.4]} r={0.085} c={fur} metal={0} />
      <Ball p={[0, 1.03, 0.45]} r={0.13} c={fur} s={[0.9, 0.9, 1.25]} />
      <Ball p={[0, 1, 0.62]} r={lead ? 0.055 : 0.04} c={lead ? '#ff2a2a' : '#20140e'} glow={lead ? 3 : 0} />
      <Ball p={[-0.075, 1.08, 0.54]} r={0.022} c="#0d0a08" />
      <Ball p={[0.075, 1.08, 0.54]} r={0.022} c="#0d0a08" />
      <Ball p={[0, 0.65, -0.34]} r={0.07} c="#efe3d0" />
      {[-1, 1].map((x) => (
        <group key={x}>
          <Rod a={[x * 0.06, 1.12, 0.42]} b={[x * 0.2, 1.42, 0.34]} r={0.022} c="#e3cda4" metal={0} />
          <Rod a={[x * 0.13, 1.27, 0.38]} b={[x * 0.12, 1.42, 0.5]} r={0.018} c="#e3cda4" metal={0} />
          <Rod a={[x * 0.18, 1.38, 0.35]} b={[x * 0.32, 1.47, 0.36]} r={0.018} c="#e3cda4" metal={0} />
        </group>
      ))}
      {[[-0.11, 0.22], [0.11, 0.22], [-0.11, -0.22], [0.11, -0.22]].map(([x, z], i) => (
        <group key={i} ref={(el) => (legs.current[i] = el)} position={[x, 0.52, z]}>
          <Rod a={[0, 0, 0]} b={[0, -0.52, 0]} r={0.035} c="#5c3a22" metal={0} />
        </group>
      ))}
      <mesh position={[0, 0.66, 0.2]} rotation={[0.5, 0, 0]}>
        <torusGeometry args={[0.17, 0.025, 8, 24]} />
        <meshStandardMaterial color="#b3131f" />
      </mesh>
    </group>
  )
}

// Orbit the tree, sweep the screen, then come back to land
function makePath(azimuth, halfWidth) {
  const W = THREE.MathUtils.clamp(halfWidth - 1.8, 3, 10)
  const view = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(UP, azimuth)
  const start = Math.atan2(HOME.x, HOME.z) - azimuth

  const points = [HOME.clone(), HOME.clone().addScaledVector(HEADING, 1.2).setY(1.1)]
  for (let i = 1; i <= 8; i++) {
    const a = start - (i / 8) * Math.PI * 2
    // low in front of the tree, high behind it, so it stays in view
    points.push(view(Math.sin(a) * 4, 4 - 1.8 * Math.cos(a), Math.cos(a) * 4))
  }
  points.push(
    // cross the screen, continuing left first so there is no sharp U-turn
    view(-W, 3, 2.5),
    view(-W * 0.55, 5.8, 3),
    view(W * 0.3, 6.8, 2),
    view(W, 4.8, 1.5),
    view(W * 0.65, 2.2, 3),
    HOME.clone().addScaledVector(HEADING, -1.6).setY(0.9),
    HOME.clone()
  )
  return new THREE.CatmullRomCurve3(points, false, 'centripetal')
}

export default function Santa({ api, cameraApi, setFlying, canClick }) {
  const team = useRef()
  const body = useRef()
  const busy = useRef(false)
  const gallop = useRef(0)
  const timeline = useRef()
  const [hovered, bind] = useHover()

  const homeRotation = useMemo(() => {
    const o = new THREE.Object3D()
    o.lookAt(HEADING)
    return o.quaternion.clone()
  }, [])

  // Shared by the full flight and the story arrival
  const run = (curve, duration, arriving, done, cue) => {
    const marks = [0.25, 0.5, 0.72] // swoosh as he sweeps round the tree
    const ahead = new THREE.Vector3()
    busy.current = true
    curve.arcLengthDivisions = 600
    const dummy = new THREE.Object3D()
    const state = { p: 0 }

    timeline.current = gsap.timeline({
      onComplete: () => {
        team.current.position.copy(HOME)
        team.current.quaternion.copy(homeRotation)
        gallop.current = 0
        busy.current = false
        done?.()
      },
    })
    timeline.current
      .to(gallop, { current: 1, duration: 1.2 })
      .to(state, {
        p: 1,
        duration,
        ease: arriving ? 'power1.inOut' : 'sine.inOut',
        onUpdate: () => {
          const p = Math.min(state.p, 1)
          curve.getPointAt(p, team.current.position)
          dummy.position.copy(team.current.position)
          if (p > marks[0]) { marks.shift(); cue?.() }
          const tangent = curve.getTangentAt(p)
          curve.getTangentAt(Math.min(1, p + 0.025), ahead)
          const turn = tangent.z * ahead.x - tangent.x * ahead.z
          dummy.lookAt(tangent.add(dummy.position))
          dummy.rotateZ(-THREE.MathUtils.clamp(turn * 1.6, -0.45, 0.45)) // bank into turns
          // ease into and out of the parked direction
          const blend = THREE.MathUtils.smoothstep(arriving ? 1 - p : Math.min(p, 1 - p), 0, arriving ? 0.12 : 0.04)
          team.current.visible = true
          team.current.quaternion.slerpQuaternions(homeRotation, dummy.quaternion, blend)
        },
      }, 0.8)
  }

  const fly = () => {
    if (busy.current) return // one flight at a time
    setFlying(true)
    const { azimuth, halfWidth } = cameraApi.current.startFlight()
    sfx('sleigh')
    run(makePath(azimuth, halfWidth), 18, false, () => {
      sfx('land')
      cameraApi.current.endFlight()
      setFlying(false)
    }, () => sfx('swoosh'))
  }

  // Story entrance: swoop in from deep space and land at home
  const arrive = (duration, onLand, cue) => {
    const points = [[-18, 10, -10], [-5, 6, 0], [0, 5.5, -5], [5, 5, 0], [0, 2.8, 5], [-7, 4, 3], [0, 7.5, 4], [7, 4, 2]].map((p) => new THREE.Vector3(...p))
    points.push(HOME.clone().addScaledVector(HEADING, -1.6).setY(0.9), HOME.clone())
    run(new THREE.CatmullRomCurve3(points, false, 'centripetal'), duration, true, () => {
      onLand?.()
      puff.current.visible = true
      gsap.fromTo(puff.current.scale, { x: 0.2, y: 0.2 }, { x: 3, y: 3, duration: 1.6, ease: 'power2.out' })
      gsap.fromTo(puff.current.material, { opacity: 0.7 }, { opacity: 0, duration: 1.6 })
    }, cue)
  }

  // Park at home, or hide until the arrival
  const reset = (visible = true) => {
    timeline.current?.kill()
    gsap.killTweensOf([puff.current.scale, puff.current.material])
    puff.current.visible = false
    busy.current = false
    gallop.current = 0
    team.current.position.copy(HOME)
    team.current.quaternion.copy(homeRotation)
    team.current.visible = visible
  }

  useImperativeHandle(api, () => ({
    fly, arrive, reset,
    position: (out) => out.copy(team.current.position).setY(team.current.position.y + 0.7),
  }))
  useEffect(() => () => timeline.current?.kill(), [])

  useFrame(({ clock, pointer }, delta) => {
    const idle = !busy.current
    const bob = idle ? Math.sin(clock.elapsedTime * (hovered ? 5 : 1.6)) * (hovered ? 0.09 : 0.03) : 0
    body.current.position.y = bob
    body.current.rotation.z = THREE.MathUtils.damp(body.current.rotation.z, hovered && idle ? pointer.x * 0.15 : 0, 6, delta)
    const s = THREE.MathUtils.damp(body.current.scale.x, hovered && idle ? 0.82 : 0.75, 8, delta)
    body.current.scale.setScalar(s)
  })

  // golden trail: each flake is dropped behind the sleigh, then sinks and resets
  const trail = useRef()
  const puff = useRef()
  const flakes = useMemo(() => new Float32Array(360).fill(-99), [])
  const next = useRef(0)
  useFrame((_, delta) => {
    for (let i = 1; i < 360; i += 3) flakes[i] = flakes[i] < -1 ? -99 : flakes[i] - delta * 1.4
    if (busy.current && team.current.visible) {
      const p = team.current.position
      const i = (next.current++ % 120) * 3
      flakes.set([p.x + Math.random() * 0.3 - 0.15, p.y + 0.4, p.z + Math.random() * 0.3 - 0.15], i)
    }
    trail.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <>
    {/* ring of snow thrown up on landing */}
    <mesh ref={puff} position={[HOME.x, 0.06, HOME.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} raycast={() => null}>
      <ringGeometry args={[0.6, 1, 48]} />
      <meshBasicMaterial color="#e8f0ff" transparent depthWrite={false} />
    </mesh>
    <points ref={trail} frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[flakes, 3]} />
      </bufferGeometry>
      <pointsMaterial map={softDot} color="#ffc45c" size={0.2} blending={THREE.AdditiveBlending} transparent opacity={0.85} depthWrite={false} />
    </points>
    <group ref={team} position={HOME} quaternion={homeRotation}>
      <group ref={body} scale={0.75}>
        <Sleigh />
        <Reindeer position={[-0.3, 0, 0.55]} gallop={gallop} />
        <Reindeer position={[0.3, 0, 0.55]} gallop={gallop} />
        <Reindeer position={[0, 0, 1.6]} gallop={gallop} lead />
        {[-0.3, 0.3].map((x) => (
          <Rod key={x} a={[x * 0.6, 0.95, -0.2]} b={[x, 0.7, 0.75]} r={0.012} c="#3a2416" metal={0} />
        ))}
        <Sparkles count={50} scale={[1.2, 0.8, 2]} position={[0, 0.3, -1.6]} size={4} speed={1.2} color="#ffd98a" />
        {/* invisible, generous click target */}
        <mesh position={[0, 0.8, 0.4]} visible={false} {...bind} onClick={(e) => { e.stopPropagation(); if (canClick && e.delta < 12) fly() }}>
          <boxGeometry args={[1.4, 1.8, 3.6]} />
        </mesh>
        <pointLight position={[0, 1.6, 0.3]} intensity={hovered ? 6 : 2} color="#ffd08a" />
      </group>
    </group>
    </>
  )
}
