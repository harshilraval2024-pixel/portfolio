import { AnimatePresence, motion } from 'framer-motion'
import { ChevronUp, Crosshair, Hand, RotateCcw, Swords, X, SlidersHorizontal, Volume2, VolumeX, Volume1 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import { clearHeap, isSmall, topple, tumble } from '../lib/bodyFall'
import { audio, mix, sound, type GunKey } from '../lib/blasterSound'
import type { Gun3D } from '../lib/gun3d'
import { GUNS } from './guns'
import { WarZone } from './WarZone'

/* Blaster mode: a gun sits at the bottom centre and turns to follow the pointer.
   Pick a gun and how it fires (single, burst or hold-to-spray). A shot throws a spark and a mark where it
   lands, and the piece of content it hits is knocked back and spun by where it was struck, then falls under
   gravity: small pieces tumble, bounce and settle on whatever has already fallen, large blocks topple. They
   stay down until "Revive". Sound is synthesised, with no audio files.
   Reactions use Web Animations with `composite: 'add'` on `transform`, so they sit on top of
   whatever the page already does to an element and never overwrite it. */

const PIECES =
  'main h1 .k-ch, main h2, main h3, main h4, main p, main li, main a, main button, main dt, main dd, main label, main img, main canvas, main span'
const COPPER = '#d98255'
const PALE = '#f0eee9'

const MODES = { single: 'Single', burst: 'Burst', auto: 'Auto' } as const
type Mode = keyof typeof MODES

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)
/** Read by the sound calls that fire after a delay. */
let loudOn = true

/* ---------- finding and moving content ---------- */

/** What got hit: the smallest piece of content under the point. */
function target(x: number, y: number): HTMLElement | null {
  let best: HTMLElement | null = null
  let area = Infinity
  for (const el of document.elementsFromPoint(x, y)) {
    if (!(el instanceof HTMLElement) || el.closest('[data-blaster-ui]')) continue
    const piece = el.matches(PIECES) ? el : el.closest<HTMLElement>(PIECES)
    if (!piece) continue
    const r = piece.getBoundingClientRect()
    if (r.width * r.height < area) {
      best = piece
      area = r.width * r.height
    }
  }
  return best
}

const downed = new WeakSet<HTMLElement>()
/** Transforms do nothing to an inline box, so give it a box for as long as it moves. Returns the undo. */
function solid(el: HTMLElement) {
  if (getComputedStyle(el).display !== 'inline') return () => {}
  el.style.display = 'inline-block'
  // a piece lying on the floor keeps its box, even if a stray shot jolts it again
  return () => downed.has(el) || el.style.removeProperty('display')
}

/** A short stagger: knocked away from the gun and tilted where it was struck. */
function flinch(el: HTMLElement, fromX: number, fromY: number, hitX: number, hitY: number, power: number) {
  const r = el.getBoundingClientRect()
  const away = Math.atan2(r.top + r.height / 2 - fromY, r.left + r.width / 2 - fromX)
  const size = Math.max(r.width, r.height)
  const kick = clamp(260 / (size + 40), 0.18, 1) * 18 * power
  const offY = (hitY - (r.top + r.height / 2)) / (r.height / 2 || 1)
  const offX = (hitX - (r.left + r.width / 2)) / (r.width / 2 || 1)
  const turn = clamp((offX * 0.6 - offY * 0.4) * 6 * power, -9, 9) * Math.min(1, 160 / size + 0.25)
  const dx = Math.cos(away) * kick
  const dy = Math.sin(away) * kick
  const undo = solid(el)
  const a = el.animate(
    [
      { transform: 'translate(0,0) rotate(0deg) scale(1,1)' },
      { transform: `translate(${dx}px,${dy}px) rotate(${turn}deg) scale(1.05,.94)`, offset: 0.16 },
      { transform: `translate(${-dx * 0.35}px,${-dy * 0.35}px) rotate(${-turn * 0.5}deg) scale(.99,1.01)`, offset: 0.5 },
      { transform: `translate(${dx * 0.1}px,${dy * 0.1}px) rotate(${turn * 0.15}deg)`, offset: 0.78 },
      { transform: 'translate(0,0) rotate(0deg) scale(1,1)' },
    ],
    { duration: 520, easing: 'ease-out', composite: 'add' },
  )
  a.onfinish = undo
}

