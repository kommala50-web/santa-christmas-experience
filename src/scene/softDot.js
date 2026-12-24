import { CanvasTexture } from 'three'

// One shared round, soft sprite, so particles aren't drawn as squares
const canvas = document.createElement('canvas')
canvas.width = canvas.height = 64
const ctx = canvas.getContext('2d')
const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
fade.addColorStop(0, 'rgba(255,255,255,1)')
fade.addColorStop(1, 'rgba(255,255,255,0)')
ctx.fillStyle = fade
ctx.fillRect(0, 0, 64, 64)
export default new CanvasTexture(canvas)
