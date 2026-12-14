import { CountUp, Flip } from './Kinetic'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarClock,
  Clock,
  FileBarChart,
  MapPin,
  MessageSquare,
  Network,
  Radio,
  Receipt,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { accentText, label, muted, outline, Reveal, rule, Section } from './Section'

const stats = [
  { value: '4+', label: 'Years' },
  { value: '2000+', label: 'Commits' },
  { value: '30%', label: 'Fewer clashes' },
  { value: '40%', label: 'Less duplication' },
] as const

type Win = { icon: LucideIcon; title: string; line: string }

const roles: { company: string; title: string; period: string; explorer?: boolean; groups: { name: string; wins: Win[] }[] }[] = [
  {
    company: 'Benagon Technologies',
    title: 'Software Developer',
    period: 'Nov 2023 – Present',
    explorer: true,
    groups: [
      {
        name: '20x Nursing & Care',
        wins: [
          { icon: CalendarClock, title: 'Scheduling', line: 'Drag, drop, conflict warnings' },
          { icon: Receipt, title: 'Invoicing', line: 'Credit notes, part payments' },
          { icon: FileBarChart, title: 'Reports', line: 'Excel and PDF exports' },
          { icon: MessageSquare, title: 'Live chat', line: 'Real-time with Ably' },
        ],
      },
      {
        name: '20x Dom Care',
        wins: [
          { icon: Clock, title: 'Timesheets', line: '24-hour shift calendar' },
          { icon: MapPin, title: 'Visits', line: 'Planned on Google Maps' },
        ],
      },
    ],
  },
  {
    company: 'Balkrushna Technologies',
    title: 'Full Stack Developer',
    period: 'Feb 2022 – Nov 2023',
    groups: [
      {
        name: 'Products',
        wins: [
          { icon: Radio, title: 'Chat widget', line: 'Embeds on any website' },
          { icon: ShieldCheck, title: 'Secure CRM', line: 'JWT, role-based access' },
          { icon: Network, title: 'Member tree', line: 'Auto-updating hierarchy' },
        ],
      },
    ],
  },
]

const modules = [
  { name: 'Scheduler', line: 'Shifts, availability, rates.' },
  { name: 'Timesheets', line: 'Approve and sign off, in bulk.' },
  { name: 'Invoicing', line: 'Lines, credits, part payments.' },
  { name: 'Clients', line: 'Rates, settings, CSV import.' },
  { name: 'Staff', line: 'Profiles, pay bands, training.' },
  { name: 'Reports', line: 'Pay, compliance, DBS.' },
  { name: 'Chat', line: 'Staff and admin, live.' },
  { name: 'Recruitment', line: 'Applicant to hire.' },
  { name: 'Form builder', line: 'Build forms, preview live.' },
] as const

function ModuleExplorer() {
  const [active, setActive] = useState(0)
  return (
    <div>
      <p className={label}>Tap a module</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        {modules.map((m, i) => (
          <button
            key={m.name}
            type="button"
            onClick={() => setActive(i)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
            aria-pressed={active === i}
            className={`border-b py-1 font-display text-lg font-semibold uppercase tracking-tight transition-colors ${
              active === i ? `border-amber-400 ${accentText}` : `border-transparent ${muted}`
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-6 min-h-[5rem]">
        <AnimatePresence mode="wait">
          <motion.p
            key={active}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="font-display text-[clamp(1.5rem,3vw,2.5rem)] font-medium leading-tight tracking-[-0.025em]"
          >
            {modules[active].line}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

export function Experience() {
  return (
    <Section
      id="experience"
      index="02"
      kicker="Experience"
      title={
        <>
          <Flip>
            Where I've <span className={outline}>shipped</span>
          </Flip>
        </>
      }
    >
      <dl className={`grid grid-cols-2 border-t lg:grid-cols-4 ${rule}`}>
        {stats.map((st, i) => (
          <Reveal key={st.label} delay={i * 0.08} className={`flex flex-col border-b py-8 pr-5 ${rule}`}>
            <dt className={`order-2 mt-2 ${label}`}>{st.label}</dt>
            <dd className={`font-display text-[clamp(3rem,6vw,5.5rem)] font-bold leading-none tracking-[-0.05em] ${i === 0 ? accentText : ''}`}>
              <CountUp value={st.value} />
            </dd>
          </Reveal>
        ))}
      </dl>

      {roles.map((role) => (
        <article key={role.company} className={`grid gap-10 border-b py-16 lg:grid-cols-12 ${rule}`}>
          <div className="lg:col-span-4">
            <Reveal className="lg:sticky lg:top-32">
              <p className={label}>{role.period}</p>
              <h3 className="mt-4 text-[clamp(2rem,3.4vw,3.25rem)] font-bold uppercase leading-[0.98] tracking-[-0.04em]">
                {role.company}
              </h3>
              <p className={`mt-3 text-lg ${accentText}`}>{role.title}</p>
            </Reveal>
          </div>
          <div className="space-y-12 lg:col-span-8">
            {role.groups.map((g) => (
              <Reveal key={g.name}>
                <h4 className={label}>{g.name}</h4>
                <ul className="mt-4 grid grid-cols-2 pl-px pt-px md:grid-cols-4">
                  {g.wins.map(({ icon: Icon, title, line }) => (
                    <li
                      key={title}
                      className={`group -ml-px -mt-px flex min-h-[11rem] flex-col justify-between border p-5 transition-colors duration-[700ms] hover:bg-amber-400 hover:text-zinc-950 ${rule}`}
                    >
                      <Icon className={`h-8 w-8 transition-colors group-hover:text-zinc-950 ${accentText}`} strokeWidth={1.4} aria-hidden />
                      <div>
                        <p className="font-display text-xl font-semibold uppercase leading-tight tracking-tight">
                          {title}
                        </p>
                        <p className="mt-1.5 text-sm opacity-70">{line}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
            {role.explorer && <ModuleExplorer />}
          </div>
        </article>
      ))}
    </Section>
  )
}
