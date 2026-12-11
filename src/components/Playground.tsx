import { Orbit, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/* Two toys on one tiny physics loop:
   - headline letters can be thrown any time and then drift weightlessly, bumping others loose;
   - "Float" switches gravity off for the page, until "Put it back"; it keeps going as you scroll.
   Pieces are moved with the `translate` and `rotate` properties only, so layout never changes. */

type Body = {
  el: HTMLElement
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** where the piece sits at rest, measured as if the page were still scrolled to `startScroll` */
  home: DOMRect
  mode: 'float' | 'spring' | 'held'
  /** thrown by the visitor: only these knock letters loose, so one throw can't unravel the whole heading */
  thrown?: boolean
}

const PIECES =
  'main h1 .k-ch, main h2, main h3, main h4, main p, main li, main a, main button, main dt, main dd, main label, main img, main canvas, #top > div:last-child > span'

/* Space: almost no drag, and nothing ever quite stops. */
const DRIFT = 22
const KNOCK = 160

const centre = (b: Body) => ({ x: b.home.left + b.home.width / 2 + b.x, y: b.home.top + b.home.height / 2 + b.y })
const radius = (b: Body) => (b.home.width + b.home.height) / 5

/** Letters may tumble freely; a wide line of text only tilts, or it would end up standing on its side. */
const spin = (b: Body) => Math.min(1, 70 / b.home.width)

export function Playground() {
  const [loose, setLoose] = useState(false)
  const engine = useRef<{ float: () => void; restore: () => void } | null>(null)

  useEffect(() => {
    const bodies = new Map<HTMLElement, Body>()
    let frame = 0
    let last = 0
    let weightless = false
    let startScroll = 0
    let held: { body: Body; id: number; px: number; py: number; t: number; moved: number } | null = null
    let swallowClick = false
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const heading = () => document.querySelector<HTMLElement>('#top h1')
    const adrift = () => weightless || Array.from(bodies.values()).some((b) => b.mode === 'float')

    function adopt(el: HTMLElement) {
      let b = bodies.get(el)
      if (!b) {
        const r = el.getBoundingClientRect()
        const home = new DOMRect(r.x, r.y + window.scrollY - startScroll, r.width, r.height)
        b = { el, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, home, mode: 'spring' }
        bodies.set(el, b)
        if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block'
        el.style.transition = 'none'
        // while the whole page floats, a vertical swipe on a phone must still scroll it
        el.style.touchAction = weightless ? 'pan-y' : 'none'
        el.style.cursor = 'grab'
        el.style.willChange = 'translate, rotate'
      }
      return b
    }

    function release(b: Body) {
      for (const p of ['translate', 'rotate', 'transition', 'touch-action', 'cursor', 'will-change', 'display']) {
        b.el.style.removeProperty(p)
      }
      bodies.delete(b.el)
      if (!bodies.size) heading()?.style.removeProperty('filter')
    }

    function paint(b: Body) {
      b.el.style.translate = `${b.x}px ${b.y}px`
      b.el.style.rotate = `${b.a}deg`
    }

    function step(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      let busy = false
      for (const b of bodies.values()) {
        if (b.mode === 'held') {
          busy = true
          continue
        }
        if (b.mode === 'spring') {
          // a soft spring, so pieces glide home rather than snap
          b.vx += (-70 * b.x - 15 * b.vx) * dt
          b.vy += (-70 * b.y - 15 * b.vy) * dt
          b.va += (-70 * b.a - 15 * b.va) * dt
        } else {
          const speed = Math.hypot(b.vx, b.vy)
          if (speed > DRIFT) {
            const drag = Math.max(DRIFT / speed, 1 - 0.35 * dt)
            b.vx *= drag
            b.vy *= drag
          }
          if (Math.abs(b.va) > 8) b.va *= 1 - 0.3 * dt
        }
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.a += b.va * dt

        if (b.mode === 'float') {
          // wide pieces rock to and fro instead of turning right over
          const tilt = 4 + 400 * spin(b) ** 2
          if (spin(b) < 1 && Math.abs(b.a) > tilt) b.va = -Math.sign(b.a) * Math.abs(b.va)
          // bounce softly off the sides of the screen, and stay near its own spot so it is there on scroll
          const room = window.innerHeight * 0.35
          const left = Math.min(0, -b.home.left)
          const right = Math.max(0, document.documentElement.clientWidth - b.home.right)
          const top = -room
          const bottom = room
          if ((b.x < left && b.vx < 0) || (b.x > right && b.vx > 0)) b.vx *= -0.85
          if ((b.y < top && b.vy < 0) || (b.y > bottom && b.vy > 0)) b.vy *= -0.85
          b.x = Math.min(right, Math.max(left, b.x))
          b.y = Math.min(bottom, Math.max(top, b.y))
          busy = true
          paint(b)
        } else if (Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.a) < 0.6 && Math.abs(b.vx) + Math.abs(b.vy) < 8) {
          release(b)
        } else {
          busy = true
          paint(b)
        }
      }
      if (!weightless) collide()
      frame = busy ? requestAnimationFrame(step) : 0
    }

    /** Free letters bounce off each other, and a fast one knocks resting letters loose. */
    function collide() {
      const moving = Array.from(bodies.values()).filter((b) => b.mode === 'float' || b.mode === 'held')
      if (!moving.length) return
      for (let i = 0; i < moving.length; i++) {
        const a = moving[i]
        for (let j = i + 1; j < moving.length; j++) bounce(a, moving[j])
        // only once it has left its own place, or it would shove its neighbours on the way out
        if (!a.thrown || Math.hypot(a.vx, a.vy) < KNOCK || Math.hypot(a.x, a.y) < radius(a) * 1.6) continue
        const from = centre(a)
        for (const el of document.querySelectorAll<HTMLElement>('#top h1 .k-ch')) {
          if (bodies.has(el)) continue
          const r = el.getBoundingClientRect()
          const dx = r.left + r.width / 2 - from.x
          const dy = r.top + r.height / 2 - from.y
          if (Math.hypot(dx, dy) > radius(a) + (r.width + r.height) / 5) continue
          const hit = adopt(el)
          hit.mode = 'float'
          const ease = Math.min(0.4, 130 / Math.hypot(a.vx, a.vy))
          hit.vx = a.vx * ease + dx
          hit.vy = a.vy * ease + dy
          hit.va = (Math.random() - 0.5) * 160
          a.vx *= 0.75
          a.vy *= 0.75
        }
      }
    }

    function bounce(a: Body, b: Body) {
      const p = centre(a)
      const q = centre(b)
      const dist = Math.hypot(q.x - p.x, q.y - p.y) || 1
      const overlap = radius(a) + radius(b) - dist
      if (overlap <= 0) return
      const nx = (q.x - p.x) / dist
      const ny = (q.y - p.y) / dist
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      // a held letter follows the finger, so only the other one gives way
      if (a.mode !== 'held') {
        a.x -= nx * overlap * 0.5
        a.y -= ny * overlap * 0.5
      }
      if (b.mode !== 'held') {
        b.x += nx * overlap * 0.5
        b.y += ny * overlap * 0.5
      }
      if (closing <= 0) return
      a.vx -= nx * closing * 0.95
      a.vy -= ny * closing * 0.95
      b.vx += nx * closing * 0.95
      b.vy += ny * closing * 0.95
    }

    function run() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }

    /** Lets go of everything on screen that isn't already floating. */
    function lift() {
      const vh = window.innerHeight
      const found = Array.from(document.querySelectorAll<HTMLElement>(PIECES)).filter((el) => {
        const r = el.getBoundingClientRect()
        const picture = el.tagName === 'IMG' || el.tagName === 'CANVAS'
        // on screen, and small enough to be one piece (big containers give way to their children)
        return r.width > 2 && r.height > 2 && r.bottom > 70 && r.top < vh - 4 && (picture || r.height < vh * 0.45)
      })
      const loosened = Array.from(bodies.keys())
      const pieces = found.filter(
        (el) =>
          !found.some((other) => other !== el && other.contains(el)) &&
          !loosened.some((other) => other !== el && (other.contains(el) || el.contains(other))),
      )
      for (const el of pieces) {
        if (bodies.get(el)?.mode === 'float' || bodies.get(el)?.mode === 'held') continue
        const b = adopt(el)
        b.mode = 'float'
        // a gentle lift-off, mostly upwards
        b.vx = (Math.random() - 0.5) * 70
        b.vy = -25 - Math.random() * 70
        b.va = (Math.random() - 0.5) * 30 * spin(b)
      }
      run()
    }

    function float() {
      if (!adrift()) startScroll = window.scrollY
      weightless = true
      heading()?.style.setProperty('filter', 'none')
      setLoose(true)
      lift()
    }

    function restore() {
      weightless = false
      held = null
      for (const b of bodies.values()) b.mode = 'spring'
      setLoose(false)
      run()
    }

    function down(e: PointerEvent) {
      swallowClick = false
      if (e.button !== 0 || !(e.target instanceof Element)) return
      let el: HTMLElement | null = null
      if (weightless) {
        for (let n: Element | null = e.target; n && !el; n = n.parentElement) {
          if (bodies.has(n as HTMLElement)) el = n as HTMLElement
        }
      } else {
        el = e.target.closest<HTMLElement>('h1 .k-ch')
      }
      if (!el) return
      e.preventDefault()
      if (!adrift()) startScroll = window.scrollY
      // the heading's soft shadow is costly to redraw while its letters travel
      heading()?.style.setProperty('filter', 'none')
      const body = adopt(el)
      body.mode = 'held'
      body.thrown = true
      body.vx = body.vy = 0
      held = { body, id: e.pointerId, px: e.clientX, py: e.clientY, t: e.timeStamp, moved: 0 }
      swallowClick = weightless
      run()
    }

    function move(e: PointerEvent) {
      if (!held || e.pointerId !== held.id) return
      const dx = e.clientX - held.px
      const dy = e.clientY - held.py
      const dt = Math.max((e.timeStamp - held.t) / 1000, 0.008)
      const b = held.body
      b.x += dx
      b.y += dy
      b.vx = dx / dt
      b.vy = dy / dt
      b.a += dx * 0.12 * spin(b)
      held.px = e.clientX
      held.py = e.clientY
      held.t = e.timeStamp
      held.moved += Math.abs(dx) + Math.abs(dy)
      if (held.moved > 5) swallowClick = true
      paint(b)
    }

    function up(e: PointerEvent) {
      if (!held || e.pointerId !== held.id) return
      const b = held.body
      const cap = (v: number) => Math.max(-2600, Math.min(2600, v))
      // a pointer that paused before letting go is not a throw
      const still = e.timeStamp - held.t > 90
      b.vx = still ? 0 : cap(b.vx)
      b.vy = still ? 0 : cap(b.vy)
      b.va = b.vx * 0.2 * spin(b)
      if (!weightless && (calm || held.moved < 6)) b.mode = 'spring'
      else {
        b.mode = 'float'
        // let go gently and it still wanders off
        if (Math.hypot(b.vx, b.vy) < DRIFT) {
          b.vx = (Math.random() - 0.5) * 60
          b.vy = -20 - Math.random() * 30
        }
        b.va = b.va || (Math.random() - 0.5) * 50
        setLoose(true)
      }
      held = null
      // the click that ends a drag arrives straight away; touch drags send none, so don't wait for one
      setTimeout(() => (swallowClick = false), 0)
      run()
    }

    function click(e: MouseEvent) {
      if (!swallowClick) return
      swallowClick = false
      e.preventDefault()
      e.stopPropagation()
    }

    const key = (e: KeyboardEvent) => e.key === 'Escape' && adrift() && restore()
    let pending = 0
    const scrolled = () => {
      if (!weightless || pending) return
      pending = window.setTimeout(() => {
        pending = 0
        if (weightless) lift()
      }, 120)
    }
    const resized = () => adrift() && restore()

    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('click', click, true)
    window.addEventListener('keydown', key)
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('resize', resized)
    engine.current = { float, restore }

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(pending)
      for (const b of Array.from(bodies.values())) release(b)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('click', click, true)
      window.removeEventListener('keydown', key)
      window.removeEventListener('scroll', scrolled)
      window.removeEventListener('resize', resized)
    }
  }, [])

  const Icon = loose ? RotateCcw : Orbit

  return (
    <button
      type="button"
      onClick={() => (loose ? engine.current?.restore() : engine.current?.float())}
      aria-pressed={loose}
      className="fixed bottom-4 right-4 z-50 md:bottom-[5.25rem] inline-flex h-11 items-center gap-2.5 border border-amber-400 bg-zinc-50 px-4 font-mono-strict text-[11px] uppercase tracking-[0.14em] text-zinc-900 transition-colors hover:bg-amber-400 hover:text-zinc-950 motion-reduce:hidden dark:bg-zinc-950 dark:text-zinc-100"
    >
      <Icon className="h-4 w-4" aria-hidden />
      {loose ? 'Put it back' : 'Float'}
    </button>
  )
}