function neighbours(x: number, y: number, skip: HTMLElement | null, fromX: number, fromY: number) {
  let n = 0
  for (const el of document.querySelectorAll<HTMLElement>(PIECES)) {
    if (el === skip || el.contains(skip) || skip?.contains(el) || downed.has(el)) continue
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || r.width > 420 || r.height > 220) continue
    const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y)
    if (d > 100) continue
    flinch(el, fromX, fromY, x, y, 0.4 * (1 - d / 100))
    if (++n >= 8) break
  }
}

type Fell = { anim: Animation; undo: () => void }

/** Knocks a piece down. Small pieces tumble; large blocks topple; very large ones just flinch (returns null). */
function fell(el: HTMLElement, shot: { fromX: number; fromY: number; hitX: number; hitY: number; power: number }): Fell | null {
  const undo = solid(el)
  const r = el.getBoundingClientRect()
  const f = isSmall(r) ? tumble(r, shot) : topple(r, shot.fromX)
  if (!f) {
    undo()
    return null
  }
  downed.add(el)
  const anim = el.animate(f.frames, { duration: f.total, easing: 'linear', composite: 'add', fill: 'forwards' })
  const size = Math.max(r.width, r.height)
  f.hits.forEach((h, i) =>
    window.setTimeout(() => {
      if (!loudOn) return
      const v = clamp(h.speed / 1400, 0.3, 1.2)
      if (i === 0) sound.thud(size * v)
      else sound.bounce(size * v)
    }, h.t),
  )
  return { anim, undo }
}

/* ---------- effects ---------- */

function layerEl(layer: HTMLElement, x: number, y: number, css: string) {
  const d = document.createElement('div')
  d.style.cssText = `position:fixed;left:${x}px;top:${y}px;pointer-events:none;${css}`
  layer.appendChild(d)
  return d
}

function impact(layer: HTMLElement, x: number, y: number, ang: number, ink: string) {
  const hole = layerEl(layer, x, y, `width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:#0b0c0d;box-shadow:0 0 0 2px ${COPPER}`)
  hole.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 3600, fill: 'forwards' }).onfinish = () => hole.remove()
  const ring = layerEl(layer, x, y, `width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2px solid ${PALE}`)
  ring.animate([{ transform: 'scale(.3)', opacity: 0.9 }, { transform: 'scale(2.3)', opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ring.remove()
  const puff = layerEl(layer, x, y, 'width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(150,140,130,.5);filter:blur(6px)')
  puff.animate([{ transform: 'scale(.3)', opacity: 0.8 }, { transform: 'scale(1.7) translateY(-12px)', opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' }).onfinish = () => puff.remove()
  // sparks, and chips of the piece itself flying off along the bullet's path
  for (let i = 0; i < 6; i++) {
    const a = ang + rand(-0.7, 0.7)
    const d = rand(24, 56)
    const s = layerEl(layer, x, y, `width:5px;height:5px;margin:-2px 0 0 -2px;background:${i % 2 ? COPPER : PALE}`)
    s.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 16}px) rotate(${rand(0, 360)}deg)`, opacity: 0 },
      ],
      { duration: rand(380, 620), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' },
    ).onfinish = () => s.remove()
  }
  for (let i = 0; i < 6; i++) {
    const a = ang + rand(-0.5, 0.5)
    const d = rand(18, 70)
    const sz = rand(3, 7)
    const c = layerEl(layer, x, y, `width:${sz}px;height:${sz * rand(0.5, 1.2)}px;background:${ink}`)
    c.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px) rotate(${rand(-200, 200)}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${Math.cos(a) * d * 1.3}px,${Math.sin(a) * d + 70}px) rotate(${rand(-360, 360)}deg)`, opacity: 0 },
      ],
      { duration: rand(550, 900), easing: 'ease-in', fill: 'forwards' },
    ).onfinish = () => c.remove()
  }
}

