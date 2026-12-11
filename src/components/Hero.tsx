import { ArrowDown, ArrowRight } from 'lucide-react'
import { profile } from '../data/profile'
import { Sculpture } from './Sculpture'
import { Letters } from './Kinetic'

const label = 'font-mono-strict text-[10px] uppercase tracking-[0.14em] text-zinc-600 sm:text-xs dark:text-zinc-400'

const button =
  'inline-flex h-[3.25rem] items-center justify-between gap-4 whitespace-nowrap border px-7 text-[15px] transition-colors'

const facts = [
  { value: '4+', label: 'Years' },
  { value: '2', label: 'Client sites' },
]

const delay = (n: number) => ({ animationDelay: `${n * 90}ms` })

export function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-[calc(100svh-4.25rem)] flex-col overflow-hidden px-5 md:min-h-[calc(100svh-5.5rem)] lg:px-14"
    >
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center py-8 md:py-12">
        <p className="relative z-10 flex items-center gap-3">
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400 ring-4 ring-amber-400/20" />
          <span className={label}>{profile.availability}</span>
        </p>

        <Sculpture className="relative -mb-8 -mr-7 ml-auto w-[min(250px,70vw)] md:absolute md:-right-6 md:top-[40%] md:m-0 md:w-[min(650px,47vw,80svh)] md:-translate-y-1/2" />

        <h1
          aria-label="I build digital experiences that move businesses forward."
          className="relative z-10 mt-5 text-[clamp(2.6rem,12.4vw,4.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.045em] text-zinc-900 [filter:drop-shadow(0_0_8px_var(--color-zinc-50))] md:mt-7 md:text-[clamp(3rem,min(6.9vw,11.5svh),6.6rem)] dark:text-zinc-100 dark:[filter:drop-shadow(0_2px_18px_var(--color-zinc-950))]">
          <span className="hero-line" style={delay(0)}>
            <Letters>I build digital </Letters>
          </span>
          <span
            className="hero-line text-transparent [-webkit-text-stroke:1.5px_var(--color-zinc-900)] md:pl-[1.15em] dark:[-webkit-text-stroke:1.5px_var(--color-zinc-100)]"
            style={delay(1)}
          >
            <Letters>experiences </Letters>
          </span>
          <span className="hero-line md:whitespace-nowrap" style={delay(2)}>
            <Letters>
              that move <br className="md:hidden" />
              businesses{' '}
            </Letters>
          </span>
          <span className="hero-line text-amber-600 md:pl-[1.15em] dark:text-amber-400" style={delay(3)}>
            <Letters>forward.</Letters>
          </span>
        </h1>

        <div className="relative z-10 mt-6 flex flex-col gap-5 md:mt-12 xl:flex-row xl:items-end xl:gap-14">
          <p className="max-w-[25rem] text-[15px] leading-relaxed text-zinc-600 md:text-[17px] dark:text-zinc-400">
            I'm <strong className="font-medium text-zinc-900 dark:text-zinc-100">{profile.name}</strong>, a Full Stack
            Developer building fast, thoughtful web products.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="#projects"
              className={`${button} border-amber-400 bg-amber-400 font-semibold text-zinc-950 hover:border-amber-300 hover:bg-amber-300`}
            >
              Explore my work <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href={profile.resume}
              target="_blank"
              rel="noreferrer"
              className={`${button} border-zinc-300 bg-zinc-50/70 font-medium hover:border-amber-500 dark:border-zinc-700 dark:bg-zinc-950/70`}
            >
              Download resume <ArrowDown className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <ul className="ml-auto hidden gap-9 xl:flex">
            {facts.map((f) => (
              <li key={f.label} className="border-l border-zinc-300 pl-4 dark:border-zinc-700">
                <b className="mb-1 block font-display text-[28px] font-semibold">{f.value}</b>
                <span className={label}>{f.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto hidden h-[4.25rem] w-full max-w-[1440px] items-center justify-between gap-4 border-t border-zinc-200 md:flex dark:border-zinc-800">
        <span className={label}>React · TypeScript · Next.js · Node.js</span>
        <span className={label}>Vadodara, India</span>
        <a href="#projects" className={`${label} hover:text-amber-600 dark:hover:text-amber-400`}>
          Scroll ↓
        </a>
      </div>
    </section>
  )
}
