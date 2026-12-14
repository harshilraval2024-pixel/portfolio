/* Rigid-body fall for a piece of content that has been shot.
   The motion is worked out in full up front and handed to the Web Animations API as keyframes, so the
   page is not simulated every frame. A small piece is thrown by the bullet (pushed along its path and
   spun by where it was struck), tumbles under gravity, bounces off the floor and the side walls, and
   settles lying flat or on its side, on top of whatever has already fallen there. A large block
   cannot be thrown, so it staggers and topples over its bottom corner, then drops. */

const G = 2400
const FLOOR_GAP = 10
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export type Fall = {
  frames: Keyframe[]
  total: number
  /** when the piece hit something hard, and how fast, for the sound */
  hits: { t: number; speed: number }[]
}

/** How high the fallen pieces are stacked along the floor, in 8px columns. */
const heap = new Map<number, number>()
const COL = 8
function stackHeight(x0: number, x1: number) {
  let h = 0
  for (let c = Math.floor(x0 / COL); c <= Math.floor(x1 / COL); c++) h = Math.max(h, heap.get(c) ?? 0)
  return h
}
function stackUp(x0: number, x1: number, h: number) {
  const top = stackHeight(x0, x1) + h
  for (let c = Math.floor(x0 / COL); c <= Math.floor(x1 / COL); c++) heap.set(c, top)
}
export const clearHeap = () => heap.clear()

type Shot = { fromX: number; fromY: number; hitX: number; hitY: number; power: number }

export const isSmall = (r: DOMRect) => Math.max(r.width, r.height) <= 170

/** A small piece: thrown, spun, tumbling, bouncing and settling. */
export function tumble(r: DOMRect, shot: Shot): Fall {
  const w = r.width
  const h = r.height
  const hw = w / 2
  const hh = h / 2
  const cx = r.left + hw
  const cy = r.top + hh
  const mass = clamp((w * h) / 1800, 0.5, 5)
  const dl = Math.hypot(shot.hitX - shot.fromX, shot.hitY - shot.fromY) || 1
  const dx = (shot.hitX - shot.fromX) / dl
  const dy = (shot.hitY - shot.fromY) / dl
  const speed = ((560 + rand(0, 200)) * shot.power) / Math.sqrt(mass)
  let vx = dx * speed * 0.6
  let vy = dy * speed * 0.45 - rand(160, 300)
  // being struck off-centre spins it: the bullet's push times how far from the middle it landed
  const torque = (shot.hitX - cx) * dy - (shot.hitY - cy) * dx
  let om = clamp((torque / Math.max(w, h)) * 9 * shot.power, -10, 10) + rand(-1.4, 1.4)
  if (Math.abs(om) < 1.2) om += om < 0 ? -1.4 : 1.4
  let x = 0
  let y = 0
  let th = 0
  const floor = innerHeight - FLOOR_GAP
  const dt = 1 / 120
  const frames: Keyframe[] = []
  const hits: Fall['hits'] = []
  let resting = 0
  let bounces = 0
  let t = 0
  let step = 0
  let lastHit = -1
  const extent = () => ({
    ex: hw * Math.abs(Math.cos(th)) + hh * Math.abs(Math.sin(th)),
    ey: hw * Math.abs(Math.sin(th)) + hh * Math.abs(Math.cos(th)),
  })
  const emit = () => {
    // a brief squash as the bullet lands
    const e = Math.max(0, 1 - t / 0.13)
    frames.push({
      transform: `translate(${x}px,${y}px) rotate(${th}rad) scale(${1 + 0.16 * e},${1 - 0.16 * e})`,
      offset: t,
    })
  }
  emit()
  while (t < 4 && resting < 40) {
    vy += G * dt
    vx *= 1 - 0.15 * dt
    x += vx * dt
    y += vy * dt
    th += om * dt
    t += dt
    const { ex, ey } = extent()
    // the walls
    if (cx + x - ex < 4) {
      x = 4 - cx + ex
      vx = Math.abs(vx) * 0.45
      om *= 0.7
    } else if (cx + x + ex > innerWidth - 4) {
      x = innerWidth - 4 - cx - ex
      vx = -Math.abs(vx) * 0.45
      om *= 0.7
    }
    // the floor, or whatever has piled up on it
    const ground = floor - stackHeight(cx + x - ex, cx + x + ex)
    let grounded = false
    if (cy + y + ey >= ground) {
      y = ground - cy - ey
      grounded = true
      if (vy > 110 && bounces < 4) {
        if (t - lastHit > 0.05) hits.push({ t: t * 1000, speed: vy })
        lastHit = t
        bounces++
        vy = -vy * 0.3
        vx *= 0.7
        om = om * 0.55 + vx * 0.003
      } else {
        vy = 0
        vx *= 0.88
        // lie down: ease toward the nearest flat or on-its-side angle
        const target = Math.round(th / (Math.PI / 2)) * (Math.PI / 2)
        om += (target - th) * 38 * dt
        om *= 1 - 7 * dt
      }
    }
    if (grounded && Math.abs(vx) < 10 && Math.abs(om) < 0.35 && Math.abs(vy) < 20) resting++
    else resting = 0
    if (++step % 2 === 0) emit()
  }
  // it stays exactly where it came to rest
  const { ex, ey } = extent()
  t = Math.max(t, 0.05)
  frames.push({ transform: `translate(${x}px,${y}px) rotate(${th}rad) scale(1,1)`, offset: t })
  stackUp(cx + x - ex, cx + x + ex, ey * 2 * 0.8)
  for (const f of frames) f.offset = Math.min(1, (f.offset as number) / t)
  frames[frames.length - 1].offset = 1
  return { frames, total: t * 1000, hits }
}

