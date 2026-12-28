import express from 'express'
import { MongoClient } from 'mongodb'
import { featured } from '../shared/featured.ts'
import { createApi } from '../server/api.ts'
import { visitorApi } from '../server/visitors.ts'
import { hostedVisitors } from '../server/hosted-visitors.ts'

// Vercel owns the listener. Never start the laptop's MongoDB process or editor.
const app = express()
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method === 'POST' && req.get('sec-fetch-site') === 'cross-site') {
    return res.sendStatus(403)
  }
  next()
})

const uri = process.env.MONGODB_URI?.trim()
if (uri) {
  // Reuse the pool across requests served by this instance.
  const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 4000 })
  app.use('/api', createApi(client.db()))
} else {
  const store = process.env.BLOB_READ_WRITE_TOKEN ? hostedVisitors : undefined
  app.use(express.json({ limit: '12kb' }))
  app.use('/api', visitorApi(undefined, store))
  app.get('/api/portfolio', (_req, res) => { res.json(featured) })
  app.get('/api/health', (_req, res) => {
    res.json({ app: 'mern-portfolio', totals: store ? 'private blob' : 'off', presence: store ? 'runtime cache' : 'instance' })
  })
}
app.use((_req, res) => { res.status(404).json({ error: 'Unknown API route.' }) })

export default app
