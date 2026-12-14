import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'

/**
 * A static image first, upgraded to the live sculpture for everyone who hasn't asked for reduced motion.
 * The 3D code is only downloaded when it will be used, and only once the page is idle.
 */
export function Sculpture({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)
  const { theme } = useTheme()

  useEffect(() => {
    // alive on every device, except for visitors who asked for less motion
    const wanted = window.matchMedia('(prefers-reduced-motion: no-preference)')
    if (!wanted.matches) return

    let stop: (() => void) | null | undefined
    let cancelled = false
    const load = async () => {
      const { startRibbon } = await import('../lib/ribbon')
      if (cancelled || !canvasRef.current) return
      stop = startRibbon(canvasRef.current, { onReady: () => setLive(true), onLost: () => setLive(false) })
    }
    const idle = window.setTimeout(load, 600)

    return () => {
      cancelled = true
      window.clearTimeout(idle)
      stop?.()
    }
  }, [])

  return (
    <div aria-hidden className={`pointer-events-none aspect-square ${className}`}>
      <img
        src={theme === 'dark' ? '/ribbon.webp' : '/ribbon-light.webp'}
        alt=""
        width={900}
        height={900}
        fetchPriority="high"
        className={`h-full w-full ${live ? 'invisible' : ''}`}
      />
      <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${live ? '' : 'opacity-0'}`} />
    </div>
  )
}
