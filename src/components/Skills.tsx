import { Scramble } from './Kinetic'
import { motion } from 'framer-motion'
import { BrainCircuit, CheckCheck, Move, Radio, Sparkles, Webhook, Wrench, type LucideIcon } from 'lucide-react'
import {
  siBabel,
  siBootstrap,
  siCss,
  siCursor,
  siExpress,
  siFastapi,
  siFormik,
  siGit,
  siGithubactions,
  siGithubcopilot,
  siGooglegemini,
  siGooglemaps,
  siHtml5,
  siJavascript,
  siJsonwebtokens,
  siMobx,
  siMongodb,
  siMysql,
  siNextdotjs,
  siNodedotjs,
  siNpm,
  siPostgresql,
  siPrisma,
  siPytest,
  siReact,
  siRedux,
  siRender,
  siSocketdotio,
  siSqlalchemy,
  siTailwindcss,
  siTypescript,
  siVercel,
  siWebpack,
  type SimpleIcon,
} from 'simple-icons'
import { label, outline, rule, Section } from './Section'

/** A brand mark where one exists; a plain line icon for concepts and brands the set doesn't carry. */
type Skill = [name: string, mark: SimpleIcon | LucideIcon]

const groups: { title: string; core?: boolean; items: Skill[] }[] = [
  {
    title: 'Frontend',
    core: true,
    items: [
      ['React.js', siReact],
      ['TypeScript', siTypescript],
      ['JavaScript', siJavascript],
      ['Next.js', siNextdotjs],
      ['HTML5', siHtml5],
      ['CSS3', siCss],
      ['Tailwind CSS', siTailwindcss],
      ['Bootstrap', siBootstrap],
      ['Drag & Drop', Move],
      ['Google Maps', siGooglemaps],
    ],
  },
  {
    title: 'State & Forms',
    items: [
      ['MobX', siMobx],
      ['Redux', siRedux],
      ['Formik', siFormik],
      ['Yup', CheckCheck],
    ],
  },
  {
    title: 'Backend',
    items: [
      ['Node.js', siNodedotjs],
      ['Express.js', siExpress],
      ['FastAPI', siFastapi],
      ['REST APIs', Webhook],
      ['JWT Auth', siJsonwebtokens],
      ['Socket.io', siSocketdotio],
    ],
  },
  {
    title: 'Database',
    items: [
      ['MySQL', siMysql],
      ['PostgreSQL', siPostgresql],
      ['MongoDB', siMongodb],
      ['Prisma', siPrisma],
      ['SQLAlchemy', siSqlalchemy],
    ],
  },
  {
    title: 'Real-time & AI',
    items: [
      ['Ably', Radio],
      ['LLM integration', BrainCircuit],
      ['Tool-calling', Wrench],
      ['Gemini API', siGooglegemini],
      ['ChatGPT API', Sparkles],
      ['Cursor AI', siCursor],
      ['GitHub Copilot', siGithubcopilot],
    ],
  },
  {
    title: 'Tooling',
    items: [
      ['Git', siGit],
      ['GitHub Actions', siGithubactions],
      ['Pytest', siPytest],
      ['Webpack', siWebpack],
      ['Babel', siBabel],
      ['npm', siNpm],
      ['Vercel', siVercel],
      ['Render', siRender],
    ],
  },
]

/** Black or white, whichever reads better on the brand colour. */
function inkOn(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#111315' : '#ffffff'
}

function Tile({ skill: [name, mark], index }: { skill: Skill; index: number }) {
  const brand = 'path' in mark ? mark.hex : 'd98255'
  const Line = 'path' in mark ? null : (mark as LucideIcon)

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.9, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      style={{ ['--brand' as string]: `#${brand}`, ['--on-brand' as string]: inkOn(brand) }}
      className={`group relative isolate -ml-px -mt-px flex aspect-square flex-col items-center justify-center gap-1.5 overflow-hidden border px-1 text-center transition-colors duration-[700ms] ease-[cubic-bezier(.22,1,.36,1)] hover:text-[var(--on-brand)] ${rule}`}
    >
      {/* the brand colour floods the tile from below */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 translate-y-full bg-[var(--brand)] opacity-0 transition-[translate,opacity] duration-[800ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0 group-hover:opacity-100"
      />
      <span className="transition-transform duration-[800ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-1 group-hover:scale-110">
        {Line ? (
          <Line className="h-6 w-6" strokeWidth={1.5} aria-hidden />
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden>
            <path d={(mark as SimpleIcon).path} />
          </svg>
        )}
      </span>
      <span className="font-mono-strict text-[9px] uppercase leading-tight tracking-[0.04em]">{name}</span>
    </motion.li>
  )
}

export function Skills() {
  return (
    <Section
      id="skills"
      index="04"
      kicker="Expertise"
      title={
        <>
          <Scramble>What</Scramble> <Scramble>I</Scramble>{' '}
          <span className={outline}>
            <Scramble>work</Scramble> <Scramble>with</Scramble>
          </span>
        </>
      }
    >
      {groups.map((g) => (
        <div key={g.title} className={`grid gap-4 border-t py-6 lg:grid-cols-12 ${rule}`}>
          <div className="lg:col-span-3">
            <div className="lg:sticky lg:top-32">
              <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] font-bold uppercase leading-none tracking-[-0.025em]">
                {g.title}
              </h3>
              <p className={`mt-2 ${label}`}>
                {String(g.items.length).padStart(2, '0')} skills{g.core && ' · Core strength'}
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-4 content-start pl-px pt-px sm:grid-cols-6 md:grid-cols-8 lg:col-span-9 xl:grid-cols-10">
            {g.items.map((skill, i) => (
              <Tile key={skill[0]} skill={skill} index={i} />
            ))}
          </ul>
        </div>
      ))}
    </Section>
  )
}
