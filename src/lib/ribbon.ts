/**
 * The hero sculpture: one closed band on a knot-shaped path, built entirely from 0s and 1s.
 * Every digit is a point on the band, turned in 3D and drawn on a plain 2D canvas, so it costs
 * a few KB instead of a 3D library.
 */
type Vec = [number, number, number]

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: Vec): Vec => mul(a, 1 / (Math.hypot(...a) || 1))

const path = (t: number): Vec => {
  const r = 1 + 0.42 * Math.cos(3 * t)
  return [r * Math.cos(2 * t), r * Math.sin(2 * t) * 1.04, 0.58 * Math.sin(3 * t)]
}

/** The band at position `u` along it: its centre line, and the half-width vector that points across it. */
function slice(u: number): { centre: Vec; across: Vec } {
  const t = u * Math.PI * 2
  const along = norm(sub(path(t + 0.001), path(t - 0.001)))
  const n = norm(cross(along, [0, 0, 1]))
  const b = norm(cross(along, n))
  const twist = t * 3 + 0.6
  const x = add(mul(n, Math.cos(twist)), mul(b, Math.sin(twist)))
  return { centre: path(t), across: mul(x, 0.25 + 0.07 * Math.sin(t * 2 + 1)) }
}

const ALONG = 300
const ACROSS = 8
/** how far the sculpture reaches on screen at scale 1, over every pose it can take */
const SCALE = 0.503
/** the moment the static image shows; the live version carries on from it */
const START = 3.2
const SIZES = 6

/** a hash that flips each digit now and then, at its own moment */
const bit = (i: number, t: number) => (Math.sin(i * 12.9898 + Math.floor(t * 2.6 + (i % 7) / 7) * 78.233) * 43758.5453) % 1 > 0 ? 1 : 0

const palettes = {
  dark: ['#d98255', '#e8e6e1'],
  light: ['#bd5f2c', '#1b1f22'],
}

export interface RibbonOptions {
  /** draw one frame only (used to produce the static image) */
  still?: boolean
  /** called after the first frame is on screen */
  onReady?: () => void
  onLost?: () => void
}

