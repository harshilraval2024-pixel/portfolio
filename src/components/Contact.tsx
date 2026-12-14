import { Drift } from './Kinetic'
import { Check, Copy } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { profile } from '../data/profile'
import { accentText, label, muted, outline, Reveal, rule } from './Section'

const EMAIL = profile.email

const links = [
  { name: 'LinkedIn', href: profile.linkedin, note: '↗' },
  { name: 'GitHub', href: profile.github, note: '↗' },
  { name: 'Resume (PDF)', href: profile.resume, note: '↓' },
  { name: profile.phoneDisplay, href: `tel:${profile.phone}`, note: '→' },
]

const field =
  'w-full border-0 border-b bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-zinc-500 focus:border-amber-400 focus-visible:border-b-2 ' +
  rule

export function Contact() {
  const [status, setStatus] = useState<'idle' | 'sent'>('idle')
  const [copied, setCopied] = useState(false)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const message = String(data.get('message') ?? '').trim()
    const subject = encodeURIComponent(`Portfolio inquiry from ${name || 'visitor'}`)
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\n${message}`,
    )
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`
    setStatus('sent')
    form.reset()
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="contact" className={`border-t px-5 pb-20 pt-24 lg:px-14 lg:pt-32 ${rule}`}>
      <div className="mx-auto max-w-[1440px]">
        <Reveal>
          <p className={label}>
            <span className={`mr-3 ${accentText}`}>05</span>Contact
          </p>
          <h2 className="mt-8 text-[clamp(2.6rem,8.4vw,8rem)] font-bold uppercase leading-[0.93] tracking-[-0.05em]">
            <Drift from={-18}>
              Have a product <span className={outline}>idea?</span>
            </Drift>
            <Drift from={18}>Let's build something</Drift>
            <Drift from={-18}>
              <span className={accentText}>meaningful.</span>
            </Drift>
          </h2>
        </Reveal>

        <Reveal className={`mt-16 flex flex-wrap items-center justify-between gap-6 border-y py-8 ${rule}`}>
          <a
            href={`mailto:${EMAIL}`}
            className="break-all font-display text-[clamp(1.35rem,4vw,3.5rem)] font-semibold tracking-[-0.03em] transition-colors hover:text-amber-600 dark:hover:text-amber-400"
          >
            {EMAIL}
          </a>
          <button
            type="button"
            onClick={() => void copyEmail()}
            className={`inline-flex h-11 items-center gap-2 border px-5 text-sm transition-colors hover:border-amber-500 ${rule}`}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy email'}
          </button>
        </Reveal>

        <div className="mt-16 grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className={`text-[17px] leading-relaxed ${muted}`}>
              Hiring, or need something built? Say hello.
            </p>
            <ul className={`mt-8 border-b ${rule}`}>
              {links.map((l) => (
                <li key={l.name} className={`border-t ${rule}`}>
                  <a
                    href={l.href}
                    {...(l.href.startsWith('tel:') ? {} : { target: '_blank', rel: 'noreferrer' })}
                    className="group flex items-center justify-between py-4 font-display text-xl font-semibold transition-colors hover:text-amber-600 dark:hover:text-amber-400"
                  >
                    <span className="transition-transform duration-[700ms] group-hover:translate-x-2">{l.name}</span>
                    <span aria-hidden className={accentText}>{l.note}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className={`mt-6 ${label}`}>{profile.location}</p>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 lg:col-start-6">
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              <label>
                <span className={label}>Name</span>
                <input name="name" required autoComplete="name" placeholder="Your name" className={field} />
              </label>
              <label>
                <span className={label}>Email</span>
                <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={field} />
              </label>
              <label className="sm:col-span-2">
                <span className={label}>Message</span>
                <textarea name="message" required rows={4} placeholder="Role or project, timeline, tech stack…" className={`resize-y ${field}`} />
              </label>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <button
                type="submit"
                className="inline-flex h-14 items-center gap-6 bg-amber-400 px-8 font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
              >
                Send message <span aria-hidden>→</span>
              </button>
              {status === 'sent' && <p className={`text-sm ${accentText}`}>Opening your mail client…</p>}
            </div>
            <p className={`mt-5 text-sm ${muted}`}>Opens your email app. Nothing is stored here.</p>
          </form>
        </div>
      </div>
    </section>
  )
}
