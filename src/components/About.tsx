import { ScrollWords } from './Kinetic'
import { accentText, label, muted, outline, Reveal, rule, Section } from './Section'

const highlights = [
  {
    title: 'Frontend architecture',
    body: 'Reusable hooks. Shared components.',
  },
  {
    title: 'Scheduling & calendars',
    body: 'Drag, drop, no surprises.',
  },
  {
    title: 'Real-time interfaces',
    body: 'Chat and updates, instantly.',
  },
  {
    title: 'Business workflows',
    body: 'Invoices, pay rates, reports.',
  },
] as const

const education = [
  { school: 'Sigma Institute of Engineering', degree: 'Bachelor of Information Technology', years: '2019 – 2022', score: 'CGPA 8.17' },
  { school: 'Government Polytechnic Gandhinagar', degree: 'Diploma in Information Technology', years: '2016 – 2019', score: 'CGPA 7.76' },
] as const

export function About() {
  return (
    <Section
      id="about"
      index="03"
      kicker="About"
      title={
        <>
          How I <span className={outline}>build</span>
        </>
      }
    >
      <Reveal>
        <p className="max-w-5xl font-display text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.1] tracking-[-0.035em]">
          <ScrollWords>
              I turn <span className={accentText}>complicated workflows</span> into screens people enjoy using.
          </ScrollWords>
        </p>
      </Reveal>

      <ul className="mt-20 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
        {highlights.map((h, i) => (
          <li key={h.title}>
            <Reveal delay={i * 0.08} className={`group h-full border-t pb-12 pt-5 transition-colors duration-[700ms] hover:border-amber-400 ${rule}`}>
              <span className={`font-mono-strict text-xs ${accentText}`}>0{i + 1}</span>
              <h3 className="mt-8 text-2xl font-semibold leading-tight tracking-tight">
                {h.title}
              </h3>
              <p className={`mt-4 text-[15px] leading-relaxed ${muted}`}>{h.body}</p>
            </Reveal>
          </li>
        ))}
      </ul>

      <h3 className={`mt-8 ${label}`}>Education</h3>
      <ul className={`mt-4 border-b ${rule}`}>
        {education.map((e) => (
          <li key={e.school} className={`grid gap-1 border-t py-5 lg:grid-cols-12 lg:items-baseline ${rule}`}>
            <span className={`font-mono-strict text-xs lg:col-span-3 ${muted}`}>{e.years}</span>
            <span className="font-display text-xl font-semibold tracking-tight lg:col-span-5">
              {e.degree}
            </span>
            <span className={`text-[15px] lg:col-span-4 lg:text-right ${muted}`}>
              {e.school} · {e.score}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}
