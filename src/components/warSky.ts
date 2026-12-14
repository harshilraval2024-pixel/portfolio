import { sound } from '../lib/blasterSound'

/* Everything that happens in the war zone's sky and on its ground: jets crossing in pairs, a bomber that
   drops bombs, a helicopter with a searchlight, missiles climbing on smoke trails, flak bursts, tracer fire,
   soldiers on parachutes, a jet being shot down, a tank firing, searchlights sweeping, and a dim red sun.
   It is all drawn here as SVG and CSS, and moved with Web Animations, so there are no image files and
   nothing runs per frame. */

const rand = (a: number, b: number) => a + Math.random() * (b - a)

const BODY = '#150f0b'
const RIM = 'rgba(232,140,88,0.62)'
let uid = 0

/* ---------- aircraft art, drawn nose to the right ---------- */

export const jetArt = () => {
  const g = `ab${uid++}`
  return `<svg width="130" height="44" viewBox="-36 0 156 44" style="overflow:visible">
  <defs><linearGradient id="${g}" x1="1" x2="0"><stop offset="0" stop-color="#fff6d0"/><stop offset=".35" stop-color="#ffa63c"/><stop offset="1" stop-color="#e2561a" stop-opacity="0"/></linearGradient></defs>
  <path d="M6 22 L-30 17 L-36 22 L-30 27Z" fill="url(#${g})"><animate attributeName="opacity" values="1;.55;1;.7;1" dur=".14s" repeatCount="indefinite"/></path>
  <g class="fire" opacity="0"><ellipse cx="-4" cy="22" rx="34" ry="9" fill="#ff6a12" opacity=".85"><animate attributeName="rx" values="34;42;30;38;34" dur=".2s" repeatCount="indefinite"/></ellipse><ellipse cx="12" cy="22" rx="16" ry="5" fill="#ffd27a"/></g>
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".8" stroke-linejoin="round">
    <path d="M10 18 L4 3 L17 3 L36 17Z"/>
    <path d="M44 25 L78 38 L90 38 L74 23Z"/>
    <path d="M4 23 L22 18.5 L64 15.5 L94 16 L108 19 L119 22 L106 24.5 L64 26 L22 26Z"/>
    <path d="M34 17 L58 14 L62 17Z"/>
  </g>
  <path d="M82 16 Q92 8.5 103 17Z" fill="#6c4a34" stroke="${RIM}" stroke-width=".7"/>
  <path d="M66 22 H98" stroke="${RIM}" stroke-width=".6" opacity=".6"/>
  <circle cx="11" cy="3" r="1.8" fill="#ff3b30"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></circle>
  <circle cx="82" cy="38" r="1.5" fill="#7dffb0"/>
</svg>`
}

export const bomberArt = () => `<svg width="230" height="70" viewBox="0 0 230 70" style="overflow:visible">
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".9" stroke-linejoin="round">
    <path d="M18 34 L6 8 L22 8 L44 30Z"/>
    <path d="M60 36 L110 36 L96 62 L80 62Z"/>
    <path d="M8 36 Q10 29 26 28 L150 26 Q190 27 222 36 Q192 46 150 46 L26 46 Q10 44 8 36Z"/>
    <path d="M150 26 Q168 14 190 24 L186 30Z"/>
    <rect x="82" y="46" width="30" height="9" rx="3"/>
    <rect x="118" y="44" width="26" height="8" rx="3"/>
  </g>
  <path d="M184 30 Q198 25 212 33 L196 36Z" fill="#6c4a34"/>
  <g stroke="${RIM}" stroke-width=".6" opacity=".7"><path d="M60 36 V46 M98 36 V46 M120 31 V40"/></g>
  <g fill="rgba(255,190,120,.75)"><circle cx="30" cy="36" r="1.4"/><circle cx="40" cy="36" r="1.4"/><circle cx="50" cy="36" r="1.4"/><circle cx="130" cy="35" r="1.4"/><circle cx="140" cy="35" r="1.4"/><circle cx="150" cy="35" r="1.4"/></g>
  <g fill="rgba(60,40,28,.55)"><ellipse cx="116" cy="50" rx="3" ry="15"><animate attributeName="ry" values="15;5;15;9;15" dur=".1s" repeatCount="indefinite"/></ellipse><ellipse cx="88" cy="50" rx="3" ry="15"><animate attributeName="ry" values="6;15;8;15;6" dur=".11s" repeatCount="indefinite"/></ellipse></g>
  <circle cx="14" cy="8" r="2" fill="#ff3b30"><animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite"/></circle>
</svg>`

