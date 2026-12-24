import { useEffect, useImperativeHandle, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { SCENES } from '../story.js'
import { playSection, sfx } from '../audio.js'

// The only owner of the camera until the visitor takes over
export default function Director({ run, cameraApi, santaApi, setStage, directorApi }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const timeline = useRef()
  const current = useRef('start')
  const shot = useRef({ x: 0, y: 14, z: 48, lx: 0, ly: 6, lz: 0 })
  const waiting = useRef()

  const apply = () => {
    const s = shot.current
    camera.position.set(s.x, s.y, s.z)
    camera.lookAt(s.lx, s.ly, s.lz)
  }
  const enter = (id) => {
    current.current = id
    setStage(id)
  }

  const stop = () => {
    timeline.current?.kill()
    waiting.current?.kill()
    gsap.killTweensOf('.story .words')
  }

  // Fade the subtitle, then move on
  const advance = (next) => {
    gsap.to('.story .words', { opacity: 0, duration: 0.7 })
    waiting.current = gsap.delayedCall(0.9, () => go(next))
  }

  const go = (id) => {
    stop()
    enter(id)
    const scene = SCENES[id]
    gsap.to('.story .words', { opacity: 1, duration: 0.8 })
    playSection({ star: 'tree', awaken: 'rise', opened: 'gift' }[id] ?? id)
    if (id === 'awaken') sfx('light', 0.3)
    if (id === 'santa') {
      sfx('sleigh')
      santaApi.current.arrive(14, () => sfx('land'), () => sfx('swoosh'))
    }
    if (id === 'opened') { sfx('open'); sfx('sparkle', 1) }
    if (id === 'celebrate') sfx('finale', 1)

    // step further back on narrow screens
    const k = Math.max(1, 1 / ((size.width / size.height) * 1.1))
    const s = shot.current
    const eyes = [new THREE.Vector3(s.x, s.y, s.z)]
    const looks = [new THREE.Vector3(s.lx, s.ly, s.lz)]
    let duration = 0
    for (const [x, y, z, ly, seconds] of scene.shots) {
      eyes.push(new THREE.Vector3(x * k, ly + (y - ly) * k, z * k))
      looks.push(new THREE.Vector3(0, ly, 0))
      duration += seconds
    }
    // one continuous move through every mark, so the camera never stops mid-act
    const path = new THREE.CatmullRomCurve3(eyes, false, 'centripetal')
    const aim = new THREE.CatmullRomCurve3(looks, false, 'centripetal')
    const eye = new THREE.Vector3(), look = new THREE.Vector3(), santa = new THREE.Vector3()
    const state = { t: 0 }
    timeline.current = gsap.to(state, {
      t: 1, duration, ease: 'sine.inOut',
      onUpdate: () => {
        const t = THREE.MathUtils.clamp(state.t, 0, 1)
        path.getPoint(t, eye)
        aim.getPoint(t, look)
        if (id === 'santa') {
          // follow the sleigh, then release it for the wide shot
          const w = THREE.MathUtils.smoothstep(t, 0, 0.2) * (1 - THREE.MathUtils.smoothstep(t, 0.75, 1))
          look.lerp(santaApi.current.position(santa), w * (size.width < size.height ? 1 : 0.75))
        }
        Object.assign(shot.current, { x: eye.x, y: eye.y, z: eye.z, lx: look.x, ly: look.y, lz: look.z })
        apply()
      },
      onComplete: () => {
        if (scene.next) advance(scene.next)
        if (id === 'celebrate') cameraApi.current.unlock() // visitor may look around
      },
    })
  }

  useEffect(() => {
    cameraApi.current.lock()
    santaApi.current.reset(false)
    Object.assign(shot.current, { x: 0, y: 14, z: 48, lx: 0, ly: 6, lz: 0 })
    apply()
    if (run > 0) go('intro')
    else enter('start')
    return stop
  }, [run])

  useImperativeHandle(directorApi, () => ({
    // interactions only count in their own scene, so a double tap does nothing
    touch(id) {
      if (current.current !== id) return
      if (id === 'star') sfx('touch')
      go(id === 'star' ? 'awaken' : 'opened')
    },
    explore(duration, then) {
      if (current.current === 'leaving') return
      stop()
      playSection('explore')
      // carry on from wherever the visitor turned the camera
      if (current.current === 'celebrate') {
        cameraApi.current.lock()
        Object.assign(shot.current, { x: camera.position.x, y: camera.position.y, z: camera.position.z })
      }
      enter('leaving')
      santaApi.current.reset()
      const home = cameraApi.current.home()
      timeline.current = gsap.timeline().to(shot.current, {
        x: home.x, y: home.y, z: home.z, lx: 0, ly: 2.9, lz: 0, duration, ease: 'power2.inOut', onUpdate: apply,
        onComplete: () => {
          cameraApi.current.unlock()
          enter('explore')
          then?.()
        },
      })
    },
  }))

  return null
}
