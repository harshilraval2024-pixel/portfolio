import { useEffect, useRef, useState } from 'react'
import { mix, sound } from '../lib/blasterSound'
import { bomberFront, droneFront, heliFront, jetFront, missileFront, tankFront } from './warArt'

/* The live-fire arena. While Blaster mode is on, this takes the place of the Work section: a dark
   perspective grid under a burning sky, with enemy machines coming at the base from the horizon:
   fighter jets, bombers, helicopters, drones, missiles and tanks. They arrive faster the longer you last.
   Shoot them down before they reach the base. Five waves; clearing one repairs the base a little.
   The Blaster reports each shot that lands on a machine (`war:hit`); this decides what it does.
   The game only runs while the arena is on screen. */


const rand = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const WAVES = 5

type Kind = 'jet' | 'bomber' | 'heli' | 'drone' | 'missile' | 'tank'
type Spec = { name: string; art: () => string; k: number; hp: number; score: number; dmg: number; speed: number; alt: [number, number]; from: number }

const SPEC: Record<Kind, Spec> = {
  drone: { name: 'Attack drone', art: droneFront, k: 1.3, hp: 1, score: 20, dmg: 8, speed: 0.11, alt: [60, 150], from: 1 },
  jet: { name: 'Fighter jet', art: jetFront, k: 1.5, hp: 1, score: 30, dmg: 10, speed: 0.17, alt: [110, 240], from: 1 },
  missile: { name: 'Missile', art: missileFront, k: 1.2, hp: 1, score: 15, dmg: 12, speed: 0.24, alt: [40, 200], from: 1 },
  heli: { name: 'Gunship', art: heliFront, k: 1.3, hp: 3, score: 50, dmg: 15, speed: 0.075, alt: [70, 180], from: 2 },
  bomber: { name: 'Bomber', art: bomberFront, k: 1.4, hp: 5, score: 90, dmg: 25, speed: 0.05, alt: [150, 260], from: 3 },
  tank: { name: 'Heavy tank', art: tankFront, k: 1.2, hp: 6, score: 70, dmg: 20, speed: 0.045, alt: [0, 0], from: 3 },
}

type Ent = { kind: Kind; x: number; z: number; speed: number; hp: number; el: HTMLElement; dead: boolean; alt: number; ph: number; dir: number }

function horizonLine(seed: number) {
  let s = seed
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647
  let d = 'M0 60'
  let x = 0
  while (x < 1440) {
    const w = 14 + next() * 40
    const h = 8 + next() * (next() < 0.14 ? 54 : 22)
    d += `L${x.toFixed(0)} ${60 - h} L${(x + w).toFixed(0)} ${60 - h * (0.6 + next() * 0.3)}`
    x += w
  }
  return d + 'L1440 60Z'
}
const LINE = horizonLine(11)

const fmt = (s: number) => `00:${String(Math.max(0, Math.ceil(s))).padStart(2, '0')}`