export const heliArt = () => {
  const g = `hb${uid++}`
  return `<svg width="170" height="150" viewBox="0 0 170 150" style="overflow:visible">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2cc" stop-opacity=".55"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></linearGradient></defs>
  <polygon points="104,38 116,38 168,150 52,150" fill="url(#${g})" style="mix-blend-mode:screen"><animate attributeName="opacity" values=".9;.6;.9" dur="2.4s" repeatCount="indefinite"/></polygon>
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".9" stroke-linejoin="round">
    <path d="M2 14 L36 20 L36 26 L2 22Z"/>
    <path d="M30 22 L12 6 L22 5 L40 20Z"/>
    <path d="M32 20 Q40 6 74 6 L118 8 Q140 14 142 28 Q138 38 118 38 L58 38 Q36 36 32 24Z"/>
    <rect x="76" y="1" width="8" height="8"/>
    <path d="M70 38 H122 M82 38 V46 M112 38 V46 M62 47 H134" fill="none"/>
  </g>
  <path d="M112 12 Q136 14 138 28 L114 30Z" fill="#6c4a34"/>
  <ellipse cx="80" cy="1" rx="62" ry="1.8" fill="rgba(70,48,34,.8)" stroke="${RIM}" stroke-width=".5"><animate attributeName="rx" values="62;8;62;20;62" dur=".13s" repeatCount="indefinite"/></ellipse>
  <ellipse cx="6" cy="18" rx="1.6" ry="12" fill="rgba(70,48,34,.8)"><animate attributeName="ry" values="12;3;12" dur=".09s" repeatCount="indefinite"/></ellipse>
  <circle cx="14" cy="6" r="2" fill="#ff3b30"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></circle>
  <circle cx="118" cy="38" r="2.6" fill="#fff6d0"/>
</svg>`
}

export const missileArt = () => {
  const g = `mt${uid++}`
  const f = `mf${uid++}`
  return `<svg width="330" height="22" viewBox="-250 -11 330 22" style="overflow:visible">
  <defs>
    <linearGradient id="${g}" x1="1" x2="0"><stop offset="0" stop-color="#d8c8b8" stop-opacity=".65"/><stop offset=".5" stop-color="#8d7867" stop-opacity=".35"/><stop offset="1" stop-color="#6d5848" stop-opacity="0"/></linearGradient>
    <linearGradient id="${f}" x1="1" x2="0"><stop offset="0" stop-color="#fff6d0"/><stop offset=".4" stop-color="#ff9a2e"/><stop offset="1" stop-color="#e2561a" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M-4 0 L-250 -6 L-250 6Z" fill="url(#${g})"/>
  <path d="M-4 0 L-34 -5 L-46 0 L-34 5Z" fill="url(#${f})"><animate attributeName="opacity" values="1;.6;1" dur=".1s" repeatCount="indefinite"/></path>
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".7" stroke-linejoin="round">
    <path d="M-4 -3 H48 Q62 -3 72 0 Q62 3 48 3 H-4Z"/>
    <path d="M2 -3 L-8 -10 L8 -3Z M2 3 L-8 10 L8 3Z M46 -3 L40 -7 L52 -3Z M46 3 L40 7 L52 3Z"/>
  </g>
</svg>`
}

const bombArt = () => `<svg width="14" height="34" viewBox="0 0 14 34"><g fill="${BODY}" stroke="${RIM}" stroke-width=".8" stroke-linejoin="round"><path d="M7 33 Q1 26 2 14 Q3 5 7 5 Q11 5 12 14 Q13 26 7 33Z"/><path d="M0 0 H14 V8 H0Z"/><path d="M3 0 V8 M11 0 V8" stroke="${RIM}"/></g></svg>`

const chuteArt = () => `<svg width="46" height="76" viewBox="0 0 46 76" style="overflow:visible">
  <path d="M2 24 Q23 -10 44 24 Q35 19 23 24 Q11 19 2 24Z" fill="#241a13" stroke="${RIM}" stroke-width=".8"/>
  <path d="M2 24 L22 56 M23 24 L23 56 M44 24 L24 56 M12 20 L22 56 M34 20 L24 56" stroke="rgba(240,200,160,.55)" stroke-width=".6" fill="none"/>
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".7"><circle cx="23" cy="59" r="3.6"/><path d="M19 62 H27 L28 72 H18Z M18 72 L16 76 M28 72 L30 76" stroke-linecap="round"/></g>
</svg>`

