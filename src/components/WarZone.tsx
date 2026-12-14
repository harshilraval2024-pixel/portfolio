import { useEffect, useMemo, useRef, useState } from 'react'
import { sound } from '../lib/blasterSound'
import { startSky } from './warSky'

/* The war zone that closes in around the page while Blaster mode is on:
   a smoky sky lit from below, drifting smoke, rising embers and fires, a ruined skyline, barbed wire,
   jets, a bomber, a helicopter, missiles, tracers, parachutes and a tank (see warSky.ts), and a dark vignette. It arrives with a flash, a shake and a rumble, and now and
   then something explodes in the distance. Everything is drawn here, with no image files.
   It sits above the page background and below the content, and ignores the pointer. */

type Props = { active: boolean; dark: boolean; loud: boolean; backdrop?: boolean }

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** A jagged skyline as an SVG path: low rubble, with a few broken towers. */
function skyline(seed: number, min: number, max: number, towers: boolean) {
  let s = seed
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647
  const pts: string[] = ['M0 200']
  let x = 0
  while (x < 1440) {
    const w = 18 + next() * 46
    let h = min + next() * (max - min)
    if (towers && next() < 0.12) h = max + 30 + next() * 50
    const lean = next() * 10
    pts.push(
      `L${x.toFixed(0)} ${(200 - h).toFixed(0)}`,
      `L${(x + w * 0.4).toFixed(0)} ${(200 - h - lean).toFixed(0)}`,
      `L${(x + w).toFixed(0)} ${(200 - h * (0.5 + next() * 0.4)).toFixed(0)}`,
    )
    x += w
  }
  pts.push('L1440 200Z')
  return pts.join('')
}

function barbedWire() {
  let d = 'M0 40'
  for (let x = 0; x < 520; x += 26) d += ` q13 ${x % 52 ? -14 : 14} 26 0 m-9 -6 l6 12 m0 -12 l-6 12 m9 6`
  return d
}

