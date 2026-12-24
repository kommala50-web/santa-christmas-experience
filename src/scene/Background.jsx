import quality from '../quality.js'
import { Stars, Sparkles } from '@react-three/drei'
import { BackSide } from 'three'

const vertexShader = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = `
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float n = sin(d.x * 4.0 + sin(d.y * 5.0)) * sin(d.z * 3.0 + d.y * 4.0);
    float band = exp(-6.0 * pow(d.y - 0.15 - d.x * 0.25, 2.0));
    vec3 color = mix(vec3(0.004, 0.006, 0.025), vec3(0.015, 0.025, 0.1), smoothstep(-0.4, 0.8, d.y));
    color += vec3(0.11, 0.03, 0.19) * band * (0.6 + 0.4 * n);
    gl_FragColor = vec4(color, 1.0);
  }
`

export default function Background() {
  return (
    <>
      <mesh raycast={() => null}>
        <sphereGeometry args={[80, 48, 48]} />
        <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} side={BackSide} depthWrite={false} />
      </mesh>
      <Stars radius={40} depth={20} count={Math.round(1200 * quality.particles)} factor={2.5} fade speed={0.5} />
      <Sparkles count={Math.round(180 * quality.particles)} scale={[12, 8, 12]} position={[0, 3.5, 0]} size={2} speed={0.25} color="#cfe0ff" />
    </>
  )
}
