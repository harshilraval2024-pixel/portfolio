import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { ArrowUpRight, Minus, Plus } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { accentText, label, muted, outline, Reveal, rule } from './Section'

interface Work {
  id: string
  name: string
  category: string
  tagline: string
  stack: string[]
  features: string[]
  url: string
  host: string
  /** tall full-page capture that scrolls inside the frame on hover */
  page: string
  /** seconds for the hover scroll to reach the bottom of the page */
  scroll: number
  study: { heading: string; body: string }[]
}

const works: Work[] = [
  {
    id: 'tatsat',
    name: 'Tatsat NRGS',
    category: 'Solar estimator & AI advisor · India · Client website',
    tagline: 'Power your future with solar.',
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'LLM tool-calling'],
    features: ['Savings calculator & quotes', 'AI advisor reads your bill', 'Admin panel for the team'],
    url: 'https://tatsatnrgs.com',
    host: 'tatsatnrgs.com',
    page: '/projects/tatsat-page.jpg',
    scroll: 11,
    study: [
      { heading: 'Problem', body: "Buyers want the price before they call." },
      { heading: 'Built', body: "Website, API with 40+ endpoints, admin." },
      { heading: 'My role', body: "Design and full stack, end to end." },
      { heading: 'Smart part', body: "AI reads electricity bills." },
      { heading: 'Key call', body: "Code does the maths, never the AI." },
      { heading: 'Guardrails', body: "Rate limits, daily caps, encrypted keys." },
    ],
  },
  {
    id: 'satva',
    name: 'Satva Children Hospital',
    category: 'Pediatric hospital · India · Client website',
    tagline: 'Where little hearts find big care.',
    stack: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL'],
    features: ['Book on WhatsApp in one tap', 'Admin panel for the hospital', 'Built to be found on Google'],
    url: 'https://satva-children-hospital.vercel.app',
    host: 'satva-children-hospital',
    page: '/projects/satva-page.jpg',
    scroll: 8,
    study: [
      { heading: 'Problem', body: "Parents need to book fast, on a phone." },
      { heading: 'Built', body: "Mobile-first site with WhatsApp booking." },
      { heading: 'My role', body: "Design and development, site and admin." },
      { heading: 'Key call', body: "Own admin panel, no outside CMS." },
    ],
  },
]

function Frame({ w }: { w: Work }) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 110, damping: 18 })
  const sy = useSpring(my, { stiffness: 110, damping: 18 })
  const rotateY = useTransform(sx, [-0.5, 0.5], [-5, 5])
  const rotateX = useTransform(sy, [-0.5, 0.5], [4, -4])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => {
    mx.set(0)
    my.set(0)
  }

  return (
    <div className="stage group relative [perspective:1400px]" onPointerMove={onMove} onPointerLeave={onLeave}>
      {/* accent plate that slides out from under the screen on hover */}
      <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 bg-amber-400 transition-transform duration-[800ms] group-hover:translate-x-6 group-hover:translate-y-6" />
      <motion.div style={{ rotateX, rotateY }} className={`relative border bg-zinc-900 ${rule}`}>
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-2.5 font-mono-strict text-[10px] uppercase tracking-[0.16em] text-zinc-400">
          <span className="truncate">{w.host}</span>
          <span className="hidden shrink-0 sm:inline">Hover to scroll ↓</span>
        </div>
        <div
          role="img"
          aria-label={`${w.name} website, scrolls on hover`}
          className="screen aspect-[16/10] w-full bg-white"
          style={{ backgroundImage: `url(${w.page})`, backgroundSize: '100% auto', backgroundPosition: '50% 0%', ['--dur' as string]: `${w.scroll}s` }}
        />
      </motion.div>
    </div>
  )
}

function Feature({ w, index }: { w: Work; index: number }) {
  const [open, setOpen] = useState(false)
  const flip = index % 2 === 1

  return (
    <article className={`border-t py-8 lg:py-10 ${rule}`}>
      <div className="mx-auto grid max-w-[1040px] items-center gap-7 lg:grid-cols-12 lg:gap-10">
        <Reveal className={`lg:col-span-6 ${flip ? '' : 'lg:order-2'}`}>
          <div className="mr-6">
            <Frame w={w} />
          </div>
        </Reveal>

        <Reveal className="lg:col-span-6">
          <span aria-hidden className={`block font-display text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-none ${outline}`}>
            0{index + 1}
          </span>
          <h3 className="mt-2 text-[clamp(1.5rem,2.6vw,2.25rem)] font-bold uppercase leading-[0.95] tracking-[-0.04em]">
            {w.name}
          </h3>
          <p className={`mt-2 ${label}`}>{w.category}</p>
          <p className="mt-2 text-base">{w.tagline}</p>

          <ul className="mt-4">
            {w.features.map((f) => (
              <li key={f} className={`flex gap-3 border-t py-2 text-sm ${rule} ${muted}`}>
                <span className={accentText}>→</span>
                {f}
              </li>
            ))}
          </ul>
          <p className={`border-t pt-3 font-mono-strict text-[11px] ${rule} ${muted}`}>{w.stack.join('  /  ')}</p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={w.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-11 items-center gap-3 bg-amber-400 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              Visit live site
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" aria-hidden />
            </a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={`study-${w.id}`}
              className={`inline-flex h-11 items-center gap-3 border px-4 text-sm font-medium transition-colors hover:border-amber-500 ${rule}`}
            >
              {open ? 'Close case study' : 'Read case study'}
              {open ? <Minus className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </Reveal>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`study-${w.id}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <dl className="mt-14 grid gap-x-10 gap-y-10 bg-zinc-100 p-7 sm:grid-cols-2 lg:grid-cols-3 lg:p-12 dark:bg-zinc-900">
              {w.study.map((s) => (
                <div key={s.heading} className="border-t border-amber-400 pt-4">
                  <dt className={label}>{s.heading}</dt>
                  <dd className="mt-3 font-display text-2xl font-medium leading-tight tracking-[-0.02em]">
                    {s.body}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  )
}

export function Showcase() {
  return (
    <div>
      {works.map((w, i) => (
        <Feature key={w.id} w={w} index={i} />
      ))}
    </div>
  )
}
