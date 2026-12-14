/* Blaster sounds, all synthesised in the browser with the Web Audio API: no audio files. */

export type GunKey = 'arc'
const PITCH: Record<GunKey, number> = { arc: 1.15 }
const TAIL: Record<GunKey, number> = { arc: 0.38 }
const LOUD: Record<GunKey, number> = { arc: 0.3 }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

let ac: AudioContext | null = null
let noiseBuf: AudioBuffer | null = null
export function audio() {
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ac ??= new Ctor()
  if (ac.state === 'suspended') void ac.resume()
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return ac
}
function burstOfNoise(c: AudioContext, type: BiquadFilterType, from: number, to: number, dur: number, vol: number, delay = 0) {
  const t = c.currentTime + delay
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  src.loop = true
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  src.connect(f).connect(g).connect(c.destination)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}
function tone(c: AudioContext, from: number, to: number, dur: number, vol: number, delay = 0, type: OscillatorType = 'sine') {
  const t = c.currentTime + delay
  const o = c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}
/** Whether sound is switched on, shared with the arena's own cues. */
export const mix = { loud: true }

export const sound = {
  shot(gun: GunKey) {
    const c = audio()
    if (!c) return
    const pitch = PITCH[gun]
    // a hard crack on top, a wide body, and a low boom underneath, so every shot lands hard
    burstOfNoise(c, 'lowpass', 5600 * pitch, 260, TAIL[gun], LOUD[gun])
    burstOfNoise(c, 'highpass', 2600, 1200, 0.06, 0.2)
    burstOfNoise(c, 'lowpass', 1500, 200, 0.2, 0.2)
    tone(c, 180 * pitch, 40, 0.2, 0.3)
    tone(c, 64, 28, 0.34, 0.32)
  },
  hit() {
    const c = audio()
    if (!c) return
    burstOfNoise(c, 'highpass', 3000, 2000, 0.04, 0.22, 0.02)
    tone(c, 1200 + Math.random() * 400, 700, 0.07, 0.07, 0.02, 'triangle')
  },
  thud(size: number) {
    const c = audio()
    if (!c) return
    const v = clamp(size / 260, 0.35, 1)
    tone(c, 130, 38, 0.24, 0.5 * v)
    burstOfNoise(c, 'lowpass', 900, 160, 0.16, 0.3 * v)
  },
  bounce(size: number) {
    const c = audio()
    if (!c) return
    const v = clamp(size / 260, 0.3, 0.8)
    tone(c, 110, 50, 0.12, 0.22 * v)
    burstOfNoise(c, 'lowpass', 700, 200, 0.07, 0.14 * v)
  },
  /** A far-off explosion: a deep thump and a long low rumble. */
  boom(vol = 1) {
    const c = audio()
    if (!c) return
    tone(c, 80, 26, 0.9, 0.55 * vol)
    burstOfNoise(c, 'lowpass', 700, 50, 1.4, 0.5 * vol)
    burstOfNoise(c, 'lowpass', 300, 40, 2.2, 0.28 * vol, 0.25)
  },
  /** The sweep that plays as the war zone closes in. */
  arrive() {
    const c = audio()
    if (!c) return
    tone(c, 40, 120, 1.6, 0.25, 0, 'sawtooth')
    burstOfNoise(c, 'lowpass', 200, 900, 1.2, 0.35)
    window.setTimeout(() => sound.boom(1), 650)
    sound.siren()
  },
  /** A spent casing hitting the ground. */
  casing(delay = 0) {
    const c = audio()
    if (!c) return
    tone(c, 3400, 2300, 0.05, 0.07, delay, 'triangle')
    tone(c, 3000, 2000, 0.04, 0.04, delay + 0.07, 'triangle')
  },
  /** A rising and falling air-raid siren. */
  siren() {
    const c = audio()
    if (!c) return
    const t = c.currentTime
    const o = c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(260, t)
    o.frequency.linearRampToValueAtTime(520, t + 1.4)
    o.frequency.linearRampToValueAtTime(300, t + 2.8)
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 900
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.05, t + 0.5)
    g.gain.linearRampToValueAtTime(0.0001, t + 2.8)
    o.connect(f).connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 2.9)
  },
  revive() {
    const c = audio()
    if (!c) return
    tone(c, 260, 780, 0.25, 0.12, 0, 'triangle')
  },
}

