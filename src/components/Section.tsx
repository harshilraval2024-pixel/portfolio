import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

/* Shared pieces of the editorial layout used by every section below the hero. */
export const label = 'font-mono-strict text-[11px] uppercase tracking-[0.16em] text-zinc-600 dark:text-zinc-400'
export const rule = 'border-zinc-200 dark:border-zinc-800'
export const muted = 'text-zinc-600 dark:text-zinc-400'
export const accentText = 'text-amber-600 dark:text-amber-400'
export const outline =
  'text-transparent [-webkit-text-stroke:1.5px_var(--color-zinc-900)] dark:[-webkit-text-stroke:1.5px_var(--color-zinc-100)]'

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

type SectionProps = {
  id: string
  index: string
  kicker: string
  /** the heading; wrap one part in <span> with `outline` or `accentText` */
  title: ReactNode
  intro?: string
  children: ReactNode
}

export function Section({ id, index, kicker, title, intro, children }: SectionProps) {
  return (
    <section id={id} className={`border-t px-5 py-24 lg:px-14 lg:py-32 ${rule}`}>
      <div className="mx-auto max-w-[1440px]">
        <Reveal className="grid gap-6 lg:grid-cols-12">
          <p className={`${label} lg:col-span-3 lg:pt-3`}>
            <span className={`mr-3 ${accentText}`}>{index}</span>
            {kicker}
          </p>
          <div className="lg:col-span-9">
            <h2 className="text-[clamp(2.5rem,7vw,6rem)] font-bold uppercase leading-[0.95] tracking-[-0.045em]">
              {title}
            </h2>
            {intro && <p className={`mt-6 max-w-xl text-[17px] leading-relaxed ${muted}`}>{intro}</p>}
          </div>
        </Reveal>
        <div className="mt-16 lg:mt-24">{children}</div>
      </div>
    </section>
  )
}
