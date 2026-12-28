import { visitorApi } from './visitors.ts'
import express from 'express'
import { ObjectId, type Db } from 'mongodb'
import type { ProjectInput } from '../shared/project.ts'
import { featured, projectIds, type ProjectId } from '../shared/featured.ts'

type Record = ProjectInput & { updatedAt: Date; portfolioKey?: ProjectId }

export function parseProject(input: unknown): ProjectInput | null {
  if (!input || typeof input !== 'object') return null
  const fields = input as Partial<ProjectInput>
  const { title, description, technologies, url = '' } = fields
  if (typeof title !== 'string' || typeof description !== 'string' ||
      typeof url !== 'string' || !Array.isArray(technologies)) return null
  if (!title.trim() || title.length > 80 || !description.trim() || description.length > 500 ||
      url.length > 500 || technologies.length > 8 ||
      technologies.some(t => typeof t !== 'string' || !t.trim() || t.length > 30)) return null
  if (url.trim() && (!URL.canParse(url) || !['https:', 'http:'].includes(new URL(url).protocol))) return null
  return {
    title: title.trim(), description: description.trim(), url: url.trim(),
    technologies: [...new Set(technologies.map(t => t.trim()))],
  }
}

// Seed only this app's local database. Existing projects and edits are preserved.
export async function seedPortfolio(db: Db) {
  const settings = db.collection<{ _id: string }>('portfolioSettings')
  const key = { _id: 'featured-projects-v1' }
  if (await settings.findOne(key)) return
  const projects = db.collection<Record>('projects')
  for (const project of featured) {
    await projects.updateOne({ portfolioKey: project.portfolioKey },
      { $setOnInsert: { ...project, updatedAt: new Date() } }, { upsert: true })
  }
  await settings.updateOne(key, { $setOnInsert: key }, { upsert: true })
}

export function createApi(db: Db, editing = false) {
  const api = express.Router()
  const projects = db.collection<Record>('projects')
  api.use(express.json({ limit: '12kb' }))
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.use(visitorApi(db))
  api.get('/health', async (_req, res) => {
    await db.command({ ping: 1 })
    res.json({ app: 'mern-portfolio', database: 'connected' })
  })
  api.get('/portfolio', async (_req, res) => {
    const entries = await projects.find({ portfolioKey: { $in: [...projectIds] } }, {
      projection: { _id: 0, title: 1, description: 1, portfolioKey: 1, technologies: 1, url: 1 },
    }).toArray()
    if (!entries.length && !await db.collection<{ _id: string }>('portfolioSettings').findOne({ _id: 'featured-projects-v1' })) {
      return res.json(featured)
    }
    res.json(projectIds.flatMap(key => entries.filter(p => p.portfolioKey === key).slice(0, 1)))
  })
  // The unlisted development editor and its write endpoints stay out of the preview.
  api.use('/projects', (_req, res, next) => {
    if (editing) next()
    else res.sendStatus(404)
  })
  api.get('/projects', async (_req, res) => {
    res.json(await projects.find().sort({ updatedAt: -1, _id: -1 }).toArray())
  })
  api.post('/projects', async (req, res) => {
    const data = parseProject(req.body)
    if (!data) return res.status(400).json({ error: 'Check the project fields and try again.' })
    const record = { ...data, updatedAt: new Date() }
    const { insertedId } = await projects.insertOne(record)
    res.status(201).json({ ...record, _id: insertedId })
  })
  api.param('id', (_req, res, next, id: string) => {
    if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ error: 'Invalid project ID.' })
    next()
  })
  api.put('/projects/:id', async (req, res) => {
    const data = parseProject(req.body)
    if (!data) return res.status(400).json({ error: 'Check the project fields and try again.' })
    const filter = { _id: new ObjectId(req.params.id) }
    const updated = await projects.findOneAndUpdate(filter, { $set: { ...data, updatedAt: new Date() } }, { returnDocument: 'after' })
    if (!updated) return res.status(404).json({ error: 'Project no longer exists.' })
    res.json(updated)
  })
  api.delete('/projects/:id', async (req, res) => {
    const result = await projects.deleteOne({ _id: new ObjectId(req.params.id) })
    if (!result.deletedCount) return res.status(404).json({ error: 'Project no longer exists.' })
    res.sendStatus(204)
  })
  api.use((_req, res) => { res.status(404).json({ error: 'Unknown API route.' }) })
  const handleError: express.ErrorRequestHandler = (error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) {
      res.status(error.status).json({ error: 'Invalid JSON request or request too large.' })
      return
    }
    console.error(error.name, error.code)
    res.status(503).json({ error: 'Database unavailable. Check the server and try again.' })
  }
  api.use(handleError)
  return api
}
