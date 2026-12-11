import { AnimatePresence, motion } from 'framer-motion'
import { Command, Download, Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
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

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className={`sticky top-0 z-50 px-5 transition-colors lg:px-14 ${
        scrolled || open ? 'bg-zinc-50/95 backdrop-blur-md dark:bg-zinc-950/95' : ''
      }`}
    >
      <div className="mx-auto flex h-[4.25rem] max-w-[1440px] items-center justify-between gap-4 border-b border-zinc-200 md:h-[5.5rem] dark:border-zinc-800">
        <a
          href="#top"
          onClick={() => setOpen(false)}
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
            onClick={() => setOpen((v) => !v)}
            className="h-10 pl-2 font-mono-strict text-xs uppercase tracking-[0.14em] text-zinc-600 md:hidden dark:text-zinc-400"
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-0 top-full max-h-[calc(100svh-4.25rem)] overflow-y-auto bg-zinc-50 px-5 shadow-xl md:hidden dark:bg-zinc-950"
          >
            {links.map((link, i) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 border-b border-zinc-200 py-4 font-display text-2xl font-semibold dark:border-zinc-800"
              >
                <span className="font-mono-strict text-xs text-amber-600 dark:text-amber-400">0{i + 1}</span>
                {link.label}
              </a>
            ))}
            <a
              href={profile.resume}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="my-5 flex h-[3.25rem] items-center justify-center gap-2 bg-amber-400 text-[15px] font-semibold text-zinc-950"
            >
              Download resume <Download className="h-4 w-4" aria-hidden />
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
