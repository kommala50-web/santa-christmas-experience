// Picked once at start-up from what the device reports
const touch = window.matchMedia('(pointer: coarse)').matches
const weak = touch && ((navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4)

export default weak
  ? { dpr: 1, shadow: 512, particles: 0.3, segments: 20, env: 64, effects: false, shadows: false, needles: 16, smooth: false }
  : touch
    ? { dpr: 1.25, shadow: 512, particles: 0.45, segments: 28, env: 64, effects: false, shadows: false, needles: 22, smooth: false }
    : { dpr: 1.5, shadow: 2048, particles: 1, segments: 64, env: 256, effects: true, shadows: true, needles: 36, smooth: true }

export const hasWebGL = (() => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
})()
