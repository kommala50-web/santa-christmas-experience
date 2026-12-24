// All music and effects are generated here: no audio files.
// Jingle Bells (J. Pierpont, 1857) is public domain; this arrangement and the other music are original.
export const settings = { muted: false, music: 0.7, effects: 0.8 }
let ctx, master, music, fx, echo, noise, timer, wanted
let live = [] // the current section, plus any still fading out

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)

function node(kind, out, props = {}) {
  const n = ctx[kind]()
  for (const [key, value] of Object.entries(props)) {
    if (n[key]?.setValueAtTime) n[key].value = value
    else n[key] = value
  }
  if (out) n.connect(out)
  return n
}

function envelope(out, t, attack, length, volume) {
  const g = node('createGain', out)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(volume, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  return g
}

function tone(out, t, midi, length, volume, type = 'sine', attack = 0.01) {
  const o = node('createOscillator', envelope(out, t, attack, length, volume), { type, frequency: hz(midi) })
  o.start(t)
  o.stop(t + length)
}

const piano = (out, t, m, v = 0.12) => { tone(out, t, m, 1.8, v, 'triangle'); tone(out, t, m + 12, 0.6, v * 0.25) }
const bell = (out, t, m, v = 0.05) => { tone(out, t, m, 1.6, v); tone(out, t, m + 17.6, 0.5, v * 0.4) }
function strings(out, t, chord, length, v = 0.025) {
  const soft = node('createBiquadFilter', out, { type: 'lowpass', frequency: 1400 })
  chord.forEach((m) => [-0.08, 0.08].forEach((d) => tone(soft, t, m + d, length, v, 'sawtooth', length * 0.4)))
}
function hiss(out, t, type, frequency, length, volume, attack = 0.005) {
  const filter = node('createBiquadFilter', envelope(out, t, attack, length, volume), { type, frequency })
  const s = node('createBufferSource', filter, { buffer: noise })
  s.start(t, Math.random())
  s.stop(t + length)
}
const sleigh = (out, t, v = 0.08) => [0, 0.035].forEach((d) => hiss(out, t + d, 'highpass', 6500, 0.12, v))

const C = [48, 55, 60, 64], Am = [45, 52, 57, 60], F = [41, 48, 53, 57], G = [43, 50, 55, 59], Em = [40, 47, 52, 55]
// Jingle Bells chorus as [note, eighths]
const TUNE = [[64,2],[64,2],[64,4],[64,2],[64,2],[64,4],[64,2],[67,2],[60,3],[62,1],[64,8],[65,2],[65,2],[65,3],[65,1],[65,2],[64,2],[64,2],[64,1],[64,1],[64,2],[62,2],[62,2],[64,2],[62,4],[67,4]]
const STARTS = new Map()
TUNE.reduce((at, [m, len]) => (STARTS.set(at, m), at + len), 0)

// each section plays one eighth note at a time; s counts from its start
const SECTIONS = {
  intro: { bpm: 66, chords: [Am, F, C, Em], play(o, t, s, c) {
    if (s % 8 === 0) strings(o, t, c, 8, 0.018)
    if (s % 4 === 2) piano(o, t, c[(s >> 2) % 4] + 12, 0.08)
    if (s % 16 === 11) bell(o, t, c[2] + 24, 0.02)
  } },
  tree: { bpm: 72, chords: [Am, F, C, G], wind: 0.05, play(o, t, s, c) {
    if (s % 2 === 0) piano(o, t, c[[0, 1, 2, 3][(s / 2) % 4]] + 12)
    if (s % 16 === 14) bell(o, t, c[3] + 24, 0.025)
  } },
  rise: { bpm: 90, chords: [F, G, Am, C], play(o, t, s, c) {
    const up = Math.min(1, s / 32)
    if (s % 8 === 0) strings(o, t, c.map((m) => m + 12), 3.2, 0.012 + up * 0.025)
    piano(o, t, c[s % 4] + 12, 0.04 + up * 0.07)
    if (up > 0.6 && s % 4 === 0) bell(o, t, c[2] + 24, 0.04)
  } },
  santa: { bpm: 140, chords: [C, C, C, C, F, C, G, G], play(o, t, s, c) {
    const up = Math.min(1, s / 48)
    sleigh(o, t, (s % 2 ? 0.03 : 0.07) * (0.4 + up))
    const i = s - 8 // bells alone first, then the tune
    if (i < 0) return
    const m = STARTS.get(i % 64)
    if (m) { bell(o, t, m + 12, 0.05 + up * 0.05); piano(o, t, m, 0.05 + up * 0.06) }
    const chord = SECTIONS.santa.chords[Math.floor(i / 8) % 8]
    if (i % 4 === 0) tone(o, t, chord[0], 0.6, 0.12, 'triangle')
    if (i % 8 === 0 && i >= 16) strings(o, t, chord.map((n) => n + 12), 1.8, 0.01 + up * 0.02)
  } },
  gift: { bpm: 64, chords: [F, C, Am, G], play(o, t, s, c) {
    if (s % 8 === 0) strings(o, t, c, 7.5, 0.012)
    if (s % 3 === 0) bell(o, t, c[(s / 3) % 4] + 24, 0.025)
  } },
  celebrate: { bpm: 112, chords: [C, F, G, C], play(o, t, s, c) {
    if (s % 8 === 0) strings(o, t, c.map((m) => m + 12), 4.2, 0.03)
    sleigh(o, t, s % 2 ? 0.02 : 0.05)
    const m = STARTS.get(s % 64)
    if (m) { bell(o, t, m + 12, 0.08); piano(o, t, m + 12, 0.08) }
    if (s % 4 === 0) tone(o, t, c[0] - 12, 0.5, 0.18)
  } },
  explore: { bpm: 68, chords: [C, Am, F, G], wind: 0.015, play(o, t, s, c) {
    if (s % 16 === 0) strings(o, t, c, 13, 0.01)
    if (s % 2 === 0) piano(o, t, c[[0, 2, 3, 1][(s / 2) % 4]] + 12, 0.055)
    if (s % 32 === 20) bell(o, t, c[3] + 24, 0.015)
  } },
}

function tick() {
  const now = ctx.currentTime
  live = live.filter((l) => {
    if (l.until && now > l.until) { l.wind?.stop(); l.out.disconnect(); return false }
    const { bpm, chords, play } = SECTIONS[l.name]
    l.next = Math.max(l.next, now)
    while (l.next < now + 0.3) {
      play(l.out, l.next, l.step, chords[Math.floor(l.step / 8) % chords.length])
      l.next += 30 / bpm
      l.step++
    }
    return true
  })
}

// 3 second crossfade from whatever is playing
export function playSection(name) {
  wanted = name
  if (!ctx || live.some((l) => l.name === name && !l.until)) return
  const now = ctx.currentTime
  for (const l of live.filter((l) => !l.until)) {
    l.out.gain.cancelScheduledValues(now)
    l.out.gain.setValueAtTime(l.out.gain.value, now)
    l.out.gain.linearRampToValueAtTime(0, now + 3)
    l.until = now + 3
  }
  const out = node('createGain', music)
  out.connect(echo)
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(1, now + 3)
  let wind
  if (SECTIONS[name].wind) {
    const level = node('createGain', out, { gain: SECTIONS[name].wind * 4 })
    const filter = node('createBiquadFilter', level, { type: 'bandpass', frequency: 450, Q: 0.8 })
    wind = node('createBufferSource', filter, { buffer: noise, loop: true })
    wind.start()
  }
  live.push({ name, out, wind, step: 0, next: now + 0.05 })
}

// one-shot effects, called by the animation that they belong to
export function sfx(name, delay = 0) {
  if (!ctx) return
  const t = ctx.currentTime + delay
  const run = (notes, gap, v) => notes.forEach((m, i) => bell(fx, t + i * gap, m, v))
  if (name === 'touch') run([79, 84, 88, 91], 0.07, 0.12)
  if (name === 'light') run([72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], 0.25, 0.05) // climbs with the tree
  if (name === 'sleigh') for (let i = 0; i < 8; i++) sleigh(fx, t + i * 0.18, 0.02 + i * 0.006)
  if (name === 'swoosh') { hiss(fx, t, 'bandpass', 900, 1.4, 0.2, 0.7); sleigh(fx, t + 0.6, 0.12) }
  if (name === 'land') { run([96, 91, 88, 84, 91, 96], 0.09, 0.11); hiss(fx, t, 'lowpass', 500, 0.7, 0.3) }
  if (name === 'open') { hiss(fx, t, 'highpass', 2500, 1.2, 0.12, 0.5); run([72, 79, 84, 88], 0.12, 0.1) }
  if (name === 'launch') hiss(fx, t, 'bandpass', 1600, 0.9, 0.07, 0.6)
  if (name === 'boom') { hiss(fx, t, 'lowpass', 350, 1.1, 0.25); run([91, 98, 103], 0.09, 0.025) }
  if (name === 'pop') { hiss(fx, t, 'bandpass', 1800, 0.09, 0.4); bell(fx, t + 0.03, 96, 0.04) }
  if (name === 'balloons') run([76, 79, 83, 88], 0.12, 0.06)
  if (name === 'sparkle') run([96, 100, 103, 98, 105], 0.18, 0.05)
  if (name === 'finale') { run([72, 76, 79, 84, 88, 91, 96], 0.1, 0.1); strings(fx, t, [60, 64, 67, 72], 4, 0.04); hiss(fx, t + 0.7, 'highpass', 4000, 2.5, 0.12) }
}

export function applyVolume() {
  if (!ctx) return
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, ctx.currentTime, 0.1)
  music.gain.setTargetAtTime(settings.music, ctx.currentTime, 0.1)
  fx.gain.setTargetAtTime(settings.effects, ctx.currentTime, 0.1)
}

const wake = () => { if (ctx && !document.hidden) ctx.resume() }
const visibility = () => (document.hidden ? ctx?.suspend() : wake())

// Call from a click or tap, or browsers keep audio silent
export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    const limiter = node('createDynamicsCompressor', ctx.destination)
    master = node('createGain', limiter)
    music = node('createGain', master)
    fx = node('createGain', master)
    const delay = node('createDelay', music, { delayTime: 0.33 })
    const feedback = node('createGain', delay, { gain: 0.3 })
    delay.connect(feedback)
    echo = node('createGain', delay, { gain: 0.25 })
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    timer = setInterval(tick, 100)
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('pointerdown', wake) // phones can suspend audio after a call
    applyVolume()
  }
  ctx.resume()
  if (wanted) playSection(wanted)
}

export function closeAudio() {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', visibility)
  document.removeEventListener('pointerdown', wake)
  ctx?.close()
  ctx = wanted = null
  live = []
}