export function WarArena() {
  const root = useRef<HTMLElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const r = useRef<Record<string, HTMLElement | null>>({})
  const [armed, setArmed] = useState(false)
  const [over, setOver] = useState<{ score: number; win: boolean } | null>(null)
  const [run, setRun] = useState(0)
  const set = (k: string) => (n: HTMLElement | SVGElement | null) => void (r.current[k] = n as HTMLElement | null)

  useEffect(() => {
    const html = document.documentElement
    const sync = () => setArmed(html.classList.contains('war-zone-on'))
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(html, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])

  useEffect(() => {
    if (!armed) return
    const f = field.current!
    const section = root.current!
    const hud = r.current
    let visible = false
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.25 })
    io.observe(section)

    const ents: Ent[] = []
    const loud = () => mix.loud
    let score = 0
    let kills = 0
    let wave = 1
    let resolved = 0
    let spawned = 0
    let hp = 100
    let phase: 'intro' | 'fight' = 'intro'
    let intro = 4.5
    let elapsed = 0
    let acc = 0
    let ended = false
    let raf = 0
    let last = performance.now()
    const HOR = 0.34
    const W = () => f.clientWidth
    const H = () => f.clientHeight
    const unit = () => clamp(W() / 1000, 0.5, 1.1)
    const need = () => 6 + wave * 3
    const tempo = () => Math.min(2.8, 1 + elapsed / 80 + (wave - 1) * 0.12)

    const text = (el: HTMLElement | null, v: string) => el && (el.textContent = v)
    const paint = () => {
      text(hud.score, String(score).padStart(5, '0'))
      text(hud.kills, String(kills))
      text(hud.wave, `${wave} / ${WAVES}`)
      text(hud.hp, `${Math.max(0, Math.round(hp))} / 100`)
      if (hud.bar) hud.bar.style.transform = `scaleX(${Math.max(0, hp) / 100})`
      if (hud.low) hud.low.style.opacity = hp < 35 ? '1' : '0'
    }

    const say = (t: string, big = false) => {
      const d = document.createElement('div')
      d.textContent = t
      d.className = `pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 whitespace-nowrap font-mono-strict uppercase text-[#f0eee9] ${big ? 'text-2xl tracking-[0.4em] md:text-4xl' : 'text-[11px] tracking-[0.3em] text-amber-400'}`
      d.style.textShadow = '0 2px 16px #000'
      f.appendChild(d)
      d.animate([{ opacity: 0, transform: 'translateX(-50%) scale(1.3)' }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 2400 }).onfinish = () => d.remove()
    }

    const burst = (x: number, y: number, size: number) => {
      const b = document.createElement('div')
      b.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(circle,#fff6d0 0%,#ffb347 28%,#e2561a 54%,rgba(120,30,8,0) 72%)`
      f.appendChild(b)
      b.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => b.remove()
      for (let i = 0; i < 8; i++) {
        const a = rand(0, Math.PI * 2)
        const d = rand(size * 0.4, size * 0.9)
        const sp = document.createElement('div')
        sp.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:3px;height:3px;pointer-events:none;background:#ffc46b;box-shadow:0 0 6px #ff8a2a`
        f.appendChild(sp)
        sp.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px)`, opacity: 0 }], { duration: rand(500, 1000), easing: 'ease-out' }).onfinish = () => sp.remove()
      }
    }

    const pop = (t: string, x: number, y: number, color = '#ffd27a') => {
      const d = document.createElement('div')
      d.textContent = t
      d.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:none;font:600 13px 'JetBrains Mono',monospace;color:${color};text-shadow:0 1px 8px #000;transform:translate(-50%,-50%)`
      f.appendChild(d)
      d.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove()
    }

    const shake = (p: number) => {
      const main = document.querySelector<HTMLElement>('main')
      const k: Keyframe[] = []
      for (let i = 0; i <= 10; i++) k.push({ transform: `translate(${rand(-1, 1) * p * (1 - i / 10)}px,${rand(-1, 1) * p * (1 - i / 10)}px)` })
      main?.animate(k, { duration: 400, composite: 'add' })
    }

    const spawn = () => {
      const pool = (Object.keys(SPEC) as Kind[]).filter((k) => SPEC[k].from <= wave)
      const weights = pool.map((k) => (k === 'tank' || k === 'bomber' ? 0.7 : k === 'heli' ? 0.9 : 1.4))
      let pick = Math.random() * weights.reduce((a, b) => a + b, 0)
      let kind = pool[0]
      for (let i = 0; i < pool.length; i++) {
        pick -= weights[i]
        if (pick <= 0) {
          kind = pool[i]
          break
        }
      }
      const a = SPEC[kind]
      const el = document.createElement('div')
      el.setAttribute('data-war-target', '')
      el.innerHTML = a.art()
      const svg = el.firstElementChild as SVGElement
      const w = Number(svg.getAttribute('width'))
      const h = Number(svg.getAttribute('height'))
      const x = rand(0.1, 0.9)
      const dir = x < 0.5 ? 1 : -1
      svg.style.display = 'block'
      el.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;margin-left:${-w / 2}px;margin-top:${-h}px;transform-origin:50% 100%;pointer-events:auto;will-change:transform`
      f.appendChild(el)
      const e: Ent = { kind, x, z: 0.02, speed: a.speed * rand(0.85, 1.15), hp: a.hp, el, dead: false, alt: rand(...a.alt), ph: rand(0, 6), dir }
      ents.push(e)
      spawned++
      place(e, performance.now() / 1000)
    }

    function place(e: Ent, t: number) {
      const w = W()
      const h = H()
      const s = (0.2 + 1.0 * e.z) * unit() * SPEC[e.kind].k
      const px = w * (0.5 + (e.x - 0.5) * (0.28 + 0.72 * e.z))
      let py = h * (HOR + (1 - HOR) * Math.pow(e.z, 1.3))
      if (e.kind !== 'tank') py -= (e.alt + Math.sin(t * 2 + e.ph) * 6) * s * (SPEC[e.kind].k > 0 ? 1 / SPEC[e.kind].k : 1)
      e.el.style.transform = `translate(${px}px,${py}px) scale(${s})`
      e.el.style.zIndex = String(Math.floor(e.z * 100))
      e.el.style.opacity = String(clamp(e.z * 8, 0.1, 1))
    }

    const resolve = () => {
      resolved++
      if (resolved >= need() && !ended) {
        if (wave >= WAVES) {
          ended = true
          setOver({ score, win: true })
          return
        }
        wave++
        resolved = 0
        spawned = 0
        phase = 'intro'
        intro = 5
        hp = Math.min(100, hp + 20)
        say(`Wave ${wave - 1} cleared`, true)
        paint()
      }
    }

    const kill = (e: Ent, crit: boolean) => {
      e.dead = true
      e.el.removeAttribute('data-war-target')
      const a = SPEC[e.kind]
      const fr = f.getBoundingClientRect()
      const rc = e.el.getBoundingClientRect()
      const cx = rc.left - fr.left + rc.width / 2
      const cy = rc.top - fr.top + rc.height / 2
      const pts = a.score + (crit ? 10 : 0)
      score += pts
      kills++
      pop(crit ? `DIRECT HIT +${pts}` : `+${pts}`, cx, cy - 10, crit ? '#ff8a4a' : '#ffd27a')
      const big = e.kind === 'bomber' || e.kind === 'tank'
      burst(cx, cy, big ? 260 : 150)
      const base = e.el.style.transform
      if (e.kind === 'tank') e.el.animate([{ transform: base, opacity: 1 }, { transform: base, opacity: 0 }], { duration: 400, fill: 'forwards' })
      else e.el.animate([{ transform: base }, { transform: `${base} translateY(160px) rotate(${e.dir * 140}deg)`, opacity: 0 }], { duration: big ? 1100 : 700, easing: 'ease-in', fill: 'forwards' })
      if (loud()) sound.boom(big ? 0.7 : 0.35)
      shake(big ? 7 : 3)
      setTimeout(() => e.el.remove(), 1400)
      resolve()
      paint()
    }

    const damage = (e: Ent, n: number, crit: boolean, x?: number, y?: number) => {
      e.hp -= crit ? n * 2 : n
      if (e.hp <= 0) kill(e, crit)
      else {
        const fr = f.getBoundingClientRect()
        const rc = e.el.getBoundingClientRect()
        burst((x ?? rc.left + rc.width / 2) - fr.left, (y ?? rc.top + rc.height / 2) - fr.top, 46)
        e.z = Math.max(0.02, e.z - 0.012)
      }
    }

    const onHit = (ev: Event) => {
      if (ended) return
      const { el, x, y, power } = (ev as CustomEvent).detail as { el: HTMLElement; x: number; y: number; power: number }
      const e = ents.find((n) => n.el === el && !n.dead)
      if (!e) return
      const rc = el.getBoundingClientRect()
      const crit = Math.hypot(x - (rc.left + rc.width / 2), y - (rc.top + rc.height / 2)) < Math.min(rc.width, rc.height) * 0.22
      damage(e, power >= 1.5 ? 2 : 1, crit, x, y)
    }
    window.addEventListener('war:hit', onHit)

    const hurt = (e: Ent) => {
      e.dead = true
      e.el.removeAttribute('data-war-target')
      const d = SPEC[e.kind].dmg
      burst(W() * (0.5 + (e.x - 0.5)), H() * 0.96, 200)
      e.el.remove()
      hp -= d
      shake(9)
      if (loud()) sound.boom(0.5)
      hud.vig?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700 })
      if (hp <= 0) {
        hp = 0
        ended = true
        setOver({ score, win: false })
      }
      resolve()
      paint()
    }

    paint()
    say('Hold the line', true)

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (visible && !ended) {
        if (phase === 'intro') {
          const before = Math.ceil(intro)
          intro -= dt
          text(hud.banner, wave === 1 && intro > 0 ? 'Enemies incoming' : `Wave ${wave} incoming`)
          text(hud.timer, fmt(intro))
          if (Math.ceil(intro) !== before && Math.ceil(intro) === 3 && loud()) sound.siren()
          if (intro <= 0) {
            phase = 'fight'
            acc = 1
          }
        } else {
          elapsed += dt
          text(hud.banner, `Wave ${wave}`)
          text(hud.timer, `${Math.max(0, need() - resolved)} left`)
          acc += dt
          const gap = Math.max(0.5, 1.9 - elapsed * 0.012 - wave * 0.1)
          if (acc > gap && spawned < need() && ents.filter((e) => !e.dead).length < 12) {
            acc = 0
            spawn()
          }
        }
        const k = tempo()
        for (const e of ents) {
          if (e.dead) continue
          e.z += e.speed * k * dt
          place(e, now / 1000)
          if (e.z >= 1) hurt(e)
        }
        text(hud.speed, `x${k.toFixed(1)}`)
      }
      for (let i = ents.length - 1; i >= 0; i--) if (ents[i].dead && !ents[i].el.isConnected) ents.splice(i, 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('war:hit', onHit)
      f.replaceChildren()
      setOver(null)
    }
  }, [armed, run])

  return (
    <section
      id="war-arena"
      ref={root}
      aria-label="Live-fire arena"
      className="fixed inset-0 z-[62] touch-none"
      style={{ background: 'linear-gradient(#070303 0%, #1c0c07 30%, #0a0604 34%, #050403 100%)' }}
    >
      <div className="relative h-full w-full overflow-hidden">
        {/* the burning horizon */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[36%]" style={{ background: 'radial-gradient(ellipse at 50% 100%, rgba(255,110,40,.55), rgba(140,40,14,.22) 45%, rgba(0,0,0,0) 72%)' }} />
        <svg aria-hidden className="absolute inset-x-0 top-[34%] h-[8%] w-full -translate-y-full" viewBox="0 0 1440 60" preserveAspectRatio="none">
          <path d={LINE} fill="#050302" />
        </svg>
        <div
          aria-hidden
          className="war-floor absolute left-[-60%] right-[-60%] top-[34%] bottom-[-40%]"
          style={{ transform: 'perspective(420px) rotateX(62deg)', transformOrigin: '50% 0' }}
        />
        <div aria-hidden className="absolute inset-x-0 top-[34%] h-[20%]" style={{ background: 'linear-gradient(#0a0504, rgba(10,5,4,0))' }} />
        <div aria-hidden className="absolute inset-x-0 top-[34%] h-px bg-orange-400/60 shadow-[0_0_14px_2px_rgba(255,120,50,.6)]" />
        <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 40%, rgba(0,0,0,.78) 100%)' }} />
        {/* the machines are put here */}
        <div ref={field} className="absolute inset-0" />
        {/* feedback layers */}
        <div ref={set('vig')} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(255,30,10,0) 35%, rgba(255,30,10,.6) 100%)' }} />
        <div ref={set('low')} aria-hidden className="war-low pointer-events-none absolute inset-0 opacity-0 transition-opacity" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(255,30,10,0) 50%, rgba(255,30,10,.45) 100%)' }} />

        {/* the HUD: it sits at the top so the gun and controls below never cover it */}
        <div data-blaster-ui className="pointer-events-none absolute inset-x-0 top-0 z-[150] p-3 font-mono-strict uppercase text-zinc-200 md:p-6">
          <div className="flex items-start justify-between gap-2">
            <div className="w-40 md:w-56">
              <div className="border border-sky-400/50 bg-black/55 px-3 py-2">
                <p className="text-base font-semibold tracking-wider text-white md:text-lg">
                  Wave <span ref={set('wave')}>1 / 5</span>
                </p>
                <p className="mt-0.5 hidden text-[10px] normal-case tracking-normal text-zinc-300 md:block">Survive the enemy attack!</p>
              </div>
              <div className="mt-2 border border-red-500/40 bg-black/55 px-3 py-2">
                <p className="flex justify-between text-[10px] tracking-[0.2em]">
                  <span>Base HP</span>
                  <span ref={set('hp')}>100 / 100</span>
                </p>
                <div className="mt-1.5 h-1.5 bg-zinc-800">
                  <div ref={set('bar')} className="h-full origin-left bg-gradient-to-r from-red-600 to-red-400 transition-transform duration-300" />
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <div className="min-w-[8.5rem] border border-red-500/60 bg-black/65 px-4 py-2 text-center md:min-w-[14rem]" style={{ boxShadow: '0 0 24px rgba(255,40,20,.25)' }}>
                <p className="flex items-center justify-center gap-2 text-[10px] tracking-[0.2em] text-red-300 md:text-xs">
                  <span aria-hidden>▲</span>
                  <span ref={set('banner')}>Enemies incoming</span>
                </p>
                <p ref={set('timer')} className="text-2xl font-semibold tabular-nums text-red-400 md:text-3xl">
                  00:05
                </p>
              </div>
            </div>
            <div className="w-36 md:w-56">
              <div className="flex divide-x divide-zinc-600 border border-zinc-600 bg-black/60 text-center">
                <div className="flex-1 px-3 py-2">
                  <p className="text-[9px] tracking-[0.2em] text-zinc-400">Score</p>
                  <p ref={set('score')} className="text-lg font-semibold tabular-nums text-white md:text-2xl">
                    00000
                  </p>
                </div>
                <div className="flex-1 px-3 py-2">
                  <p className="text-[9px] tracking-[0.2em] text-zinc-400">Kills</p>
                  <p ref={set('kills')} className="text-lg font-semibold tabular-nums text-red-400 md:text-2xl">
                    0
                  </p>
                </div>
              </div>
              <p className="mt-2 flex justify-between border border-zinc-700 bg-black/50 px-3 py-1 text-[9px] tracking-[0.2em] text-zinc-400">
                <span>Enemy speed</span>
                <span ref={set('speed')} className="text-amber-400">
                  x1.0
                </span>
              </p>
            </div>
          </div>
        </div>
        {over && (
          <div data-blaster-ui className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-black/75 px-4 text-center">
            <p className="font-mono-strict text-2xl uppercase tracking-[0.35em] text-[#f0eee9] md:text-4xl">{over.win ? 'Air defence held' : 'Base overrun'}</p>
            <p className="mt-3 font-mono-strict text-xs uppercase tracking-[0.25em] text-amber-400">Final score {String(over.score).padStart(5, '0')}</p>
            <button
              type="button"
              onClick={() => setRun((n) => n + 1)}
              className="mt-6 h-11 border border-amber-400 px-6 font-mono-strict text-[11px] uppercase tracking-[0.2em] text-[#f0eee9] transition-colors hover:bg-amber-400 hover:text-zinc-950"
            >
              Fight again
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
