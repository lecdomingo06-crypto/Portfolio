import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'motion/react'
import { ArrowUpRight, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Project, ProjectInput } from '../../shared/project.ts'
import { Cover } from './Cover.tsx'
import './editor.css'

type Editor = { action: 'create' } | { action: 'edit' | 'delete'; project: Project }

async function request<T>(path = '', method = 'GET', body?: ProjectInput): Promise<T> {
  const response = await fetch('/api/projects' + path, {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 204) return undefined as T
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Request failed.')
  return result
}

function ProjectDialog({ editor, close, onChange }: {
  editor: Editor
  close: () => void
  onChange: (project: Project, removed: boolean) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const project = editor.action === 'create' ? undefined : editor.project
  const removing = editor.action === 'delete'
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (removing && project) {
        await request('/' + project._id, 'DELETE')
        onChange(project, true)
      } else {
        const fields = new FormData(event.currentTarget)
        const read = (key: string) => String(fields.get(key) || '').trim()
        const technologies = read('technologies').split(',').map(tag => tag.trim()).filter(Boolean)
        if (technologies.length > 8 || technologies.some(tag => tag.length > 30)) {
          throw new Error('Use up to 8 technologies with 30 characters each.')
        }
        const saved = await request<Project>(project ? '/' + project._id : '', project ? 'PUT' : 'POST', {
          title: read('title'), description: read('description'), technologies, url: read('url'),
        })
        onChange(saved, false)
      }
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.')
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); if (!busy) close() }}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="dialog-title">{removing ? 'Delete project?' : project ? 'Edit project' : 'New project'}</h2>
          <button className="icon" type="button" aria-label="Close" onClick={close} disabled={busy}><X size={19}/></button>
        </div>
        {removing ? <p>This will permanently remove <strong>{project?.title}</strong> from your library.</p> : <>
          <label>Project name<input name="title" required maxLength={80} defaultValue={project?.title}/></label>
          <label>Description<textarea name="description" rows={3} required maxLength={500} defaultValue={project?.description}/></label>
          <label>Technologies<input name="technologies" placeholder="React, TypeScript, MongoDB" defaultValue={project?.technologies.join(', ')}/></label>
          <label>Project link (optional)<input name="url" type="url" maxLength={500} placeholder="https://" defaultValue={project?.url}/></label>
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="button secondary" disabled={busy} onClick={close}>Cancel</button>
          <button className={'button ' + (removing ? 'danger' : '')} disabled={busy}>
            {busy ? 'Working…' : removing ? 'Delete project' : 'Save project'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function App() {
  const [projects, setProjects] = useState<Project[]>([])
  const [status, setStatus] = useState<'loading' | 'online' | 'offline'>('loading')
  const [editor, setEditor] = useState<Editor | null>(null)
  async function loadProjects() {
    setStatus('loading')
    try {
      setProjects(await request<Project[]>())
      setStatus('online')
    } catch {
      setStatus('offline')
    }
  }
  useEffect(() => { void loadProjects() }, [])

  function update(project: Project, removed: boolean) {
    setProjects(current => {
      const others = current.filter(item => item._id !== project._id)
      return removed ? others : [project, ...others]
    })
  }
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="wrap flex justify-between items-center">
          <div className="brand flex items-center gap-2"><img width="34" height="34" src="/mark.svg" alt=""/>Portfolio editor</div>
          <span className={'status ' + status} role="status">
            {status === 'online' ? 'MongoDB connected' : status === 'offline' ? 'Offline' : 'Connecting…'}
          </span>
        </div>
      </header>
      <main className="wrap">
        <div className="title-row flex flex-wrap items-center justify-between gap-5">
          <h1>My projects<span>.</span></h1>
          <button className="button" onClick={() => setEditor({ action: 'create' })} disabled={status !== 'online'}>
            <Plus size={19}/>New project
          </button>
        </div>
        {status === 'offline' && <div className="empty"><p role="alert">Couldn’t load projects. Check your local server.</p>
          <button className="button secondary" onClick={loadProjects}>Try again</button></div>}
        {status === 'online' && !projects.length && <p className="empty">Your library is empty. Add your first project to get started.</p>}
        {projects.map(project => (
          <motion.article key={project._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Cover id={project._id}/>
            <div className="details flex flex-col items-start">
              <small>{project.portfolioKey ? 'Featured on portfolio' : 'Local only'}</small>
              <h2>{project.title}</h2>
              <p>{project.description}</p>
              <ul className="flex flex-wrap gap-2">
                {project.technologies.map(tag => <li key={tag}>{tag}</li>)}
              </ul>
              <div className="actions flex items-center gap-3 w-full">
                <button className="edit" onClick={() => setEditor({ action: 'edit', project })}><Pencil size={15}/>Edit project</button>
                {project.url && <a href={project.url} target="_blank" rel="noopener noreferrer">Visit<ArrowUpRight size={16}/></a>}
                <button className="icon ml-auto" aria-label={'Delete ' + project.title} title="Delete project" onClick={() => setEditor({ action: 'delete', project })}><Trash2 size={17}/></button>
              </div>
            </div>
          </motion.article>
        ))}
      </main>
      {editor && <ProjectDialog editor={editor} close={() => setEditor(null)} onChange={update}/>}
    </MotionConfig>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