export const tankArt = () => `<svg width="190" height="76" viewBox="0 0 190 76" style="overflow:visible">
  <g fill="${BODY}" stroke="${RIM}" stroke-width=".9" stroke-linejoin="round">
    <path d="M12 52 H170 Q184 52 182 62 Q176 72 162 72 H26 Q8 72 4 62 Q4 52 12 52Z"/>
    <path d="M20 52 L32 38 H152 L172 52Z"/>
    <path d="M60 38 L68 20 H122 L132 38Z"/>
    <rect class="barrel" x="126" y="25" width="64" height="5"/>
    <rect x="94" y="12" width="3" height="9"/>
  </g>
  <g fill="#241a13" stroke="${RIM}" stroke-width=".7"><circle cx="28" cy="63" r="6"/><circle cx="52" cy="65" r="5"/><circle cx="76" cy="65" r="5"/><circle cx="100" cy="65" r="5"/><circle cx="124" cy="65" r="5"/><circle cx="148" cy="65" r="5"/><circle cx="168" cy="62" r="6"/></g>
</svg>`

/* ---------- effects ---------- */

function el(layer: HTMLElement, css: string, html = '') {
  const d = document.createElement('div')
  d.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;${css}`
  d.innerHTML = html
  layer.appendChild(d)
  return d
}

function puff(layer: HTMLElement, x: number, y: number, size: number, dark = true, life = 1400) {
  const p = el(layer, `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:${dark ? 'rgba(46,34,26,.7)' : 'rgba(255,170,90,.7)'};filter:blur(${size / 5}px)`)
  p.animate(
    [
      { transform: 'scale(.3)', opacity: 0.8 },
      { transform: `translate(${rand(-14, 14)}px,${-size * 0.5}px) scale(1.5)`, opacity: 0 },
    ],
    { duration: life, easing: 'ease-out' },
  ).onfinish = () => p.remove()
}

function fireball(layer: HTMLElement, x: number, y: number, size: number) {
  const b = el(
    layer,
    `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,#fff6d0 0%,#ffb347 26%,#e2561a 52%,rgba(120,30,8,0) 72%)`,
  )
  b.animate(
    [
      { transform: 'scale(.15)', opacity: 1 },
      { transform: 'scale(1.1)', opacity: 1, offset: 0.25 },
      { transform: 'scale(1.6)', opacity: 0 },
    ],
    { duration: 900, easing: 'ease-out' },
  ).onfinish = () => b.remove()
  // a column of smoke climbing from it, and sparks thrown out
  for (let i = 0; i < 4; i++) setTimeout(() => puff(layer, x + rand(-size / 5, size / 5), y - i * size * 0.18, size * rand(0.5, 0.8), true, 2600), 120 + i * 150)
  for (let i = 0; i < 9; i++) {
    const a = rand(-Math.PI, 0)
    const d = rand(size * 0.4, size * 1.1)
    const s = el(layer, `left:${x}px;top:${y}px;width:3px;height:3px;background:#ffc46b;box-shadow:0 0 6px #ff8a2a`)
    s.animate(
      [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + d * 0.6}px)`, opacity: 0 },
      ],
      { duration: rand(700, 1300), easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).onfinish = () => s.remove()
  }
}

export type SkyHooks = {
  /** a blast bright or near enough to light the page and shake it */
  blast: (power: number) => void
  loud: () => boolean
}

/** Starts everything. Returns the function that stops it and clears the layers. */
export function startSky(back: HTMLElement, front: HTMLElement, hooks: SkyHooks) {
  const timers = new Set<number>()
  let alive = true
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      if (alive) fn()
    }, ms)
    timers.add(id)
    return id
  }
  const every = (fn: () => void, lo: number, hi: number, first = lo) => {
    const tick = () => {
      fn()
      later(tick, rand(lo, hi))
    }
    later(tick, first)
  }
  const W = () => innerWidth
  const H = () => innerHeight
  const S = () => (innerWidth < 640 ? 0.55 : innerWidth < 1100 ? 0.8 : 1)
  const horizon = () => rand(0.62, 0.8) * H()
  const boom = (v: number) => hooks.loud() && sound.boom(v)

  /** Something that crosses the sky, moving along a path of keyframes. */
  function actor(layer: HTMLElement, art: string, scale: number, dir: number) {
    const d = el(layer, 'will-change:transform;transform-origin:50% 50%', art)
    const svg = d.firstElementChild as SVGElement
    svg.style.display = 'block'
    svg.style.transform = `scale(${scale * dir},${scale})`
    svg.style.transformOrigin = '0 0'
    const r = svg.getBoundingClientRect()
    d.style.width = `${r.width}px`
    d.style.height = `${r.height}px`
    return d
  }

  function crossing(art: string, scale: number, y: number, dur: number, dir: number, bob = 0, layer = back) {
    const d = actor(layer, art, scale, dir)
    const w = d.getBoundingClientRect().width
    const x0 = dir > 0 ? -w - 60 : W() + 60
    const x1 = dir > 0 ? W() + 60 : -w - 60
    const f: Keyframe[] = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      f.push({ transform: `translate(${x0 + (x1 - x0) * u}px,${y + (bob ? Math.sin(u * 14) * bob : 0)}px) rotate(${bob ? Math.sin(u * 9) * 1.5 * dir : 0}deg)` })
    }
    const a = d.animate(f, { duration: dur, easing: 'linear' })
    a.onfinish = () => d.remove()
    return { d, w, x0, x1, a }
  }

  function dropBomb(x: number, y: number) {
    const b = el(back, '', bombArt())
    const gy = horizon()
    const t = Math.max(500, (gy - y) * 2.1)
    b.animate(
      [
        { transform: `translate(${x}px,${y}px) rotate(-8deg)` },
        { transform: `translate(${x + 40}px,${gy}px) rotate(14deg)` },
      ],
      { duration: t, easing: 'cubic-bezier(.5,0,1,.8)' },
    ).onfinish = () => {
      b.remove()
      fireball(back, x + 40, gy, rand(120, 190))
      hooks.blast(1)
    }
  }

  /* a pair of jets in formation */
  function jets() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const y = rand(0.1, 0.3) * H()
    const dur = rand(6500, 9500)
    crossing(jetArt(), S() * 0.9, y, dur, dir)
    if (Math.random() < 0.7) later(() => crossing(jetArt(), S() * 0.75, y + 34, dur, dir), 420)
  }

  /* a heavy bomber that drops bombs on the way */
  function bomber() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const y = rand(0.1, 0.22) * H()
    const dur = rand(20000, 27000)
    const { w, x0, x1 } = crossing(bomberArt(), S() * 0.85, y, dur, dir, 4)
    for (const f of [0.28, 0.4, 0.55]) {
      later(() => dropBomb(x0 + (x1 - x0) * f + w / 2, y + 50 * S()), dur * f)
    }
  }

  function heli() {
    const dir = Math.random() < 0.5 ? 1 : -1
    crossing(heliArt(), S() * 0.9, rand(0.16, 0.3) * H(), rand(24000, 32000), dir, 8)
  }

  /* a missile climbing on its smoke trail, then bursting */
  function missile() {
    const sx = rand(0.1, 0.9) * W()
    const sy = H() * 0.84
    const tilt = rand(-22, 22)
    const len = rand(0.45, 0.65) * H()
    const ex = sx + Math.sin((tilt * Math.PI) / 180) * len
    const ey = sy - Math.cos((tilt * Math.PI) / 180) * len
    const d = el(back, 'will-change:transform', missileArt())
    const rot = -90 + tilt
    const dur = rand(2200, 3200)
    d.animate(
      [
        { transform: `translate(${sx}px,${sy}px) rotate(${rot}deg) scale(${S() * 0.8})`, opacity: 1 },
        { transform: `translate(${ex}px,${ey}px) rotate(${rot}deg) scale(${S() * 0.8})`, opacity: 1, offset: 0.97 },
        { transform: `translate(${ex}px,${ey}px) rotate(${rot}deg) scale(${S() * 0.8})`, opacity: 0 },
      ],
      { duration: dur + 900, easing: 'cubic-bezier(.4,0,.9,.7)' },
    ).onfinish = () => d.remove()
    later(() => {
      flak(ex, ey, 1.3)
      boom(0.22)
    }, dur)
  }

  /* a cloud of dark smoke with a hot core, where a shell burst */
  function flak(x: number, y: number, k = 1) {
    puff(back, x, y, 70 * k, true, 2400)
    const core = el(back, `left:${x - 22 * k}px;top:${y - 22 * k}px;width:${44 * k}px;height:${44 * k}px;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,#fff3c0,#ff9a3a 45%,rgba(255,90,20,0) 70%)`)
    core.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 380, easing: 'ease-out' }).onfinish = () => core.remove()
  }

  /* tracers streaking up from the ground */
  function tracer() {
    const x = rand(0.05, 0.95) * W()
    const y = H() * 0.86
    const tilt = rand(-28, 28)
    const rad = (tilt * Math.PI) / 180
    const dist = rand(0.35, 0.7) * H()
    const t = el(back, 'width:3px;height:34px;border-radius:2px;background:linear-gradient(to top,rgba(255,200,110,0),#ffd98a);box-shadow:0 0 8px #ff9a3a;will-change:transform')
    t.animate(
      [
        { transform: `translate(${x}px,${y}px) rotate(${tilt}deg)`, opacity: 1 },
        { transform: `translate(${x + Math.sin(rad) * dist}px,${y - Math.cos(rad) * dist}px) rotate(${tilt}deg)`, opacity: 0.1 },
      ],
      { duration: rand(550, 900), easing: 'linear' },
    ).onfinish = () => t.remove()
    if (Math.random() < 0.35) later(() => flak(x + Math.sin(rad) * dist, y - Math.cos(rad) * dist, 0.8), 700)
  }

  /* soldiers drifting down on parachutes */
  function parachutes() {
    const n = Math.floor(rand(1, 4))
    for (let i = 0; i < n; i++) {
      later(() => {
        const x = rand(0.1, 0.9) * W()
        const d = el(back, 'will-change:transform', chuteArt())
        const sc = S() * rand(0.7, 1)
        const end = H() * 0.74
        const f: Keyframe[] = []
        for (let k = 0; k <= 10; k++) {
          const u = k / 10
          f.push({ transform: `translate(${x + Math.sin(u * 7) * 26 + u * 40}px,${-90 + (end + 90) * u}px) rotate(${Math.sin(u * 7 + 1) * 9}deg) scale(${sc})` })
        }
        d.animate(f, { duration: rand(24000, 32000), easing: 'linear' }).onfinish = () => d.remove()
      }, i * 1800)
    }
  }

  /* a jet is hit: it burns, trails smoke, rolls over and crashes beyond the rubble */
  function shotDown() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const y0 = rand(0.12, 0.22) * H()
    const d = actor(back, jetArt(), S() * 1.1, dir)
    const w = d.getBoundingClientRect().width
    const xa = dir > 0 ? -w - 40 : W() + 40
    const xm = W() * rand(0.3, 0.7)
    const gy = horizon()
    const xe = xm + dir * W() * 0.18
    const dur = 6200
    const split = 0.42
    const f: Keyframe[] = []
    for (let i = 0; i <= 24; i++) {
      const u = i / 24
      if (u <= split) f.push({ transform: `translate(${xa + (xm - xa) * (u / split)}px,${y0}px) rotate(0deg)`, offset: u })
      else {
        const v = (u - split) / (1 - split)
        f.push({ transform: `translate(${xm + (xe - xm) * v}px,${y0 + (gy - y0) * v * v}px) rotate(${dir * (6 + 80 * Math.pow(v, 0.7)) + dir * v * 140}deg)`, offset: u })
      }
    }
    const a = d.animate(f, { duration: dur, easing: 'linear' })
    later(() => {
      const r = d.getBoundingClientRect()
      flak(r.left + r.width * (dir > 0 ? 0.7 : 0.3), r.top + r.height / 2, 1.1)
      boom(0.3)
      ;(d.querySelector('.fire') as SVGElement | null)?.setAttribute('opacity', '1')
      const trail = window.setInterval(() => {
        if (!alive) return window.clearInterval(trail)
        const rr = d.getBoundingClientRect()
        puff(back, rr.left + rr.width / 2, rr.top + rr.height / 2, rand(26, 46), true, 2200)
        puff(back, rr.left + rr.width / 2, rr.top + rr.height / 2, rand(14, 24), false, 500)
      }, 110)
      timers.add(trail)
      a.onfinish = () => {
        window.clearInterval(trail)
        d.remove()
        fireball(back, xe, gy, 240)
        hooks.blast(1.8)
        boom(0.8)
      }
    }, dur * split)
  }

  /* a tank on the ground that fires at the horizon */
  let tank: HTMLElement | null = null
  function placeTank() {
    const sc = S() * 0.85
    tank = el(front, 'will-change:transform', tankArt())
    const svg = tank.firstElementChild as SVGElement
    svg.style.display = 'block'
    svg.style.transformOrigin = '0 0'
    svg.style.transform = `scale(${-sc},${sc})`
    tank.style.width = `${190 * sc}px`
    tank.style.height = `${76 * sc}px`
    tank.style.transform = `translate(${W() * 0.86}px,${H() - 76 * sc - 4}px)`
    tank.style.left = '0'
    tank.style.top = '0'
  }
  function tankFire() {
    if (!tank) return
    const r = tank.getBoundingClientRect()
    const mx = r.left + 2
    const my = r.top + r.height * 0.36
    const barrel = tank.querySelector('.barrel') as SVGElement | null
    barrel?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-14px)', offset: 0.15 }, { transform: 'translateX(0)' }], { duration: 700, easing: 'ease-out' })
    tank.animate([{ transform: tank.style.transform }, { transform: `${tank.style.transform} translateX(5px)`, offset: 0.12 }, { transform: tank.style.transform }], { duration: 500 })
    const muzzle = el(front, `left:${mx - 40}px;top:${my - 40}px;width:80px;height:80px;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,#fff8dc,#ffb347 35%,rgba(255,120,30,0) 70%)`)
    muzzle.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => muzzle.remove()
    puff(front, mx - 20, my - 8, 70, true, 1800)
    boom(0.5)
    hooks.blast(0.5)
    const tx = rand(0.1, 0.55) * W()
    const ty = horizon()
    const dist = Math.hypot(tx - mx, ty - my)
    const t = Math.max(450, dist * 0.9)
    const shell = el(back, 'width:26px;height:3px;border-radius:2px;background:linear-gradient(to left,rgba(255,220,140,0),#fff0b0);box-shadow:0 0 8px #ffb347')
    const ang = (Math.atan2(ty - my, tx - mx) * 180) / Math.PI
    shell.animate(
      [
        { transform: `translate(${mx}px,${my}px) rotate(${ang}deg)`, opacity: 1 },
        { transform: `translate(${tx}px,${ty}px) rotate(${ang}deg)`, opacity: 1 },
      ],
      { duration: t, easing: 'linear' },
    ).onfinish = () => {
      shell.remove()
      fireball(back, tx, ty, rand(120, 200))
      hooks.blast(0.9)
      boom(0.45)
    }
  }

  /* the steady parts: a dim red sun, and searchlights sweeping the smoke */
  el(back, `left:${W() * 0.74}px;top:${H() * 0.12}px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(255,120,60,.75),rgba(255,90,30,.25) 55%,rgba(255,90,30,0) 72%);filter:blur(2px)`)
  for (const [x, dur, from] of [[0.18, 7600, -34], [0.5, 9800, 26], [0.82, 8600, -20]] as const) {
    const lamp = el(
      back,
      `left:${W() * x - 70}px;top:${H() * 0.9 - H() * 0.9}px;width:140px;height:${H() * 0.92}px;bottom:0;top:auto;transform-origin:50% 100%;mix-blend-mode:screen;background:linear-gradient(to top,rgba(255,236,190,.34),rgba(255,236,190,0));clip-path:polygon(47% 100%,53% 100%,100% 0,0 0)`,
    )
    lamp.style.top = 'auto'
    lamp.style.bottom = '0'
    lamp.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${-from}deg)` }], { duration: dur, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' })
  }
  placeTank()

  /* the schedule */
  later(jets, 1400)
  later(missile, 2600)
  later(heli, 5200)
  later(parachutes, 8000)
  later(bomber, 9000)
  every(jets, 9000, 15000, 14000)
  every(missile, 5000, 9000, 7000)
  every(tracer, 260, 800, 600)
  every(tankFire, 8000, 14000, 4200)
  every(bomber, 24000, 34000, 28000)
  every(heli, 26000, 38000, 21000)
  every(parachutes, 22000, 34000, 30000)
  every(shotDown, 32000, 48000, 12000)
  every(
    () => {
      flak(rand(0.1, 0.9) * W(), rand(0.08, 0.4) * H(), rand(0.7, 1.3))
      boom(0.1)
    },
    1800,
    4200,
    1200,
  )
  const resize = () => tank && ((tank.style.transform = `translate(${W() * 0.86}px,${H() - 76 * S() * 0.85 - 4}px)`), undefined)
  addEventListener('resize', resize)

  return () => {
    alive = false
    removeEventListener('resize', resize)
    timers.forEach((id) => {
      clearTimeout(id)
      clearInterval(id)
    })
    timers.clear()
    back.replaceChildren()
    front.replaceChildren()
  }
}

