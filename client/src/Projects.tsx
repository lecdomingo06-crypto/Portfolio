import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { featured, type FeaturedProject } from '../../shared/featured.ts'
import { caseStudies } from './content.ts'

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

  function switchView(demo: boolean) {
    if (demo === watching) return
    previousHeight.current = body.current!.getBoundingClientRect().height
    setWatching(demo)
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

  return <dialog className="case-dialog" ref={ref} aria-labelledby="case-title"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === ref.current) dismiss() }}>
    <div className="case-inner">
      <header className="case-header">
        <div>
          <p className="case-context">{details.context}</p>
          <h2 id="case-title">{project.title}</h2>
        </div>
        <button className="icon" aria-label="Close case study" onClick={dismiss}><X size={17}/></button>
      </header>
      {details.video && <div className="case-switch" role="group" aria-label="Project view">
        <button aria-pressed={!watching} onClick={() => switchView(false)}>Case study</button>
        <button aria-pressed={watching} onClick={() => switchView(true)}><Play size={13}/>Watch demo</button>
      </div>}
      <div className="case-body" ref={body}>
      {watching ? <ProjectMedia project={project} controls/> : <>
      {gallery.length > 0 && <figure>
        <img src={gallery[slide].src} alt={gallery[slide].alt}/>
        <figcaption className="flex items-center justify-between gap-3">
          {gallery.length > 1 && <button className="icon" aria-label="Previous image" onClick={() => setSlide((slide+gallery.length-1)%gallery.length)}><ChevronLeft/></button>}
          <span aria-live="polite">{gallery[slide].alt}</span>
          {gallery.length > 1 && <button className="icon" aria-label="Next image" onClick={() => setSlide((slide+1)%gallery.length)}><ChevronRight/></button>}
        </figcaption>
      </figure>}
      <div className="case-text">
        <p>{details.challenge}</p>
        <dl className="case-facts">
          <div><dt>My role</dt><dd>Solo full-stack developer</dd></div>
          <div><dt>Tech stack</dt><dd>{project.technologies.join(', ')}</dd></div>
        </dl>
        <h3>What I built</h3>
        <p>{details.approach}</p>
        <ul className="features">{details.features.map(item => <li key={item}>{item}</li>)}</ul>
        {(project.url || details.repository) && <div className="case-links flex flex-wrap gap-4">
          {project.url && <a href={project.url} target="_blank" rel="noopener noreferrer">Live project <ArrowUpRight size={16}/></a>}
          {details.repository && <a href={details.repository} target="_blank" rel="noopener noreferrer">GitHub repository <ArrowUpRight size={16}/></a>}
        </div>}
      </div>
      </>}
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
