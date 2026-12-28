import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Layers, Play, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { featured, type FeaturedProject } from '../../shared/featured.ts'
import { caseStudies } from './content.ts'
import fgsLogo from './fgs-logo.svg'
import analistaLogo from './analista-logo.svg'
import windows from './stack-icons/windows11.svg'
import apache from './stack-icons/apache.svg'
import mysql from './stack-icons/mysql.svg'
import php from './stack-icons/php.svg'
import './case-study.css'

const projectLogos = { fgs: fgsLogo, analista: analistaLogo }
const wamp = new Map([['Windows', windows], ['Apache', apache], ['MySQL', mysql], ['PHP', php]])

function CaseStack({ technologies }: { technologies: string[] }) {
  const names = new Set(technologies.flatMap(name => name.toUpperCase() === 'WAMP' ? [...wamp.keys()] : [name]))
  return <ul className="case-stack">
    {[...names].map(name => <li key={name} data-tech={name}>
      {wamp.has(name) ? <img src={wamp.get(name)} alt="" width="18" height="18"/> : <Layers aria-hidden="true" size={16}/>}
      {name}
    </li>)}
  </ul>
}

function ProjectMedia({ project, controls = false, suspended = false }: {
  project: FeaturedProject
  controls?: boolean
  suspended?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduce = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const details = caseStudies[project.portfolioKey]
  const video = controls ? details.video : details.previewVideo ?? details.video
  const poster = '/media/' + project.portfolioKey + '.jpg'
  const showVideo = video && !failed && (controls || !reduce)

  useEffect(() => {
    const player = ref.current
    if (!player || controls || suspended) return

    // Play a preview only while enough of it is visible.
    let visible = false
    const syncPlayback = () => {
      if (visible && !document.hidden) {
        player.play().catch(() => { /* The poster stays visible if autoplay is blocked. */ })
      } else {
        player.pause()
      }
    }
    const threshold = 0.25
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= threshold
      syncPlayback()
    }, { threshold })
    observer.observe(player)
    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', syncPlayback)
      player.pause()
    }
  }, [controls, suspended, showVideo])

  if (!showVideo) return <img src={poster} alt={project.title + ' homepage'}/>
  return <video ref={ref} src={video} poster={poster} muted playsInline loop preload="metadata"
    controls={controls} autoPlay={controls && !reduce} onError={() => setFailed(true)}
    aria-hidden={!controls} aria-label={controls ? project.title + ' demo' : undefined}/>
}

function CaseDialog({ project, close }: { project: FeaturedProject; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const previousHeight = useRef<number | null>(null)
  const reduce = useReducedMotion()
  const [slide, setSlide] = useState(0)
  const [watching, setWatching] = useState(false)
  const details = caseStudies[project.portfolioKey]
  const gallery = details.gallery ?? []
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  function dismiss() {
    const dialog = ref.current!
    if (dialog.dataset.closing) return
    if (reduce) { close(); return }
    dialog.dataset.closing = 'true'
    // Keep the modal in the top layer until its fade and backdrop finish.
    Promise.allSettled(dialog.getAnimations().map(animation => animation.finished)).then(close)
  }

  function switchView() {
    previousHeight.current = body.current!.getBoundingClientRect().height
    setWatching(!watching)
  }
  useLayoutEffect(() => {
    const from = previousHeight.current
    previousHeight.current = null
    if (from === null || reduce) return
    const panel = body.current!
    const to = panel.getBoundingClientRect().height
    const animation = panel.animate([{ height: from + 'px' }, { height: to + 'px' }],
      { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' })
    return () => animation.cancel()
  }, [watching, reduce])

  return <dialog className="case-dialog" data-project={project.portfolioKey} ref={ref} aria-labelledby="case-title"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === ref.current) dismiss() }}>
    <button className="case-close" aria-label="Close case study" onClick={dismiss}><X size={17}/></button>
    <div className="case-inner">
      <header className="case-header">
        <div>
          <p className="case-context mono">{details.context}</p>
          <h2 id="case-title">{project.title}</h2>
          {details.video && <button className="case-switch" onClick={switchView} aria-controls="case-body">
            {watching ? <><ArrowLeft size={15}/>Back to case study</> : <><Play size={12} fill="currentColor"/>Watch demo</>}
          </button>}
        </div>
        <img className="case-logo" src={projectLogos[project.portfolioKey]} alt=""/>
      </header>
      <div className="case-body" id="case-body" ref={body}>
      {watching ? <div className="case-demo"><ProjectMedia project={project} controls/></div> : <div className="case-story">
      {gallery.length > 0 && <figure>
        <img src={gallery[slide].src} alt={gallery[slide].alt}/>
        <figcaption className="flex items-center justify-between gap-3">
          {gallery.length > 1 && <button className="icon" aria-label="Previous image" onClick={() => setSlide((slide+gallery.length-1)%gallery.length)}><ChevronLeft/></button>}
          <span aria-live="polite">{gallery[slide].alt}</span>
          {gallery.length > 1 && <button className="icon" aria-label="Next image" onClick={() => setSlide((slide+1)%gallery.length)}><ChevronRight/></button>}
        </figcaption>
      </figure>}
      <dl className="case-facts">
        <div><dt>My role</dt><dd>Solo full-stack developer</dd></div>
        <div><dt>Tech stack</dt><dd><CaseStack technologies={project.technologies}/></dd></div>
      </dl>
      <section>
        <h3>The challenge</h3>
        <p>{details.challenge}</p>
      </section>
      <section>
        <h3>What I built</h3>
        <p>{details.approach}</p>
        <dl className="case-features">
          {details.features.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>
      {project.url && <a className="case-link" href={project.url} target="_blank" rel="noopener noreferrer">
        Live project <ArrowUpRight size={15}/>
      </a>}
      </div>}
      </div>
    </div>
  </dialog>
}

export function ProjectCards({ experience = false }: { experience?: boolean }) {
  const [projects, setProjects] = useState<FeaturedProject[]>(featured)
  const [selected, setSelected] = useState<FeaturedProject | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/portfolio', { signal: controller.signal })
      .then(res => res.ok ? res.json() : null)
      .then((data: FeaturedProject[] | null) => {
        if (Array.isArray(data)) setProjects(data)
      })
      .catch(() => { /* The bundled case studies also work in a static preview. */ })
    return () => controller.abort()
  }, [])
  return <>
    <div className={experience ? 'work-list' : 'project-list'}>
      {projects.map(project => {
        const details = caseStudies[project.portfolioKey]
        return <button key={project.portfolioKey} className="project" onClick={() => setSelected(project)} aria-haspopup="dialog">
          {!experience && <span className="preview">
            <ProjectMedia project={project} suspended={selected !== null}/>
          </span>}
          <span className="caption"><strong>{details.shortName}</strong> {experience
            ? details.context + ' · ' + details.focus + ' · Solo full-stack developer'
            : project.description}</span>
          {!experience && <span className="case-action">View case study <ArrowUpRight size={13}/></span>}
        </button>
      })}
    </div>
    {selected && <CaseDialog project={selected} close={() => setSelected(null)}/>}
  </>
}