export function WarZone({ active, dark, loud, backdrop = true }: Props) {
  const [mounted, setMounted] = useState(false)
  const [shown, setShown] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLDivElement>(null)
  const loudRef = useRef(loud)
  useEffect(() => {
    loudRef.current = loud
  }, [loud])
  const far = useMemo(() => skyline(7, 34, 100, true), [])
  const near = useMemo(() => skyline(31, 8, 40, false), [])
  const wire = useMemo(barbedWire, [])

  // arrive, then fade out and unmount on the way out
  useEffect(() => {
    if (active) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = window.setTimeout(() => setMounted(false), 700)
    return () => window.clearTimeout(t)
  }, [active])

  // the entrance: a flash, a shake of the page content, a title card and a rumble
  useEffect(() => {
    if (!active) return
    flash.current?.animate([{ opacity: 0.95 }, { opacity: 0 }], {
      duration: 520,
      easing: 'ease-out',
      fill: 'forwards',
    })
    title.current?.animate(
      [
        { opacity: 0, transform: 'scale(1.12)', letterSpacing: '0.5em' },
        {
          opacity: 1,
          transform: 'scale(1)',
          letterSpacing: '0.3em',
          offset: 0.22,
        },
        { opacity: 1, offset: 0.75 },
        { opacity: 0 },
      ],
      { duration: 2600, easing: 'ease-out', fill: 'forwards' },
    )
    shake(14, 900)
    if (loudRef.current) sound.arrive()
    // something blows up now and then
    let timer = 0
    const blast = () => {
      timer = window.setTimeout(
        () => {
          flash.current?.animate([{ opacity: 0.32, background: '#ff9a4a' }, { opacity: 0 }], { duration: 700, easing: 'ease-out' })
          window.setTimeout(() => {
            shake(5, 500)
            if (loudRef.current) sound.boom(0.4)
          }, 260)
          blast()
        },
        rand(9000, 16000),
      )
    }
    blast()
    return () => window.clearTimeout(timer)
  }, [active])

  // smoke, embers and fire
  useEffect(() => {
    const el = canvas.current
    if (!mounted || !backdrop || !el) return
    const ctx = el.getContext('2d')!
    const K = 0.5 // drawn at half size: it is all soft shapes
    let w = 0
    let h = 0
    const fit = () => {
      w = el.width = Math.ceil(innerWidth * K)
      h = el.height = Math.ceil(innerHeight * K)
    }
    fit()
    const smoke = Array.from({ length: 16 }, (_, i) => ({
      x: rand(0, 1),
      y: i < 4 ? rand(0.7, 1.05) : rand(0.05, 0.75),
      r: rand(0.18, 0.4),
      vx: rand(0.004, 0.014) * (Math.random() < 0.3 ? -1 : 1),
      a: rand(0.3, 0.55),
      ph: rand(0, 6),
    }))
    const embers = Array.from({ length: 70 }, () => ({
      x: rand(0, 1),
      y: rand(0, 1),
      vy: rand(0.02, 0.09),
      s: rand(0.6, 2.2),
      ph: rand(0, 6),
    }))
    const fires = [0.14, 0.38, 0.63, 0.86].map((x) => ({
      x,
      ph: rand(0, 6),
      s: rand(0.7, 1.2),
    }))
    let raf = 0
    let last = performance.now()
    const smokeRGB = dark ? '104,82,66' : '66,50,40'
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = now / 1000
      ctx.clearRect(0, 0, w, h)
      // the glow of the fires along the horizon
      const flick = 0.85 + Math.sin(t * 7) * 0.06 + Math.sin(t * 3.1) * 0.06
      const g = ctx.createRadialGradient(w / 2, h * 1.02, 0, w / 2, h * 1.02, h * 0.9)
      g.addColorStop(0, `rgba(255,125,40,${0.75 * flick})`)
      g.addColorStop(0.5, `rgba(200,80,24,${0.38 * flick})`)
      g.addColorStop(1, 'rgba(120,40,10,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      for (const f of fires) {
        const fx = f.x * w
        const fy = h * 0.93
        const a = (0.55 + Math.sin(t * 9 + f.ph) * 0.2) * f.s
        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 70 * K * f.s * 2)
        fg.addColorStop(0, `rgba(255,170,60,${a})`)
        fg.addColorStop(1, 'rgba(255,90,20,0)')
        ctx.fillStyle = fg
        ctx.fillRect(fx - 160 * K, fy - 160 * K, 320 * K, 320 * K)
      }
      // a break in the clouds, high up
      const br = ctx.createRadialGradient(w * 0.58, h * 0.14, 0, w * 0.58, h * 0.14, w * 0.4)
      br.addColorStop(0, `rgba(255,214,160,${dark ? 0.3 : 0.5})`)
      br.addColorStop(1, 'rgba(255,214,160,0)')
      ctx.fillStyle = br
      ctx.fillRect(0, 0, w, h)
      // smoke drifting past
      for (const s of smoke) {
        s.x += s.vx * dt
        if (s.x > 1.4) s.x = -0.4
        if (s.x < -0.4) s.x = 1.4
        const x = s.x * w
        const y = (s.y + Math.sin(t * 0.15 + s.ph) * 0.02) * h
        const r = s.r * Math.max(w, h)
        const sg = ctx.createRadialGradient(x, y, 0, x, y, r)
        sg.addColorStop(0, `rgba(${smokeRGB},${s.a})`)
        sg.addColorStop(1, `rgba(${smokeRGB},0)`)
        ctx.fillStyle = sg
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      // embers rising and fading
      for (const e of embers) {
        e.y -= e.vy * dt
        e.x += Math.sin(t * 1.3 + e.ph) * 0.0006
        if (e.y < -0.05) {
          e.y = 1.05
          e.x = rand(0, 1)
        }
        const a = clamp01(Math.sin(t * 6 + e.ph) * 0.3 + 0.7) * clamp01(e.y * 1.4)
        ctx.fillStyle = `rgba(255,${130 + Math.sin(e.ph) * 40},60,${a})`
        ctx.beginPath()
        ctx.arc(e.x * w, e.y * h, e.s * K * 2, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    addEventListener('resize', fit)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', fit)
    }
  }, [mounted, dark, backdrop])

  // jets, missiles, tracers and the rest
  const back = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!mounted || !backdrop || !back.current || !front.current) return
    return startSky(back.current, front.current, {
      loud: () => loudRef.current,
      blast: (p) => {
        flash.current?.animate([{ opacity: Math.min(0.3, 0.1 * p), background: '#ff9a4a' }, { opacity: 0 }], { duration: 650, easing: 'ease-out' })
        shake(2.5 * p, 450)
      },
    })
  }, [mounted, backdrop])

  if (!mounted) return null
  const sky = dark ? 'linear-gradient(#0c0a09 0%, #2a1c14 45%, #4a2812 100%)' : 'linear-gradient(#d9c9ae 0%, #b99d7c 50%, #8d6b4a 100%)'
  const ground = dark ? '#060504' : '#0d0a08'
  return (
    <>
      {backdrop && (
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[1] overflow-hidden transition-opacity"
        style={{
          opacity: shown ? 1 : 0,
          transitionDuration: shown ? '1400ms' : '600ms',
        }}
      >
        <div className="absolute inset-0" style={{ background: sky }} />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        <div ref={back} className="absolute inset-0" />
        <svg className="absolute inset-x-0 bottom-0 h-[42vh] w-full" viewBox="0 0 1440 200" preserveAspectRatio="none">
          <path d={far} fill={ground} opacity="0.7" />
        </svg>
        <svg className="absolute inset-x-0 bottom-0 h-[16vh] w-full" viewBox="0 0 1440 200" preserveAspectRatio="none">
          <path d={near} fill={ground} />
        </svg>
        <svg className="absolute bottom-[4vh] left-0 h-12 w-[34rem] max-w-[60vw]" viewBox="0 0 520 80" preserveAspectRatio="xMinYMid meet">
          <path d={wire} fill="none" stroke={ground} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <div ref={front} className="absolute inset-0" />
        {/* surrounded by dark */}
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.5) 76%, rgba(0,0,0,0.88) 100%)',
          }}
        />
      </div>
      )}
      {/* the flash and the title card sit above the page content */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[67]">
        <div ref={flash} className="absolute inset-0 opacity-0" style={{ background: '#ffd9a0' }} />
        <div ref={title} className="absolute inset-x-0 top-[38%] px-4 text-center opacity-0">
          <p
            className="font-mono-strict text-[clamp(1.1rem,3.4vw,2.2rem)] font-semibold uppercase text-[#f0eee9]"
            style={{ textShadow: '0 2px 18px #000' }}
          >
            Entering the war zone
          </p>
          <p className="mt-3 font-mono-strict text-xs uppercase tracking-[0.3em] text-[#d98255]">Blaster online · aim · fire</p>
        </div>
      </div>
    </>
  )
}

/** A short jolt of the page content. */
function shake(power: number, ms: number) {
  const main = document.querySelector<HTMLElement>('#war-arena > div') ?? document.querySelector<HTMLElement>('main')
  if (!main) return
  const f: Keyframe[] = []
  for (let i = 0; i <= 14; i++) {
    const k = (1 - i / 14) * power
    f.push({ transform: `translate(${rand(-k, k)}px,${rand(-k, k)}px)` })
  }
  main.animate(f, { duration: ms, composite: 'add' })
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}
