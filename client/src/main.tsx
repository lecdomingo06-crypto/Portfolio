import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { ArrowUp, Check, ChevronDown, Copy, RotateCcw, Undo2 } from 'lucide-react'
import { email, github } from './content.ts'
import { Footer, Introduction } from './Introduction.tsx'
import { ProjectCards } from './Projects.tsx'
import { flag, me, nickname, useVisitors } from './visitors.ts'
import { followUps, homeQuestions, order, topics, wordDelay, type Topic, type Question } from './conversation.ts'
import './styles.css'

const currentPage = () => order.find(id => location.pathname === '/' + id)
const visitor = nickname(me)

function Signal() {
  return <span className="signal" aria-hidden="true">
    <i/><i/><i/><i/><i/><i/><i/><i/><i/>
  </span>
}

function Contact() {
  const [copied, setCopied] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setCopied('Email copied')
    } catch { setCopied('Select the address above to copy it.') }
  }
  return <div className="contact">
    <p><a href={'mailto:' + email}>{email}</a>
      <button onClick={copy} aria-label="Copy email address">{copied === 'Email copied' ? <Check size={15}/> : <Copy size={15}/>}</button></p>
    <a href={github} target="_blank" rel="noopener noreferrer">github.com/lecdomingo06-crypto ↗</a>
    <p className="muted" role="status">{copied}</p>
  </div>
}

function Prompt({ choose, ready, questions }: {
  choose: (question: Question) => void
  ready: boolean
  questions?: Question[]
}) {
  const options = questions ?? homeQuestions
  const [selected, setSelected] = useState(options[0])
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(ready ? selected.label.length : 0)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const submit = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()
  const { label } = selected
  const sendSelected = useCallback(() => {
    setTyped(selected.label.length)
    setOpen(false)
    choose(selected)
  }, [choose, selected])
  useEffect(() => {
    if (!ready || reduce || questions || typed >= label.length) return
    const timer = setTimeout(() => setTyped(n => n + 1), 38)
    return () => clearTimeout(timer)
  }, [ready, reduce, questions, typed, label])
  useEffect(() => {
    const dismiss = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || root.current?.closest('[inert]')) return
      if (e.key === 'Escape' && open) {
        e.preventDefault()
        setOpen(false)
        trigger.current?.focus()
      }
      if (e.key === 'Enter' && !e.repeat && !open && ready &&
          (e.target === document.body || (e.target instanceof HTMLElement && e.target.matches('.follow-up')))) {
        e.preventDefault()
        sendSelected()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('pointerdown', dismiss); window.removeEventListener('keydown', onKey, true) }
  }, [open, ready, sendSelected])
  function navigateChoices(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!ready || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    e.preventDefault()
    const items = root.current!.querySelectorAll<HTMLButtonElement>('.choices button')
    const index = Array.from(items).findIndex(item => item === document.activeElement)
    const step = e.key === 'ArrowDown' ? 1 : -1
    const target = index < 0 ? options.findIndex(q => q.id === selected.id) : (index + step + items.length) % items.length
    if (!open) flushSync(() => { setOpen(true); setTyped(label.length) })
    items[target]?.focus()
  }
  return <div className="prompt-area" ref={root} onKeyDown={navigateChoices} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <div className="prompt" data-open={open}>
      <button ref={trigger} className="prompt-text" disabled={!ready} aria-expanded={open} aria-controls="choices"
        title="Choose a question" aria-label="Choose a suggested question" onClick={() => { setOpen(!open); setTyped(label.length) }}>
        <Signal/>
        {!ready ? <span className="subtle">Choose a question…</span> :
          <><span className="prompt-copy" key={selected.id}>{reduce || questions ? label : label.slice(0,typed)}</span><i className="caret"/></>}
        <ChevronDown size={15} className="question-toggle" aria-hidden="true"/>
      </button>
      <button ref={submit} className="send" disabled={!ready} aria-label={'Send: ' + label} onClick={sendSelected}>
        <ArrowUp size={16} strokeWidth={2.2}/>
      </button>
    </div>
    <div id="choices" className="choices" role="group" aria-label="Suggested questions" inert={!open}>
      {options.map(option => <button key={option.id} aria-pressed={selected.id === option.id} onClick={() => {
        setSelected(option); setTyped(option.label.length); setOpen(false); submit.current?.focus({ preventScroll: true })
      }}>{option.label}{selected.id === option.id && <Check size={14}/>}</button>)}
    </div>
    {ready && <div className="hint mono">
      {questions && <span>Suggested next</span>}<span>Press ↵ to send</span>
    </div>}
  </div>
}

