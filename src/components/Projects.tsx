import { MaskUp } from './Kinetic'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { accentText, muted, outline, Reveal, rule, Section } from './Section'
import { Showcase } from './Showcase'

interface Project {
  group: '20x' | 'earlier'
  title: string
  subtitle: string
  summary: string
  highlights: readonly string[]
  stats?: readonly { value: string; label: string }[]
  stack: readonly string[]
}

const projects: Project[] = [
  {
    group: '20x',
    title: 'Nursing & Care Agency',
    subtitle: 'Care agency workforce platform',
    summary: 'Shifts, pay and invoices in one place.',
    highlights: ['Drag-and-drop booking', 'Conflict warnings', 'Invoicing', 'Excel & PDF reports', 'Live chat'],
    stats: [{ value: '30%', label: 'fewer clashes' }, { value: '40%', label: 'less duplication' }],
    stack: ['React', 'TypeScript', 'MobX', 'Ably', 'Formik', 'Drag & Drop'],
  },
  {
    group: '20x',
    title: 'Dom Care',
    subtitle: 'Home care timesheets',
    summary: 'A whole day of visits at a glance.',
    highlights: ['24-hour calendar', 'Visit scheduler', 'Google Maps'],
    stack: ['React', 'TypeScript', 'Google Maps', 'Drag & Drop'],
  },
  {
    group: 'earlier',
    title: 'Chatbot Widget System',
    subtitle: 'Real-time support widget',
    summary: 'Live chat on any website.',
    highlights: ['Embeddable', 'Step-by-step setup'],
    stack: ['Socket.io', 'Node.js', 'MySQL'],
  },
  {
    group: 'earlier',
    title: 'RBAC System',
    subtitle: 'Role-based CRM',
    summary: 'Everyone sees only what they should.',
    highlights: ['JWT auth', 'User roles', 'Dynamic screens'],
    stack: ['React', 'Node.js', 'MySQL', 'JWT'],
  },
  {
    group: 'earlier',
    title: 'Blockchain System',
    subtitle: 'Member visualization',
    summary: 'A member network you can read.',
    highlights: ['Tree view', 'Auto-updating'],
    stack: ['Tree view', 'Auto-updating data'],
  },
]

const tabs = [
  { id: 'all', label: 'All' },
  { id: '20x', label: '20x platform' },
  { id: 'earlier', label: 'Earlier work' },
] as const

export function Projects() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('all')
  const [open, setOpen] = useState<string>('')
  const list = projects.filter((p) => tab === 'all' || p.group === tab)

  return (
    <Section
      id="projects"
      index="01"
      kicker="Work"
      title={
        <MaskUp>
          Selected <span className={outline}>work</span>
        </MaskUp>
      }
      intro="Client sites, care platforms and real-time tools."
    >
      <Showcase />

      <Reveal className="mt-20 flex flex-wrap items-end justify-between gap-6">
        <h3 className="text-[clamp(2rem,4vw,3.25rem)] font-bold uppercase leading-none tracking-[-0.04em]">
          More <span className={accentText}>work</span>
        </h3>
        <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-7">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`border-b py-2 font-mono-strict text-[11px] uppercase tracking-[0.16em] transition-colors ${
                tab === t.id ? 'border-amber-400' : `border-transparent hover:text-amber-600 dark:hover:text-amber-400 ${muted}`
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Reveal>

      <ul className={`mt-10 border-b ${rule}`}>
        {list.map((project, index) => {
          const expanded = open === project.title
          const id = `more-${project.title.replace(/\W+/g, '-')}`
          return (
            <li key={project.title} className={`border-t ${rule}`}>
              <button
                type="button"
                onClick={() => setOpen(expanded ? '' : project.title)}
                aria-expanded={expanded}
                aria-controls={id}
                className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-5 py-7 text-left lg:grid-cols-12"
              >
                <span className={`font-mono-strict text-xs lg:col-span-1 ${accentText}`}>0{index + 1}</span>
                <span className="font-display text-[clamp(1.4rem,3vw,2.5rem)] font-semibold uppercase leading-tight tracking-[-0.03em] transition-[translate,color] duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-3 group-hover:text-amber-600 lg:col-span-6 dark:group-hover:text-amber-400">
                  {project.title}
                </span>
                <span className={`hidden text-[15px] lg:col-span-4 lg:block ${muted}`}>{project.subtitle}</span>
                <Plus
                  aria-hidden
                  className={`h-5 w-5 justify-self-end transition-transform duration-500 ${expanded ? `rotate-45 ${accentText}` : ''}`}
                />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    id={id}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="grid gap-8 pb-10 lg:grid-cols-12">
                      <div className="lg:col-span-6 lg:col-start-2">
                        <p className="font-display text-[clamp(1.5rem,3vw,2.5rem)] font-medium leading-tight tracking-[-0.025em]">
                          {project.summary}
                        </p>
                        <ul className="mt-6 flex flex-wrap gap-2">
                          {project.highlights.map((tag) => (
                            <li key={tag} className={`border px-4 py-2 text-sm ${rule}`}>
                              {tag}
                            </li>
                          ))}
                        </ul>
                        <p className={`mt-5 font-mono-strict text-xs leading-6 ${muted}`}>{project.stack.join('  /  ')}</p>
                      </div>
                      {project.stats && (
                        <dl className="flex gap-10 lg:col-span-4 lg:col-start-9">
                          {project.stats.map((st) => (
                            <div key={st.label} className="flex flex-col">
                              <dt className={`order-2 text-sm ${muted}`}>{st.label}</dt>
                              <dd className={`font-display text-6xl font-bold tracking-[-0.05em] ${accentText}`}>{st.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
