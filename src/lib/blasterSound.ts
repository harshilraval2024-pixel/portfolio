/* Blaster sounds, all synthesised in the browser with the Web Audio API: no audio files. */

export type GunKey = 'arc'
const PITCH: Record<GunKey, number> = { arc: 1.15 }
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
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.004)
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
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}
/** Whether sound is switched on, shared with the arena's own cues. */
export const mix = { loud: true }

export const sound = {
  /** A gunshot that is easy on the ear: all the harsh highs are cut, leaving a warm "thump" with a soft, round tail. */
  shot(gun: GunKey) {
    const c = audio()
    if (!c) return
    const v = LOUD[gun]
    const p = PITCH[gun] * (0.96 + Math.random() * 0.08)
    burstOfNoise(c, 'lowpass', 1900 * p, 260, 0.16, v * 0.8)
    burstOfNoise(c, 'lowpass', 800, 130, 0.38, v * 0.55, 0.01)
    tone(c, 125 * p, 46, 0.22, v * 0.9)
    tone(c, 58, 34, 0.38, v * 0.75)
    tone(c, 260 * p, 120, 0.1, v * 0.18, 0, 'triangle')
  },
  /** A suppressed shot as it sounds in films: a dull "thup" with a short muffled snap, a soft ring and the action's tick. */
  shotQuiet() {
    const c = audio()
    if (!c) return
    const r = 0.93 + Math.random() * 0.14
    tone(c, 150 * r, 66, 0.07, 0.07)
    burstOfNoise(c, 'lowpass', 1500 * r, 480, 0.08, 0.075)
    burstOfNoise(c, 'bandpass', 1900, 1100, 0.018, 0.035)
    burstOfNoise(c, 'lowpass', 520, 150, 0.22, 0.03, 0.035)
    tone(c, 2500, 1900, 0.015, 0.009, 0.09, 'square')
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
    tone(c, 2100, 1500, 0.05, 0.014, delay, 'triangle')
    tone(c, 1800, 1300, 0.04, 0.008, delay + 0.07, 'triangle')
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

