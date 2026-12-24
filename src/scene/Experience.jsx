import quality from '../quality.js'
import Background from './Background.jsx'
import Lighting from './Lighting.jsx'
import ChristmasTree from './ChristmasTree.jsx'
import Planets from './Planets.jsx'
import Asteroids from './Asteroids.jsx'
import Santa from './Santa.jsx'
import CameraRig from './CameraRig.jsx'
import Effects from './Effects.jsx'
import StoryProps from './StoryProps.jsx'
import Finale from './Finale.jsx'
import Director from './Director.jsx'

export default function Experience({ cameraApi, santaApi, flying, setFlying, stage, setStage, run, directorApi }) {
  const lit = !['start', 'intro', 'tree', 'star'].includes(stage)
  return (
    <>
      <Background />
      <Lighting lit={lit} />
      <ChristmasTree lit={lit} />

      {/* Floating snow island */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <cylinderGeometry args={[4.6, 3.4, 0.6, 64]} />
        <meshStandardMaterial color="#aebbe0" roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[3.4, 2, 9]} />
        <meshStandardMaterial color="#2a2750" roughness={1} flatShading />
      </mesh>

      <Planets flying={flying} />
      <Asteroids />
      {['celebrate', 'leaving', 'explore'].includes(stage) && <Finale />}
      <StoryProps stage={stage} directorApi={directorApi} />
      <Santa canClick={stage === 'explore'} api={santaApi} cameraApi={cameraApi} setFlying={setFlying} />
      <CameraRig api={cameraApi} />
      <Director run={run} cameraApi={cameraApi} santaApi={santaApi} setStage={setStage} directorApi={directorApi} />
      {quality.effects && <Effects />}
    </>
  )
}
