import { animate, motion, type MotionValue, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'

/* A handful of text animations, each used in one place only. */

type WithChildren = ReactElement<{ children?: ReactNode }>

function plain(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child)
      if (!isValidElement(child)) return ''
      return child.type === 'br' ? ' ' : plain((child as WithChildren).props.children)
    })
    .join('')
}

/** Replace every word in the tree, keeping the elements (and their colours) around it. */
function mapWords(node: ReactNode, word: (text: string, key: string) => ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child)
        .split(/(\s+)/)
        .map((part, i) => (part.trim() ? word(part, `${part}-${i}`) : part))
    }
    if (!isValidElement(child)) return child
    const el = child as WithChildren
    return el.props.children == null ? el : cloneElement(el, undefined, mapWords(el.props.children, word))
  })
}

/** Hero: letters lift and change colour under the cursor. The heading carries its own aria-label. */
export function Letters({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden>
      {mapWords(children, (text, key) => (
        <span key={key} className="inline-block whitespace-nowrap">
          {Array.from(text).map((ch, i) => (
            <span key={i} className="k-ch">
              {ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

const ease = [0.22, 1, 0.36, 1] as const

/** Words rise out from behind a mask. */
export function MaskUp({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { margin: '0px 0px -10% 0px' })
  const reduced = useReducedMotion()
  let n = 0
  return (
    <span ref={ref}>
      <span className="sr-only">{plain(children)}</span>
      <span aria-hidden>
        {mapWords(children, (text, key) => (
          <span key={key} className="-mb-[0.1em] inline-block overflow-hidden pb-[0.1em] align-bottom">
            <motion.span
              className="inline-block"
              initial={false}
              animate={{ y: inView || reduced ? '0%' : '115%' }}
              transition={{ duration: 0.8, delay: n++ * 0.12, ease }}
            >
              {text}
            </motion.span>
          </span>
        ))}
      </span>
    </span>
  )
}

/** Letters flip down into place, like a departure board. */
export function Flip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { margin: '0px 0px -10% 0px' })
  const reduced = useReducedMotion()
  const shown = inView || reduced
  let n = 0
  return (
    <span ref={ref} className="[perspective:600px]">
      <span className="sr-only">{plain(children)}</span>
      <span aria-hidden>
        {mapWords(children, (text, key) => (
          <span key={key} className="inline-block whitespace-nowrap [transform-style:preserve-3d]">
            {Array.from(text).map((ch, i) => (
              <motion.span
                key={i}
                className="inline-block origin-top"
                initial={false}
                animate={{ rotateX: shown ? 0 : -100, opacity: shown ? 1 : 0 }}
                transition={{ duration: 0.5, delay: shown ? n++ * 0.04 : 0, ease }}
              >
                {ch}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </span>
  )
}

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ#%&/<>*+'

/** One word that decodes from random characters; hover to run it again. */
export function Scramble({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  const [text, setText] = useState(children)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (!inView || reduced) return
    let step = 0
    const id = setInterval(() => {
      step += 1
      const done = step / 3
      setText(
        Array.from(children, (ch, i) => (i < done ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(''),
      )
      if (done >= children.length) clearInterval(id)
    }, 35)
    return () => clearInterval(id)
  }, [inView, reduced, children, run])

  return (
    <span ref={ref} onPointerEnter={() => setRun((r) => r + 1)} className="relative inline-block whitespace-nowrap">
      <span className="sr-only">{children}</span>
      {/* the real word holds the width, so the line never jumps */}
      <span aria-hidden className="invisible">{children}</span>
      <span aria-hidden className="absolute left-0 top-0">{text}</span>
    </span>
  )
}

/** A figure such as "2000+" that counts up from zero. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  const target = parseInt(value, 10)
  const suffix = value.slice(String(target).length)
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!inView) return
    const controls = animate(0, target, { duration: reduced ? 0 : 1.6, ease, onUpdate: (v) => setN(Math.round(v)) })
    return () => controls.stop()
  }, [inView, reduced, target])

  return (
    <span ref={ref} className="tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden>
        {n}
        {suffix}
      </span>
    </span>
  )
}

/** A line that slides in sideways as the page scrolls. `from` is the start offset in percent. */
export function Drift({ from, children }: { from: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.45'] })
  const x = useTransform(scrollYProgress, [0, 1], [`${from}%`, '0%'])
  return (
    <span ref={ref} className="block">
      <motion.span className="block" style={reduced ? undefined : { x }}>
        {children}
      </motion.span>
    </span>
  )
}

function Word({ progress, from, to, children }: { progress: MotionValue<number>; from: number; to: number; children: string }) {
  const opacity = useTransform(progress, [from, to], [0.14, 1])
  const y = useTransform(progress, [from, to], ['0.25em', '0em'])
  return (
    <motion.span style={{ opacity, y }} className="k-word">
      {children}
    </motion.span>
  )
}

/** Statements: words light up one by one, driven by the scroll position. */
export function ScrollWords({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end 0.65'] })
  const total = plain(children).split(/\s+/).filter(Boolean).length
  let n = 0

  if (reduced) return <>{children}</>

  return (
    <span ref={ref}>
      <span className="sr-only">{plain(children)}</span>
      <span aria-hidden>
        {mapWords(children, (text, key) => {
          const i = n++
          return (
            <Word key={key} progress={scrollYProgress} from={i / (total + 2)} to={(i + 3) / (total + 2)}>
              {text}
            </Word>
          )
        })}
      </span>
    </span>
  )
}