/** A brass casing thrown out of the gun, bouncing once on the floor. */
/** Everything the muzzle gives off: a soft spill of light on the page, drifting smoke, a few hot sparks and a wisp of smoke from the barrel. */
function muzzleFx(x: number, y: number, a: number, quiet = false) {
  const add = (css: string) => {
    const d = document.createElement('div')
    d.style.cssText = `position:fixed;left:${x}px;top:${y}px;pointer-events:none;z-index:70;${css}`
    document.body.appendChild(d)
    return d
  }
  // suppressed: no flash and no sparks, only a faint wisp leaving the end of the suppressor
  if (quiet) {
    const w = add('width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(190,182,174,.22);filter:blur(6px)')
    w.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { opacity: 0.35, offset: 0.25 }, { transform: `translate(${Math.cos(a) * 18}px,${Math.sin(a) * 18 - 40}px) scale(2.2)`, opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => w.remove()
    return
  }
  // light spilling onto the page: it swells and fades along one smooth curve
  const spill = add('width:260px;height:260px;margin:-130px 0 0 -130px;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,rgba(255,196,120,.55),rgba(255,130,60,.22) 38%,rgba(255,110,40,0) 70%)')
  spill.animate([{ transform: 'scale(.45)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.18 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => spill.remove()
  // smoke, three puffs of different sizes that thin out as they rise
  for (let i = 0; i < 3; i++) {
    const r = rand(13, 22)
    const s = add(`width:${r * 2}px;height:${r * 2}px;margin:${-r}px 0 0 ${-r}px;border-radius:50%;background:rgba(196,186,176,.42);filter:blur(7px)`)
    const along = rand(18, 54)
    s.animate(
      [
        { transform: 'translate(0,0) scale(.35)', opacity: 0 },
        { transform: `translate(${Math.cos(a) * along * 0.5}px,${Math.sin(a) * along * 0.5 - 6}px) scale(1)`, opacity: 0.55, offset: 0.2 },
        { transform: `translate(${Math.cos(a) * along + rand(-8, 8)}px,${Math.sin(a) * along - rand(34, 70)}px) scale(${rand(2, 2.8)})`, opacity: 0 },
      ],
      { duration: rand(1000, 1500), delay: i * 70, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'backwards' },
    ).onfinish = () => s.remove()
  }
  // sparks: thrown forward in a narrow cone, arcing down as they cool
  for (let i = 0; i < 9; i++) {
    const sp = add(`width:${rand(2, 3.4)}px;height:${rand(2, 3.4)}px;margin:-1px 0 0 -1px;border-radius:50%;background:${i % 3 ? '#ffb768' : '#fff1cf'};box-shadow:0 0 5px 1px rgba(255,150,70,.85)`)
    const ang = a + rand(-0.55, 0.55)
    const v = rand(110, 270)
    const t = rand(0.35, 0.6)
    const dx = Math.cos(ang) * v * t
    const dy = Math.sin(ang) * v * t
    sp.animate(
      [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${dx * 0.7}px,${dy * 0.7 + 4}px)`, opacity: 0.9, offset: 0.55 },
        { transform: `translate(${dx}px,${dy + 22}px) scale(.4)`, opacity: 0 },
      ],
      { duration: t * 1000, easing: 'ease-out' },
    ).onfinish = () => sp.remove()
  }
  // the wisp that keeps curling off the barrel a moment later
  window.setTimeout(() => {
    const w = add('width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(190,182,174,.3);filter:blur(6px)')
    w.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { opacity: 0.5, offset: 0.25 }, { transform: `translate(${rand(-10, 10)}px,-64px) scale(2.6)`, opacity: 0 }], { duration: 1700, easing: 'ease-out' }).onfinish = () => w.remove()
  }, 260)
}

function ejectCasing(x: number, y: number, up: number, back: number) {
  const el = document.createElement('div')
  el.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:9px;height:4px;background:linear-gradient(#f7d885,#a87420);border:1px solid #5a3b08;pointer-events:none;z-index:70`
  document.body.appendChild(el)
  let vx = Math.cos(up) * rand(120, 200) + back * rand(40, 90)
  let vy = Math.sin(up) * rand(160, 260)
  let cx = 0
  let cy = 0
  let rot = 0
  const frames: Keyframe[] = []
  const floor = innerHeight - 6 - y
  let bounced = false
  for (let t = 0; t < 1.1; t += 1 / 60) {
    vy += 1800 / 60
    cx += vx / 60
    cy += vy / 60
    rot += 14
    if (cy > floor) {
      cy = floor
      if (!bounced) {
        bounced = true
        vy = -vy * 0.35
        vx *= 0.5
      } else {
        vy = 0
        vx = 0
      }
    }
    frames.push({ transform: `translate(${cx}px,${cy}px) rotate(${rot}deg)`, opacity: t > 0.9 ? 1 - (t - 0.9) * 5 : 1 })
  }
  el.animate(frames, { duration: 1100, easing: 'linear' }).onfinish = () => el.remove()
}

/** A short jolt of the page content, like a nearby blast or a heavy recoil. */
function shake(power: number, ms: number) {
  const main = document.querySelector<HTMLElement>(document.documentElement.classList.contains('war-zone-on') ? '#war-arena > div' : 'main')
  if (!main) return
  // a slow, damped sway that settles by itself, instead of quick random jumps
  const dir = Math.random() < 0.5 ? -1 : 1
  const f: Keyframe[] = [{ transform: 'translate(0,0)', offset: 0 }]
  const steps = 5
  for (let i = 1; i <= steps; i++) {
    const k = power * 0.16 * Math.pow(0.5, i - 1) * (i % 2 ? 1 : -1) * dir
    f.push({ transform: `translate(${k}px,${k * 0.6}px)`, offset: i / (steps + 1) })
  }
  f.push({ transform: 'translate(0,0)', offset: 1 })
  main.animate(f, { duration: Math.max(ms * 2.4, 800), easing: 'ease-in-out', composite: 'add' })
}

const chip =
  'h-9 border px-2 font-mono-strict text-[10px] uppercase tracking-[0.12em] transition-colors border-zinc-300 hover:border-amber-400 aria-pressed:border-amber-400 aria-pressed:bg-amber-400 aria-pressed:text-zinc-950 dark:border-zinc-700'

export function Blaster() {
  const [armed, setArmed] = useState(false)
  const gun: GunKey = 'arc'
  const [mode, setMode] = useState<Mode>('single')
  const [loud, setLoud] = useState(true)
  const [quiet, setQuiet] = useState(false)
  const [down, setDown] = useState(0)
  const [zone, setZone] = useState(false)
  const [open, setOpen] = useState(false)
  const [, redraw] = useState(0)
  const { theme, toggleTheme } = useTheme()
  const wasLight = useRef(false)
  const host = useRef<HTMLDivElement>(null)
  const rig = useRef<Gun3D | null>(null)
  const layer = useRef<HTMLDivElement>(null)
  // handlers read these, so changing a setting never re-attaches them
  const cfg = useRef({ gun, mode, loud, quiet })
  const inZone = useRef(false)
  const zoneOnly = useRef(false) // the popup was opened straight from the home page, so closing it puts the gun away too
  const dead = useRef(new Map<HTMLElement, Fell>())
  useEffect(() => {
    cfg.current = { gun, mode, loud, quiet }
    loudOn = loud
    mix.loud = loud
    rig.current?.setSilencer(quiet)
  }, [gun, mode, loud, quiet])
  useEffect(() => {
    const r = () => redraw((n) => n + 1)
    addEventListener('resize', r)
    return () => removeEventListener('resize', r)
  }, [])

  /** Fallen content stays down, even after the gun is holstered, until the visitor asks for it back. */
  const revive = () => {
    for (const [el, f] of dead.current) {
      f.anim.reverse()
      f.anim.onfinish = () => {
        f.anim.cancel()
        downed.delete(el)
        f.undo()
      }
    }
    if (dead.current.size && cfg.current.loud) sound.revive()
    dead.current.clear()
    clearHeap()
    setDown(0)
  }

  // the war zone is dark, so a light page goes dark while the gun is out, and comes back when it is holstered
  useEffect(() => {
    if (zone && theme === 'light') {
      wasLight.current = true
      toggleTheme()
    } else if (!zone && wasLight.current && theme === 'dark') {
      wasLight.current = false
      toggleTheme()
    }
  }, [zone, theme, toggleTheme])

  useEffect(() => {
    inZone.current = zone
    const html = document.documentElement
    html.classList.toggle('war-zone-on', zone)
    html.style.overflow = zone ? 'hidden' : '' // the game is a popup: the page behind it stays put
    return () => {
      html.classList.remove('war-zone-on')
      html.style.removeProperty('overflow')
    }
  }, [zone])

  useEffect(() => {
    document.documentElement.classList.toggle('blaster-on', armed)
    if (!armed) return
    const root = layer.current!
    let aim = { x: innerWidth * 0.6, y: innerHeight * 0.3 }
    let tap: { id: number; x: number; y: number; moved: boolean } | null = null
    let last = 0
    let spraying = 0
    let hold = 0
    let queued = 0

    /** Turns the 3D gun towards the aim. Returns where the muzzle and the ejection port are on the screen. */
    const point = (snap = false) => {
      const g = rig.current
      if (!g) {
        const p = { x: innerWidth / 2, y: innerHeight - 120 }
        return { a: Math.atan2(aim.y - p.y, aim.x - p.x), flip: aim.x < p.x, p, muzzle: p, eject: null as { x: number; y: number } | null }
      }
      g.aim(aim.x, aim.y, snap)
      const muzzle = g.muzzle()
      const a = Math.atan2(aim.y - muzzle.y, aim.x - muzzle.x)
      return { a, flip: aim.x < g.pivot().x, p: g.pivot(), muzzle, eject: g.eject() as { x: number; y: number } | null }
    }

    function shoot(x: number, y: number, fromX: number, fromY: number, power: number) {
      // a hostile in the arena takes the shot before anything else on the page
      const foe = document.elementsFromPoint(x, y).find((n) => n.hasAttribute('data-war-target')) as HTMLElement | undefined
      if (foe) {
        impact(root, x, y, Math.atan2(y - fromY, x - fromX), COPPER)
        if (cfg.current.loud && !cfg.current.quiet) sound.hit()
        window.dispatchEvent(new CustomEvent('war:hit', { detail: { el: foe, x, y, power, loud: cfg.current.loud } }))
        return
      }
      // inside the popup the page is covered, so a shot that misses every machine only leaves a mark
      if (inZone.current) {
        impact(root, x, y, Math.atan2(y - fromY, x - fromX), COPPER)
        return
      }
      const el = target(x, y)
      const ang = Math.atan2(y - fromY, x - fromX)
      impact(root, x, y, ang, el ? getComputedStyle(el).color : COPPER)
      if (!el) return
      if (cfg.current.loud && !cfg.current.quiet) sound.hit()
      if (dead.current.has(el)) {
        flinch(el, fromX, fromY, x, y, 0.8)
        return
      }
      const f = fell(el, { fromX, fromY, hitX: x, hitY: y, power })
      if (f) {
        dead.current.set(el, f)
        setDown(dead.current.size)
      } else flinch(el, fromX, fromY, x, y, 1.4)
      neighbours(x, y, el, fromX, fromY)
    }


    function fire() {
      const spec = GUNS[cfg.current.gun]
      const { a, muzzle: m, eject } = point()
      last = performance.now()
      const q = cfg.current.quiet
      rig.current?.recoil(spec.kick * (q ? 0.45 : 1), spec.rise * (q ? 0.5 : 1))
      muzzleFx(m.x, m.y, a, q)
      // brass out of the ejection port (a pump gun throws it as it is racked)
      if (eject) {
        const up = a - Math.PI / 2 + rand(-0.4, 0.4)
        window.setTimeout(() => ejectCasing(eject.x, eject.y, up, -Math.cos(a)), 0)
      }
      if (cfg.current.loud) (q ? sound.shotQuiet() : sound.shot(cfg.current.gun))
      if (spec.kick > 15 && !q) shake(spec.kick / 3, 360)
      const dist = Math.hypot(aim.x - m.x, aim.y - m.y)
      for (let i = 0; i < spec.pellets; i++) {
        const spread = spec.spread * Math.min(1, dist / 500)
        const x = aim.x + rand(-1, 1) * spread
        const y = aim.y + rand(-1, 1) * spread
        const len = Math.hypot(x - m.x, y - m.y)
        const ang = Math.atan2(y - m.y, x - m.x)
        const t = document.createElement('div')
        t.style.cssText = `position:fixed;left:${m.x}px;top:${m.y}px;width:${len}px;height:2px;margin-top:-1px;background:linear-gradient(90deg,rgba(217,130,85,0),rgba(217,130,85,.85) 60%,#fff3d8);box-shadow:${q ? 'none' : '0 0 7px rgba(255,160,80,.8)'};opacity:${q ? 0.4 : 1};transform-origin:0 50%;pointer-events:none;z-index:70`
        document.body.appendChild(t)
        t.animate(
          [
            { transform: `rotate(${ang}rad) scaleX(0)`, opacity: 1 },
            { transform: `rotate(${ang}rad) scaleX(1)`, opacity: 1, offset: 0.4 },
            { transform: `rotate(${ang}rad) scaleX(1)`, opacity: 0 },
          ],
          { duration: 190, easing: 'ease-out', fill: 'forwards' },
        ).onfinish = () => t.remove()
        shoot(x, y, m.x, m.y, spec.power * (spec.pellets > 1 ? 0.85 : 1))
      }
    }

    /** One pull of the trigger, shaped by the fire mode. */
    /** `auto` is Ctrl: holding it while pulling the trigger sprays, whatever mode is picked. */
    function pull(auto = false) {
      const spec = GUNS[cfg.current.gun]
      const m = auto ? 'auto' : cfg.current.mode
      if (m === 'single') {
        if (performance.now() - last >= spec.rate * 0.9) fire()
      } else if (m === 'burst') {
        if (queued) return
        const gap = Math.max(spec.rate, 80)
        for (let i = 0; i < 3; i++) {
          queued++
          window.setTimeout(() => {
            fire()
            queued--
          }, i * gap)
        }
      } else if (!spraying) {
        fire()
        spraying = window.setInterval(fire, spec.rate)
      }
    }
    const release = () => {
      window.clearInterval(spraying)
      window.clearTimeout(hold)
      spraying = 0
    }

    const onUI = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.('[data-blaster-ui]')
    const down = (e: PointerEvent) => {
      if (onUI(e)) return
      e.preventDefault()
      e.stopPropagation()
      aim = { x: e.clientX, y: e.clientY }
      point(true)
      if (e.pointerType === 'touch') {
        tap = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
        // holding a finger down sprays in auto mode; anything else waits for the lift
        if (cfg.current.mode === 'auto') hold = window.setTimeout(() => !tap?.moved && pull(), 160)
      } else pull(e.ctrlKey)
    }
    const move = (e: PointerEvent) => {
      aim = { x: e.clientX, y: e.clientY }
      point()
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) {
        tap.moved = true // a swipe is a scroll
        release()
      }
    }
    const up = (e: PointerEvent) => {
      const sprayed = !!spraying
      release()
      if (e.type === 'pointerup' && tap && tap.id === e.pointerId && !tap.moved && !sprayed) pull()
      tap = null
    }
    const swallow = (e: MouseEvent) => {
      if (onUI(e)) return
      e.preventDefault()
      e.stopPropagation()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (inZone.current) {
        setZone(false)
        if (zoneOnly.current) setArmed(false)
        zoneOnly.current = false
      } else setArmed(false)
    }

    const onSize = () => point()
    let gone = false
    // the 3D engine is only fetched when the gun is first taken out
    void import('../lib/gun3d').then(({ createGun3D }) => {
      if (gone || !host.current) return
      rig.current = createGun3D(host.current)
      point(true)
    })
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    window.addEventListener('click', swallow, true)
    window.addEventListener('keydown', key)
    window.addEventListener('resize', onSize)
    return () => {
      gone = true
      rig.current?.dispose()
      rig.current = null
      release()
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
      window.removeEventListener('click', swallow, true)
      window.removeEventListener('keydown', key)
      window.removeEventListener('resize', onSize)
      document.documentElement.classList.remove('blaster-on')
    }
  }, [armed])

  const enter = () => {
    if (loud) audio()
    zoneOnly.current = !armed
    setArmed(true)
    setZone(true)
  }
  const leave = () => {
    setZone(false)
    setOpen(false)
    if (zoneOnly.current) setArmed(false)
    zoneOnly.current = false
  }

  const boxBtn =
    'inline-flex h-11 items-center gap-2.5 px-4 font-mono-strict text-[11px] uppercase tracking-[0.14em] transition-colors hover:bg-amber-400 hover:text-zinc-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-400 max-sm:h-9 max-sm:gap-2 max-sm:px-3 max-sm:text-[10px] max-sm:tracking-[0.1em]'
  return (
    <>
      <WarZone active={zone} dark={theme === 'dark'} loud={loud} backdrop={false} />
      {/* marks live in page coordinates, so they scroll with the content */}
      <div ref={layer} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[63] h-0 w-0" />
      {armed && (
        <div
          ref={host}
          aria-hidden
          className="pointer-events-none fixed -bottom-5 left-1/2 z-[65] max-sm:bottom-[5.5rem] h-[212px] w-[340px] origin-bottom -translate-x-1/2 scale-[0.8] sm:scale-100"
        />
      )}
      {/* one control: the main button arms or holsters, the sliders button opens the settings, and Revive appears when something is down */}
      <div
        data-blaster-ui
        className={`fixed bottom-4 left-4 z-[66] flex flex-col border border-amber-400 bg-zinc-50 text-zinc-900 md:bottom-[5.25rem] motion-reduce:hidden dark:bg-zinc-950 dark:text-zinc-100 ${
          armed ? 'w-[min(17rem,calc(100vw-2rem))] max-sm:w-[12.5rem]' : ''
        }`}
      >
        <AnimatePresence initial={false}>
          {armed && open && (
            <motion.div
              id="blaster-settings"
              role="group"
              aria-label="Blaster settings"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="border-b border-zinc-200 p-3 dark:border-zinc-800">
                <p className="font-mono-strict text-[10px] uppercase tracking-[0.14em]">Fire mode</p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(Object.keys(MODES) as Mode[]).map((k) => (
                    <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={chip}>
                      {MODES[k]}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 font-mono-strict text-[9px] uppercase tracking-[0.1em] text-zinc-500">
                  {mode === 'single' ? 'One shot per tap' : mode === 'burst' ? 'Three shots per tap' : 'Hold to keep firing'} · hold Ctrl for auto
                </p>
                <button type="button" aria-pressed={quiet} onClick={() => setQuiet((v) => !v)} className={`${chip} mt-3 inline-flex w-full items-center justify-center gap-2`}>
                  <Volume1 className="h-4 w-4" aria-hidden />
                  Silencer {quiet ? 'on' : 'off'}
                </button>
                <button type="button" aria-pressed={loud} onClick={() => setLoud((v) => !v)} className={`${chip} mt-1.5 inline-flex w-full items-center justify-center gap-2`}>
                  {loud ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
                  Sound {loud ? 'on' : 'off'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex">
          <button
            type="button"
            aria-pressed={armed}
            onClick={() => {
              if (zone) return leave()
              if (!armed && loud) audio() // sound may only start after a tap, so wake it now
              if (armed) setOpen(false)
              setArmed((v) => !v)
            }}
            className={`${boxBtn} flex-1`}
          >
            {zone ? <X className="h-4 w-4 shrink-0" aria-hidden /> : armed ? <Hand className="h-4 w-4 shrink-0" aria-hidden /> : <Crosshair className="h-4 w-4 shrink-0" aria-hidden />}
            <span className="leading-none">{zone ? 'Exit war zone' : armed ? 'Holster' : 'Blaster'}</span>
          </button>
          {down > 0 && !zone && (
            <button type="button" onClick={revive} aria-label={`Revive ${down} fallen`} className={`${boxBtn} min-w-[3.75rem] justify-center gap-2 border-l border-amber-400/40 px-3 max-sm:min-w-[3rem] max-sm:px-2`}>
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-[1ch] text-center tabular-nums leading-none">{down}</span>
            </button>
          )}
          {armed && (
            <button
              type="button"
              aria-label={open ? 'Hide blaster settings' : 'Show blaster settings'}
              aria-expanded={open}
              aria-controls="blaster-settings"
              onClick={() => setOpen((v) => !v)}
              className={`${boxBtn} w-14 shrink-0 justify-center gap-1.5 border-l border-amber-400/40 px-0 max-sm:w-11 max-sm:px-0`}
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden />
              <ChevronUp className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
            </button>
          )}
        </div>
        {armed && !zone && (
          <button type="button" onClick={enter} className={`${boxBtn} w-full border-t border-amber-400/40`}>
            <Swords className="h-4 w-4 shrink-0" aria-hidden />
            <span className="leading-none">Bored? Enter war zone</span>
          </button>
        )}
      </div>
    </>
  )
}
