// Picked once at start-up from what the device reports
const touch = window.matchMedia('(pointer: coarse)').matches
const weak = touch && ((navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4)

export default weak
  ? { dpr: 1, shadow: 512, particles: 0.35, segments: 24, env: 64, effects: false }
  : touch
    ? { dpr: 1.5, shadow: 1024, particles: 0.55, segments: 40, env: 128, effects: true }
    : { dpr: 1.5, shadow: 2048, particles: 1, segments: 64, env: 256, effects: true }

export const hasWebGL = (() => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
})()