/** A large block: a stagger, a topple over its bottom corner, then a drop and one bounce. */
export function topple(r: DOMRect, fromX: number): Fall | null {
  if (r.width > innerWidth * 0.75 || r.height > innerHeight * 0.55 || r.width < 2) return null
  const dir = r.left + r.width / 2 >= fromX ? 1 : -1
  const px = (dir * r.width) / 2 // pivot: the bottom corner on the far side
  const py = r.height / 2
  const lean = 80 + Math.random() * 14
  const A = 460
  const floor = Math.max(0, innerHeight - FLOOR_GAP - stackHeight(r.left, r.right) - r.bottom)
  const fallT = Math.sqrt((2 * floor) / G) * 1000
  const v = G * (fallT / 1000)
  const bounceT = floor > 20 ? ((2 * v * 0.26) / G) * 1000 : 0
  const total = A + fallT + bounceT + 40
  const slide = dir * Math.min(26, r.width * 0.15)
  const frames: Keyframe[] = []
  const hits: Fall['hits'] = floor > 20 ? [{ t: A + fallT, speed: v }, { t: A + fallT + bounceT, speed: v * 0.26 }] : [{ t: A, speed: 600 }]
  for (let t = 0; ; t = Math.min(total, t + 16)) {
    let th = 0
    let dy = 0
    let dx = 0
    if (t < 60) th = dir * 3 * (t / 60)
    else if (t < A) {
      const u = (t - 60) / (A - 60)
      th = dir * (3 + (lean - 3) * u * u)
    } else {
      th = dir * lean
      const s = (t - A) / 1000
      dx = slide * clamp((t - A) / (fallT + 1), 0, 1)
      if (t - A < fallT) dy = 0.5 * G * s * s
      else {
        const b = (t - A - fallT) / 1000
        dy = floor - Math.max(0, v * 0.26 * b - 0.5 * G * b * b)
        th += dir * 4 * clamp(b * 5, 0, 1)
      }
    }
    const rad = (th * Math.PI) / 180
    const tx = px - (px * Math.cos(rad) - py * Math.sin(rad))
    const ty = py - (px * Math.sin(rad) + py * Math.cos(rad))
    frames.push({ transform: `translate(${tx + dx}px,${ty + dy}px) rotate(${th}deg)`, offset: t / total })
    if (t >= total) break
  }
  stackUp(r.left, r.right, Math.min(r.height * 0.4, 30))
  return { frames, total, hits }
}
