import quality, { hasWebGL } from './quality.js'
import { PerformanceMonitor } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import Experience from './scene/Experience.jsx'
import Controls from './ui/Controls.jsx'
import { applyVolume, closeAudio, settings, unlockAudio } from './audio.js'
import StoryOverlay from './ui/StoryOverlay.jsx'

export default function App() {
  const [flying, setFlying] = useState(false)
  const camera = useRef(null) // zoom functions from CameraRig
  const santa = useRef(null) // fly function from Santa

  const [stage, setStage] = useState('start') // story stage, ends at 'explore'
  const [run, setRun] = useState(0) // bump to replay
  const director = useRef(null)
  const [dpr, setDpr] = useState(quality.dpr)
  const [lost, setLost] = useState(false) // WebGL context taken away by the phone
  const [mixer, setMixer] = useState(false)
  const exploring = stage === 'explore'

  const [, refresh] = useState(0)
  const replay = () => { unlockAudio(); setRun((n) => n + 1) }
  const change = (key, value) => {
    settings[key] = value
    applyVolume()
    refresh((n) => n + 1)
  }
  useEffect(() => closeAudio, [])

  if (!hasWebGL) return <div className="notice">This experience needs WebGL. Please update Chrome or try another device.</div>

  return (
    <>
      {lost && <div className="notice">The 3D view was interrupted.<button onClick={() => location.reload()}>Reload</button></div>}
      <Canvas shadows={quality.shadows} gl={{ antialias: quality.smooth, powerPreference: 'high-performance' }} dpr={Math.min(window.devicePixelRatio, dpr)} onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setLost(true) })
        gl.domElement.addEventListener('webglcontextrestored', () => setLost(false))
      }} camera={{ position: [0, 4.4, 14], fov: 45 }}>
        <PerformanceMonitor onDecline={() => setDpr(quality.smooth ? 1 : 0.85)} />
        <Experience cameraApi={camera} santaApi={santa} flying={flying} setFlying={setFlying} stage={stage} setStage={setStage} run={run} directorApi={director} />
      </Canvas>
      {!exploring && (
        <StoryOverlay
          stage={stage}
          onBegin={replay}
          onSkip={() => { unlockAudio(); director.current?.explore(1.2) }}
          onTouch={(id) => director.current?.touch(id)}
          onExplore={() => director.current?.explore(3)}
          onFly={() => director.current?.explore(2, () => santa.current.fly())}
          onReplay={replay}
        />
      )}
      <div className="sound">
        <button onClick={() => setMixer(!mixer)} aria-expanded={mixer}>Sound</button>
        {mixer && <>
        <button onClick={() => { unlockAudio(); change('muted', !settings.muted) }} aria-pressed={settings.muted}>
          {settings.muted ? 'Unmute' : 'Mute'}
        </button>
        {['music', 'effects'].map((key) => (
          <label key={key}>
            {key === 'music' ? 'Music' : 'Effects'}
            <input type="range" min="0" max="1" step="0.05" value={settings[key]} onChange={(e) => change(key, Number(e.target.value))} />
          </label>
        ))}
        </>}
      </div>
      {exploring && <Controls
        flying={flying}
        onZoomIn={() => camera.current?.zoom(0.8)}
        onZoomOut={() => camera.current?.zoom(1.25)}
        onFly={() => santa.current?.fly()}
        onReplay={replay}
        onReset={() => camera.current?.reset()}
      />}
    </>
  )
}
