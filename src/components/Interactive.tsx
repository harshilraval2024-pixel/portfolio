import { useEffect, useRef } from 'react'
import { pointer, startPointer } from '../lib/pointer'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Ring that trails the real cursor with inertia and changes size over text and links. */
export function CursorRing() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion() || window.matchMedia('(pointer: coarse)').matches) return
    startPointer()
    let raf = 0
    let size = 30
    let lastTarget: Element | null = null
    let ticks = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!pointer.active) {
        el.style.opacity = '0'
        return
      }
      if (ticks++ % 3 === 0) lastTarget = document.elementFromPoint(pointer.x, pointer.y)
      const onLink = !!lastTarget?.closest?.('a,button,[role=tab],input')
      const onText = !onLink && !!lastTarget?.closest?.('[data-read]')
      const target = onLink ? 56 : onText ? 84 : 30
      size += (target - size) * 0.15
      const stretch = Math.min(Math.hypot(pointer.vx, pointer.vy) * 0.03, 0.35)
      const angle = Math.atan2(pointer.vy, pointer.vx)
      el.style.opacity = '1'
      el.style.width = el.style.height = `${size.toFixed(1)}px`
      el.style.transform = `translate3d(${(pointer.sx - size / 2).toFixed(1)}px,${(pointer.sy - size / 2).toFixed(1)}px,0) rotate(${angle}rad) scale(${(1 + stretch).toFixed(3)},${(1 - stretch * 0.6).toFixed(3)})`
      el.dataset.mode = onLink ? 'link' : onText ? 'text' : 'idle'
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <div ref={ref} aria-hidden className="cursor-ring pointer-events-none fixed left-0 top-0 z-[60] rounded-full opacity-0" />
}