/** Starts the sculpture on the canvas. Returns a cleanup function, or null if the device can't run it. */
export function startRibbon(canvas: HTMLCanvasElement, { still, onReady }: RibbonOptions = {}) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const slices = Array.from({ length: ALONG }, (_, i) => slice(i / ALONG))
  const dots: { i: number; w: number; edge: number; id: number }[] = []
  for (let i = 0; i < ALONG; i++)
    for (let j = 0; j < ACROSS; j++) {
      const w = (j / (ACROSS - 1)) * 2 - 1
      dots.push({ i, w, edge: Math.abs(w) > 0.7 ? 1 : 0, id: i * ACROSS + j })
    }

  /** pre-drawn digits: [theme colour][digit][size] */
  let atlas: HTMLCanvasElement[][][] = []
  let theme = ''
  const isDark = () => document.documentElement.classList.contains('dark')

  const bake = () => {
    theme = isDark() ? 'dark' : 'light'
    const unit = canvas.width / 600
    atlas = palettes[theme as 'dark' | 'light'].map((colour) =>
      [0, 1].map((digit) =>
        Array.from({ length: SIZES }, (_, k) => {
          const px = (7 + k * 1.7) * unit
          const glyph = document.createElement('canvas')
          glyph.width = glyph.height = Math.ceil(px * 1.4)
          const g = glyph.getContext('2d')!
          g.font = `600 ${px}px "JetBrains Mono", ui-monospace, monospace`
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.fillStyle = colour
          g.fillText(String(digit), glyph.width / 2, glyph.height / 2)
          return glyph
        }),
      ),
    )
  }

  let leanX = 0
  let leanY = 0
  let targetX = 0
  let targetY = 0
  let raf = 0
  let visible = true
  let elapsed = 0
  let last = 0

  const draw = () => {
    if (theme !== (isDark() ? 'dark' : 'light')) bake()
    const t = elapsed / 1000
    // always turning: a steady spin, a slow nod and a slow roll, so it never settles into one view
    const rx = -0.45 + Math.sin(t * 0.45) * 0.3 + leanY
    const ry = 0.46 + t * 0.32 + leanX
    const rz = 0.35 + Math.sin(t * 0.3) * 0.3
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]
    const half = canvas.width / 2
    // a ripple runs along the band, and a pulse of light runs after it
    const ripple = slices.map((_, i) => 1 + 0.18 * Math.sin((i / ALONG) * 31.4 - t * 2.2))
    const pulse = slices.map((_, i) => 0.5 + 0.5 * Math.sin((i / ALONG) * 18.8 - t * 3))
    const projected = dots.map((d) => {
      const { centre, across } = slices[d.i]
      const k = d.w * ripple[d.i]
      let x = centre[0] + across[0] * k
      let y = centre[1] + across[1] * k
      let z = centre[2] + across[2] * k
      ;[x, y] = [cz * x - sz * y, sz * x + cz * y]
      ;[x, z] = [cy * x + sy * z, -sy * x + cy * z]
      ;[y, z] = [cx * y - sx * z, sx * y + cx * z]
      const f = 4.6 / (4.6 - z)
      return { d, x: half + x * f * SCALE * half, y: half - y * f * SCALE * half, z, lit: pulse[d.i] }
    })
    // far digits first, so near ones sit on top
    projected.sort((a, b) => a.z - b.z)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const { d, x, y, z, lit } of projected) {
      const near = Math.min(1, Math.max(0, (z + 1.5) / 3))
      const glyph = atlas[d.edge][bit(d.id, t + START)][Math.min(SIZES - 1, Math.floor(near * SIZES))]
      ctx.globalAlpha = Math.min(1, (0.14 + near * 0.7) * (0.65 + lit * 0.5))
      ctx.drawImage(glyph, x - glyph.width / 2, y - glyph.height / 2)
    }
    ctx.globalAlpha = 1
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const size = Math.round(canvas.clientWidth * dpr)
    if (size && canvas.width !== size) canvas.width = canvas.height = size
    bake()
    draw()
  }
  const lowPower = window.matchMedia('(pointer: coarse)').matches
  const frame = (now: number) => {
    // phones draw every other frame, which looks the same and saves battery
    if (lowPower && last && now - last < 30) {
      raf = requestAnimationFrame(frame)
      return
    }
    if (last) elapsed += Math.min(now - last, 50)
    last = now
    leanX += (targetX - leanX) * 0.04
    leanY += (targetY - leanY) * 0.04
    draw()
    raf = requestAnimationFrame(frame)
  }
  const play = () => {
    const run = visible && !document.hidden && !still
    if (run && !raf) raf = requestAnimationFrame(frame)
    if (!run) {
      cancelAnimationFrame(raf)
      raf = last = 0
    }
  }
  const onPointer = (event: PointerEvent) => {
    targetX = (event.clientX / window.innerWidth - 0.5) * 0.5
    targetY = (event.clientY / window.innerHeight - 0.5) * 0.35
  }
  const sizes = new ResizeObserver(resize)
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })

  // the digits need their font before the first frame, or they'd be drawn in a stand-in
  const start = () => {
    resize()
    onReady?.()
    if (!still) {
      sizes.observe(canvas)
      view.observe(canvas)
      window.addEventListener('pointermove', onPointer, { passive: true })
      document.addEventListener('visibilitychange', play)
      play()
    }
  }
  let stopped = false
  document.fonts
    .load('600 20px "JetBrains Mono"')
    .catch(() => undefined)
    .then(() => !stopped && start())

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    sizes.disconnect()
    view.disconnect()
    window.removeEventListener('pointermove', onPointer)
    document.removeEventListener('visibilitychange', play)
  }
}
