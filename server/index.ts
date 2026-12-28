import { createServer } from 'node:http'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import express from 'express'
import { createApi, seedPortfolio } from './api.ts'
import { openDatabase } from './database.ts'

const port = Number(process.env.PORT ?? 5173)
const host = '127.0.0.1'
const url = 'http://' + host + ':' + port
const dev = process.argv.includes('--dev')
const app = express()
const server = createServer(app)
const stopFile = '.local/stop'
let vite: import('vite').ViteDevServer | undefined
let database: Awaited<ReturnType<typeof openDatabase>> | undefined
let stopCheck: NodeJS.Timeout | undefined
let stopping = false

async function stop() {
  if (stopping) return
  stopping = true
  clearInterval(stopCheck)
  server.close()
  server.closeAllConnections()
  await vite?.close()
  await database?.close()
}

async function openBrowser() {
  if (process.argv.includes('--open')) {
    const { spawn } = await import('node:child_process')
    spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true, stdio: 'ignore' }).unref()
  }
}

async function run() {
  const existing = await fetch(url + '/api/health', {
    signal: AbortSignal.timeout(1500), redirect: 'error',
  }).then(res => res.json()).catch(() => null)
  if (existing?.app === 'mern-portfolio') {
    console.log('Portfolio is already running at ' + url)
    await openBrowser()
    return
  }
  if (!dev && !existsSync('dist/index.html')) throw new Error('Run npm run build before npm start.')
  mkdirSync('.local', { recursive: true })
  rmSync(stopFile, { force: true })
  database = await openDatabase()
  if (database.local) {
    database.local.once('exit', () => {
      if (!stopping) {
        console.error('Local MongoDB stopped. Restart with npm run dev.')
        void stop()
      }
    })
    await seedPortfolio(database.db)
  }
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    const allowed = [host + ':' + port, 'localhost:' + port]
    const origin = req.get('origin')
    if (!allowed.includes(req.get('host') ?? '') ||
        (origin && !allowed.some(name => origin === 'http://' + name))) {
      return res.sendStatus(403)
    }
    next()
  })
  app.use('/api', createApi(database.db, dev))

  if (dev) {
    const { createServer: createViteServer } = await import('vite')
    vite = await createViteServer({ server: { middlewareMode: true, ws: { server }, host, port } })
    app.use(vite.middlewares)
  } else {
    app.use(express.static('dist'))
    app.get(['/projects', '/about', '/stack', '/ai', '/experience', '/contact'], (_req, res) => {
      res.sendFile('index.html', { root: 'dist' })
    })
  }
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => resolve())
  })
  console.log('Portfolio ready at ' + url + '   |   MongoDB connected')
  console.log('Press Ctrl+C or run npm run stop in another terminal to stop.')
  stopCheck = setInterval(() => {
    if (existsSync(stopFile)) {
      rmSync(stopFile, { force: true })
      void stop()
    }
  }, 500)
  await openBrowser()
}

process.once('SIGINT', () => void stop())
process.once('SIGTERM', () => void stop())
run().catch(async error => {
  console.error(error.message)
  process.exitCode = 1
  await stop()
})