function Reply({ id, followUp, children }: { id: Topic; followUp?: string; children?: ReactNode }) {
  const { text, label, progress, status } = topics[id]
  const turn = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const words = useMemo(() => text.split(' '), [text])
  const [shown, setShown] = useState(reduce ? words.length : 0)
  useEffect(() => {
    if (reduce) { setShown(words.length); return }
    let count = 0
    function write() {
      setShown(++count)
      if (count < words.length) timer = window.setTimeout(write, wordDelay(words[count - 1]))
    }
    let timer = window.setTimeout(write, followUp ? 430 : 620)
    return () => window.clearTimeout(timer)
  }, [words, reduce, followUp])
  const complete = shown === words.length
  useEffect(() => {
    if (!followUp || !turn.current) return
    const section = turn.current
    section.focus({ preventScroll: true })
    const block = section.offsetHeight > window.innerHeight - 64 ? 'start' : 'nearest'
    section.scrollIntoView({ block, behavior: reduce ? 'instant' : 'smooth' })
  }, [followUp, reduce])

  const Heading = followUp ? 'h2' : 'h1'
  return <section ref={turn} className={followUp ? 'follow-up' : undefined}
    tabIndex={followUp ? -1 : undefined} aria-label={followUp}>
    <div className="visitor"><span className="flag">{flag(me.country)}</span> {visitor}</div>
    <Heading className="bubble">{followUp ?? label}</Heading>
    <div className="finding" role="status" data-phase={complete ? 'done' : shown ? 'writing' : 'thinking'}>
      <Signal/>
      {shown ? <span className="status-label">{status}</span> : <span className="thinking">{progress}</span>}
    </div>
    <p className="answer-text">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{words.map((word, i) => <span key={i}
        className={i < shown ? 'word' : 'word unspoken'}>{word}
        {!complete && i === shown - 1 && <i className="caret"/>}{i < words.length - 1 && ' '}
      </span>)}</span>
    </p>
    {/* Measure the full turn before scrolling, while keeping pending actions out of the tab order. */}
    {(complete || followUp) && <div className="reply-extras" inert={!complete}>
      {(id === 'projects' || id === 'experience') && <ProjectCards experience={id === 'experience'}/>}
      {id === 'contact' && <Contact/>}
      {children}
    </div>}
  </section>
}

function Answer({ id, back }: { id: Topic; back: () => void }) {
  const [asked, setAsked] = useState<Question[]>([])
  const reduce = useReducedMotion()
  function restart() {
    const reset = () => {
      flushSync(() => setAsked([]))
      document.querySelector<HTMLButtonElement>('.answer .prompt-text')?.focus({ preventScroll: true })
    }
    if (reduce || !document.startViewTransition) reset()
    else document.startViewTransition(reset)
  }
  const remaining = followUps(id, asked)
  const next = remaining.length
    ? <Prompt ready questions={remaining} choose={question => setAsked(previous => [...previous, question])}/>
    : <button className="back restart" onClick={restart}><RotateCcw size={14}/>Ask again</button>

  return <main className="answer">
    <button onClick={back} className="back"><Undo2 size={14}/>Back <span className="mono">ESC</span></button>
    <Reply id={id}>{!asked.length && next}</Reply>
    {asked.map((question, index) => <Reply key={question.id} id={question.id} followUp={question.label}>
      {index === asked.length - 1 && next}
    </Reply>)}
  </main>
}

function Portfolio() {
  const audience = useVisitors()
  const [id, setId] = useState(currentPage)
  const [ready, setReady] = useState(false)
  const [replay, setReplay] = useState(0)
  const finish = useCallback(() => setReady(true), [])
  const activeTransition = useRef<ViewTransition | null>(null)
  const changePage = useCallback((topic?: Topic, fromPrompt = false) => {
    const update = () => {
      flushSync(() => { setId(topic); finish() })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    activeTransition.current?.skipTransition()
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }
    // Capture the prompt and the real heading in their respective layouts.
    const root = document.documentElement
    root.dataset.navigation = fromPrompt ? 'send' : topic ? 'open' : 'back'
    const transition = document.startViewTransition(update)
    activeTransition.current = transition
    transition.finished.finally(() => {
      if (activeTransition.current !== transition) return
      activeTransition.current = null
      delete root.dataset.navigation
    })
  }, [finish])
  function send(topic: Topic, fromPrompt = true) {
    history.pushState({ portfolio: true }, '', '/' + topic)
    changePage(topic, fromPrompt)
  }
  const back = useCallback(() => {
    if (history.state?.portfolio) history.back()
    else { history.replaceState(null, '', '/'); changePage() }
  }, [changePage])
  useEffect(() => {
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    function restore() { changePage(currentPage()) }
    const keyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      if (currentPage()) back()
    }
    window.addEventListener('popstate', restore)
    window.addEventListener('keydown', keyDown)
    return () => {
      history.scrollRestoration = restoration
      window.removeEventListener('popstate', restore)
      window.removeEventListener('keydown', keyDown)
    }
  }, [back,changePage])
  return <div className="page">
    {id ? <Answer key={id} id={id} back={back}/> :
      <main key={replay} className="home">
        <Introduction audience={audience} about={() => send('about', false)} ready={ready} finish={finish}/>
        {ready && <button className="mono replay" onClick={() => { setReady(false); setReplay(n => n+1) }}>Replay</button>}
        <Prompt choose={question => send(question.id)} ready={ready}/>
        <Footer/>
      </main>}
  </div>
}

createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user"><Portfolio/></MotionConfig>)
