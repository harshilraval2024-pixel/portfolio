import { motion, AnimatePresence } from 'framer-motion'
import { Command, Download, Menu, Moon, Sun, X } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import { profile, sections } from '../data/profile'
import { Logo } from './Logo'
import { useScrollSpy } from '../hooks/useScrollSpy'

// loaded only when someone clicks the logo
const LogoViewer = lazy(() => import('./LogoViewer'))

const links = sections.map((x) => ({ href: `#${x.id}`, id: x.id, label: x.label }))
const ids = sections.map((x) => x.id)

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

  const [viewing, setViewing] = useState(false)
  const closeViewer = useCallback(() => setViewing(false), [])

  const closeMenu = () => setOpen(false)

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`sticky top-0 z-50 transition-[padding,background] duration-300 ${
        scrolled ? 'py-2' : 'py-3 sm:py-4'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 flex shrink-0 items-center gap-2.5 py-1.5 pl-1.5 pr-3 text-sm tracking-tight">
          <button
            type="button"
            onClick={() => setViewing(true)}
            aria-label="View the logo"
            title="View logo"
            className="shrink-0 cursor-pointer rounded-xl transition-transform duration-300 hover:-rotate-6 hover:scale-110"
          >
            <Logo className="h-11 w-11" />
          </button>
          <a href="#top" className="hidden font-medium text-zinc-900 sm:inline dark:text-zinc-50">
            Harshil Raval
          </a>
        </div>
        {viewing && (
          <Suspense fallback={null}>
            <LogoViewer onClose={closeViewer} />
          </Suspense>
        )}

        <div
          className={`hidden items-center gap-1 rounded-full border px-1.5 py-1 shadow-sm backdrop-blur-xl md:flex ${
            scrolled
              ? 'border-zinc-200/90 bg-white/90 dark:border-zinc-700/90 dark:bg-zinc-900/90'
              : 'border-zinc-200/70 bg-white/70 dark:border-zinc-800/70 dark:bg-zinc-950/60'
          }`}
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`relative rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                active === link.id
                  ? 'text-zinc-900 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {active === link.id && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-full bg-zinc-100 dark:bg-zinc-800"
                />
              )}
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Open command palette"
            className="hidden h-10 items-center gap-2 rounded-full border border-zinc-200/80 bg-white/90 px-3 font-mono-strict text-[11px] font-semibold text-zinc-600 shadow-sm backdrop-blur transition-all hover:border-violet-400/50 hover:text-violet-700 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-400 dark:hover:text-violet-300 lg:inline-flex"
          >
            <Command className="h-3.5 w-3.5" /> K
          </button>
          <a
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
            className="hidden h-10 items-center gap-2 rounded-full bg-amber-400 px-4 text-[13px] font-semibold text-zinc-950 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-amber-300 sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" /> Resume
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-700 shadow-sm backdrop-blur transition-all hover:border-emerald-500/40 hover:text-emerald-700 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-emerald-400/30 dark:hover:text-emerald-300"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-800 shadow-sm backdrop-blur transition-all hover:border-zinc-300 md:hidden dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:text-zinc-200"
            aria-expanded={open}
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28 }}
            className="overflow-hidden border-b border-zinc-200/80 bg-white/95 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden"
          >
            <ul className="mx-auto flex max-w-6xl flex-col gap-0.5 px-4 py-4 sm:px-6">
              {links.map((link, i) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                >
                  <a
                    href={link.href}
                    onClick={closeMenu}
                    className="block rounded-xl px-4 py-3 font-mono-strict text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                  >
                    <span className="text-zinc-400 dark:text-zinc-600">/</span> {link.label}
                  </a>
                </motion.li>
              ))}
              <li>
                <a
                  href={profile.resume}
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeMenu}
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-zinc-950"
                >
                  <Download className="h-4 w-4" /> Download resume
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
