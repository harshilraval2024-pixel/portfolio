import { accentText, label, rule } from './Section'

export function Footer() {
  return (
    <footer className={`border-t px-5 py-8 lg:px-14 ${rule}`}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
        <p className="font-display text-xl font-bold tracking-tight">
          HR<span className={accentText}>.</span>
        </p>
        <p className={label}>© {new Date().getFullYear()} Harshil Raval · Ctrl/⌘ K to navigate</p>
        <a href="#top" className={`${label} transition-colors hover:text-amber-600 dark:hover:text-amber-400`}>
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}
