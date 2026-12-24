import { useEffect, useImperativeHandle, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'

const TARGET = new THREE.Vector3(0, 2.9, 0)
const MIN = 7
const MAX = 38 // portrait screens need to stand further back

export default function CameraRig({ api }) {
  const controls = useRef()
  const tween = useRef()
  const saved = useRef(new THREE.Spherical())
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  // Start further back on narrow screens
  useEffect(() => {
    const aspect = size.width / size.height
    const distance = THREE.MathUtils.clamp(14 / Math.min(1, aspect * 1.1), 14, MAX)
    camera.position.sub(TARGET).setLength(distance).add(TARGET)
    controls.current?.update()
  }, [])

  // Animate the camera on a sphere around the tree
  const moveTo = (goal, duration) => {
    tween.current?.kill()
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(TARGET))
    // take the short way round
    const turn = goal.theta - from.theta
    const theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn))
    const state = { r: from.radius, phi: from.phi, theta: from.theta }
    tween.current = gsap.to(state, {
      r: goal.radius,
      phi: goal.phi,
      theta,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.setFromSphericalCoords(state.r, state.phi, state.theta).add(TARGET)
        camera.lookAt(TARGET)
      },
    })
  }

  useImperativeHandle(api, () => ({
    // The story takes over the camera and hands it back at the same start view
    reset() {
      const distance = THREE.MathUtils.clamp(14 / Math.min(1, (size.width / size.height) * 1.1), 14, MAX)
      const s = new THREE.Spherical().setFromVector3(new THREE.Vector3(0, 1.5, 14))
      s.radius = distance
      moveTo(s, 1)
    },
    lock() {
      tween.current?.kill()
      controls.current.enabled = false
    },
    unlock() {
      controls.current.enabled = true
      controls.current.update()
    },
    home() {
      const distance = THREE.MathUtils.clamp(14 / Math.min(1, (size.width / size.height) * 1.1), 14, MAX)
      return new THREE.Vector3(0, 1.5, 14).setLength(distance).add(TARGET)
    },
    zoom(factor) {
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(TARGET))
      s.radius = THREE.MathUtils.clamp(s.radius * factor, MIN, MAX)
      moveTo(s, 0.6)
    },
    // Pull back so the whole flight fits, and lock user input
    startFlight() {
      controls.current.enabled = false
      saved.current.setFromVector3(camera.position.clone().sub(TARGET))
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const aspect = size.width / size.height
      const radius = Math.max(18, 4 + 5.8 / (t * aspect))
      const theta = saved.current.theta
      moveTo(new THREE.Spherical(radius, 1.5, theta), 2)
      return { azimuth: theta, halfWidth: (radius - 2) * t * aspect }
    },
    endFlight() {
      moveTo(saved.current, 1.5)
      tween.current.eventCallback('onComplete', () => { controls.current.enabled = true })
    },
  }))

  useEffect(() => () => tween.current?.kill(), [])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={TARGET}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={MIN}
      maxDistance={MAX}
      minPolarAngle={0.7}
      maxPolarAngle={1.65}
      onStart={() => tween.current?.kill()}
    />
  )
}
