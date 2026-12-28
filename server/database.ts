import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { MongoClient } from 'mongodb'

const localUri = 'mongodb://127.0.0.1:27017/mern_portfolio'
const mongoBin = process.env.MONGOD_PATH || join(process.env.LOCALAPPDATA ?? '', 'Programs', 'MongoDB', '8.0.40', 'bin', 'mongod.exe')

async function startLocalMongo(): Promise<ChildProcess> {
  const directory = resolve('.local/data')
  mkdirSync(directory, { recursive: true })
  const mongo = spawn(existsSync(mongoBin) ? mongoBin : 'mongod', [
    '--dbpath', directory, '--bind_ip', '127.0.0.1', '--port', '27017',
    '--wiredTigerCacheSizeGB', '0.25',
  ], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] })

  // Wait for this process to own the port before writing to any database.
  return new Promise((resolveStart, reject) => {
    const timer = setTimeout(() => {
      mongo.kill()
      reject(new Error('MongoDB did not start within 60 seconds.'))
    }, 60_000)
    mongo.once('error', () => {
      clearTimeout(timer)
      reject(new Error('Cannot start mongod. Set MONGOD_PATH or MONGODB_URI in .env.'))
    })
    mongo.once('exit', code => {
      clearTimeout(timer)
      reject(new Error('MongoDB exited (' + code + '). Check port 27017 and .local/data.'))
    })
    const lines = createInterface({ input: mongo.stdout })
    lines.on('line', line => {
      if (line.includes('Waiting for connections')) {
        clearTimeout(timer)
        resolveStart(mongo)
      } else if (/"s"\s*:\s*"[EF]"/.test(line)) console.error(line)
    })
  })
}

export async function openDatabase() {
  const uri = process.env.MONGODB_URI?.trim()
  const local = uri ? undefined : await startLocalMongo()
  const client = new MongoClient(uri || localUri, { serverSelectionTimeoutMS: 5000 })
  async function close() {
    if (local && local.exitCode === null && !local.signalCode) {
      const admin = client.db('admin')
      // Never shut down an independently managed server.
      const status = await admin.command({ serverStatus: 1 }).catch(() => null)
      if (status?.pid === local.pid) {
        // A clean shutdown closes the socket before replying.
        await admin.command({ shutdown: 1, force: true }).catch(() => {})
      }
    }
    await client.close()
  }
  try {
    await client.connect()
    const db = client.db()
    await db.command({ ping: 1 })
    return { db, local, close }
  } catch (error) {
    await client.close()
    if (local && local.exitCode === null) local.kill()
    throw error
  }
}
