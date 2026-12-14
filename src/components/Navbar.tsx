import { motion } from 'framer-motion'
import { Command, Download, Moon, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTheme } from '../context/ThemeContext'
import { profile, sections } from '../data/profile'
import { useScrollSpy } from '../hooks/useScrollSpy'

const links = sections.filter((x) => x.nav)
const ids = sections.map((x) => x.id)

const iconButton =
  'inline-flex h-10 w-10 items-center justify-center text-zinc-600 transition-colors hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400'

export function Navbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const active = useScrollSpy(ids)
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 px-5 transition-colors lg:px-14 ${
        scrolled ? 'bg-zinc-50/95 backdrop-blur-md dark:bg-zinc-950/95' : ''
      }`}
    >
      <div className="mx-auto flex h-[4.25rem] max-w-[1440px] items-center justify-between gap-4 border-b border-zinc-200 md:h-[5.5rem] dark:border-zinc-800">
        <a
          href="#top"
          aria-label="Harshil Raval, back to top"
          className="font-display text-xl font-bold tracking-tight"
        >
          HR<span className="text-amber-600 dark:text-amber-400">.</span>
        </a>

        <nav aria-label="Main" className="hidden gap-10 md:flex">
          {links.map((link, i) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              aria-current={active === link.id ? 'true' : undefined}
              className={`relative py-2 text-sm transition-colors ${
                active === link.id
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <span className="mr-2 font-mono-strict text-[11px] text-amber-600 dark:text-amber-400">0{i + 1}</span>
              {link.label}
              {active === link.id && (
                <motion.span layoutId="nav-line" className="absolute inset-x-0 bottom-0 h-px bg-amber-400" />
              )}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" onClick={onOpenPalette} aria-label="Open command palette" className={`${iconButton} hidden lg:inline-flex`}>
            <Command className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={iconButton}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <a
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
            className="ml-3 hidden items-center gap-1.5 border-b border-amber-400 pb-1 text-sm hover:text-amber-600 md:inline-flex dark:hover:text-amber-400"
          >
            Resume <Download className="h-3.5 w-3.5" aria-hidden />
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="h-10 pl-3 font-mono-strict text-xs uppercase tracking-[0.14em] text-zinc-600 transition-colors hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400"
          >
            Menu
          </button>
        </div>
      </div>

      <FullMenu open={open} active={active} onClose={() => setOpen(false)} />
    </header>
  )
}

/** The full-screen menu: big links, the current section underlined, the rest greyed; hovering one lights it and draws its underline. */
function FullMenu({ open, active, onClose }: { open: boolean; active: string; onClose: () => void }) {
  const [hover, setHover] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [shown, setShown] = useState(false)
  const close = useRef<HTMLButtonElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const lit = hover ?? (links.some((l) => l.id === active) ? active : null)

  // fade in on open; fade out, then unmount, on close
  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    setHover(null)
    const t = window.setTimeout(() => setMounted(false), 320)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    close.current?.focus()
    return () => {
      html.style.removeProperty('overflow')
      window.removeEventListener('keydown', onKey)
    }
  }, [open, mounted])

  /** Close first so the page can scroll again, then go to the section. */
  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    onClose()
    window.setTimeout(() => {
      if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' })
      else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      history.replaceState(null, '', `#${id}`)
    }, 60)
  }

  if (!mounted) return null
  const rise = (i: number) => ({ animationDelay: `${120 + i * 90}ms` })
  return createPortal(
    <div
      data-blaster-ui
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className={`fixed inset-0 z-[70] flex flex-col bg-zinc-50 text-zinc-950 transition-opacity duration-300 dark:bg-zinc-950 dark:text-zinc-50 ${shown ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="mx-auto flex h-[4.25rem] w-full max-w-[1440px] items-center justify-between px-5 md:h-[5.5rem] lg:px-14">
        <a href="#top" onClick={go('top')} aria-label="Harshil Raval, back to top" className="font-display text-xl font-bold tracking-tight">
          HR<span className="text-amber-600 dark:text-amber-400">.</span>
        </a>
        <button
          ref={close}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="group inline-flex h-11 w-11 items-center justify-center text-zinc-600 transition-colors duration-500 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400"
        >
          <X className="h-6 w-6 transition-transform duration-700 group-hover:rotate-90" aria-hidden />
        </button>
      </div>

      <nav aria-label="Main menu" className="flex flex-1 flex-col items-center justify-center gap-3 px-5 pb-10 md:gap-5" onMouseLeave={() => setHover(null)}>
        {links.map((link, i) => {
          const on = lit === link.id
          return (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={go(link.id)}
              onMouseEnter={() => setHover(link.id)}
              onFocus={() => setHover(link.id)}
              onBlur={() => setHover(null)}
              style={rise(i)}
              className={`menu-rise relative font-display text-[clamp(2.4rem,9vw,5.6rem)] font-extrabold uppercase leading-[1.05] tracking-wide transition-[transform,scale,color] duration-[800ms] ease-[cubic-bezier(.22,1,.36,1)] hover:scale-[1.05] ${
                on ? 'text-zinc-950 dark:text-zinc-50' : 'text-zinc-400 dark:text-zinc-600'
              }`}
            >
              <span className="relative inline-block pb-1">
                {link.label}
                <span
                  aria-hidden
                  className={`absolute inset-x-0 bottom-0 h-[3px] bg-amber-500 transition-transform duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] ${on ? 'origin-left scale-x-100' : 'origin-right scale-x-0'}`}
                />
              </span>
            </a>
          )
        })}
        <div style={rise(links.length)} className="menu-rise mt-8 flex flex-col items-center gap-6">
          <span aria-hidden className="h-px w-20 bg-zinc-300 dark:bg-zinc-700" />
          <a
            href="#contact"
            onClick={go('contact')}
            className="group inline-flex items-center gap-3 font-display text-sm font-semibold uppercase tracking-[0.18em] text-zinc-600 transition-colors duration-500 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400"
          >
            Let&apos;s work
            <span aria-hidden className="inline-block transition-transform duration-700 group-hover:translate-x-2">
              →
            </span>
          </a>
        </div>
      </nav>
    </div>,
    document.body,
  )
}
