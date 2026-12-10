import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { animate, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { X } from 'lucide-react'

/**
 * The holographic HR over a blurred view of the page, opened from the navbar logo.
 * Move to tilt, drag to throw it around, tap to burst, hold to charge, double-tap to spin, scroll to zoom.
 */
const COLORS = ['#00e5ff', '#8b5cf6', '#5eead4', '#ffb703']

type Bit = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; char: string }

export default function LogoViewer({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const burstRef = useRef<(x: number, y: number, count: number, speed: number) => void>(() => {})
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const lastTap = useRef(0)
  const backdropDown = useRef(false)
  const still = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current

  const soft = { stiffness: 160, damping: 14 }
  const tiltX = useSpring(0, soft)
  const tiltY = useSpring(0, soft)
  const x = useSpring(0, soft)
  const y = useSpring(0, soft)
  const zoom = useSpring(1, soft)
  const hover = useSpring(1, soft)
  const spin = useMotionValue(0)
  const charge = useMotionValue(0)

  const rotateY = useTransform([tiltY, spin], ([t, s]: number[]) => t + s)
  const scale = useTransform([zoom, hover, charge], ([z, h, c]: number[]) => z * h * (1 - c * 0.12))
  const filter = useTransform(
    charge,
    (c) => `drop-shadow(0 0 ${30 + c * 70}px rgba(0,229,255,${0.3 + c * 0.6})) brightness(${1 + c * 0.45})`,
  )

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
      opener?.focus()
    }
  }, [onClose])

  // the 0s and 1s thrown out by taps and drags
  useEffect(() => {
    const canvas = canvasRef.current!
    const g = canvas.getContext('2d')!
    let bits: Bit[] = []
    let raf = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const draw = () => {
      g.clearRect(0, 0, window.innerWidth, window.innerHeight)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      bits = bits.filter((b) => (b.life -= 0.016) > 0)
      for (const b of bits) {
        b.x += b.vx
        b.y += b.vy
        b.vx *= 0.96
        b.vy = b.vy * 0.96 + 0.12
        g.globalAlpha = Math.min(1, b.life * 1.6)
        g.fillStyle = g.shadowColor = b.color
        g.shadowBlur = 10
        if (b.char) {
          g.font = `700 ${b.size}px 'JetBrains Mono', monospace`
          g.fillText(b.char, b.x, b.y)
        } else g.fillRect(b.x - b.size / 3, b.y - b.size / 3, b.size * 0.66, b.size * 0.66)
      }
      raf = bits.length ? requestAnimationFrame(draw) : 0
    }
    burstRef.current = (px, py, count, speed) => {
      if (still) return
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const v = speed * (0.3 + Math.random())
        bits.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          life: 0.6 + Math.random() * 0.8,
          size: 11 + Math.random() * 14,
          color: COLORS[Math.random() < 0.08 ? 3 : (Math.random() * 3) | 0],
          char: i % 4 === 0 ? '' : i % 2 ? '1' : '0',
        })
      }
      if (!raf) raf = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [still])

  const spinOnce = () => {
    if (!still) animate(spin, Math.round(spin.get() / 360) * 360 + 360, { duration: 0.9, ease: [0.22, 1, 0.36, 1] })
  }

  const down = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    press.current = { x: e.clientX, y: e.clientY, moved: false }
    animate(charge, 1, { duration: 1.4, delay: 0.15 })
  }
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const p = press.current
    if (p) {
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (!p.moved && Math.hypot(dx, dy) < 8) return
      p.moved = true
      animate(charge, 0, { duration: 0.2 })
      x.set(dx)
      y.set(dy)
      burstRef.current(e.clientX, e.clientY, 2, 2)
    }
    if (still) return
    // lean towards the pointer, harder while being dragged
    const nx = (e.clientX / window.innerWidth - 0.5) * 2
    const ny = (e.clientY / window.innerHeight - 0.5) * 2
    tiltY.set(nx * (p ? 45 : 30))
    tiltX.set(-ny * (p ? 30 : 20))
  }
  const up = (e: React.PointerEvent<HTMLElement>) => {
    const p = press.current
    press.current = null
    const power = charge.get()
    animate(charge, 0, { duration: 0.25 })
    x.set(0)
    y.set(0)
    if (!p) return
    if (p.moved) return burstRef.current(e.clientX, e.clientY, 24, 6)
    const now = performance.now()
    if (now - lastTap.current < 320) spinOnce()
    lastTap.current = now
    burstRef.current(e.clientX, e.clientY, Math.round(30 + power * 220), 6 + power * 12)
  }
  const leave = () => {
    if (press.current) return
    tiltX.set(0)
    tiltY.set(0)
    hover.set(1)
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Harshil Raval logo"
      onPointerDown={(e) => (backdropDown.current = e.target === e.currentTarget)}
      onClick={(e) => backdropDown.current && e.target === e.currentTarget && onClose()}
      onWheel={(e) => zoom.set(Math.min(1.35, Math.max(0.6, zoom.get() - e.deltaY * 0.001)))}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/35 p-6 backdrop-blur-[7px] dark:bg-zinc-950/20"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22 }}
        style={{ perspective: 900 }}
      >
        <motion.button
          type="button"
          aria-label="Play with the logo"
          onPointerEnter={() => !still && hover.set(1.05)}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={leave}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            burstRef.current(window.innerWidth / 2, window.innerHeight / 2, 80, 11)
            spinOnce()
          }}
          style={{ x, y, scale, rotateX: tiltX, rotateY, transformStyle: 'preserve-3d' }}
          className="relative block cursor-grab touch-none select-none rounded-3xl active:cursor-grabbing"
        >
          {/* a blurred copy set back in depth, so the tilt reads as 3D */}
          <img
            src="/hr-holo.webp"
            alt=""
            aria-hidden
            draggable={false}
            style={{ transform: 'translateZ(-60px)' }}
            className="absolute inset-0 h-full w-full object-contain opacity-50 blur-xl"
          />
          <motion.img
            src="/hr-holo.webp"
            alt="HR logo in brushed metal with neon edges, breaking into binary digits"
            width={877}
            height={900}
            draggable={false}
            style={{ filter }}
            className="relative h-auto max-h-[70vh] w-auto max-w-full"
          />
        </motion.button>
      </motion.div>

      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" aria-hidden />

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close logo"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/90 text-zinc-100 hover:border-amber-400 sm:right-6 sm:top-6"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="pointer-events-none absolute inset-x-0 bottom-6 px-4 text-center font-mono-strict text-xs text-zinc-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
        Drag it · Tap to burst · Hold to charge · Double-tap to spin
      </p>
    </div>,
    document.body,
  )
}
