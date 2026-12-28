import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import test from 'node:test'
import { order } from '../client/src/conversation.ts'

test('Vercel rewrites each public page and leaves API and media paths alone', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.deepEqual(config.rewrites, order.map(id => ({ source: '/' + id, destination: '/index.html' })))
})

test('hosted API works without a local database and never enables the editor', async t => {
  delete process.env.MONGODB_URI
  delete process.env.BLOB_READ_WRITE_TOKEN
  const { default: app } = await import('../api/[endpoint].ts')
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const url = 'http://127.0.0.1:' + address.port + '/api/'
  const projects = await fetch(url + 'portfolio').then(r => r.json())
  assert.deepEqual(projects.map((p: { portfolioKey: string }) => p.portfolioKey), ['fgs', 'analista'])
  assert.equal((await fetch(url + 'projects', { method: 'POST' })).status, 404)
  const visit = (key: string, leaving = false) => fetch(url + 'presence', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ country: 'PH', key, leaving, first: true }),
  })
  assert.equal((await visit('invalid')).status, 400)
  const first = crypto.randomUUID()
  const second = crypto.randomUUID()
  await visit(first)
  const state = await visit(second).then(r => r.json())
  assert.equal(state.persistent, false)
  assert.equal(state.visitors.length, 2)
  assert.equal(state.visitors.filter((v: { you: boolean }) => v.you).length, 1)
  assert.deepEqual(state.counts, {})
  assert.equal((await visit(first, true)).status, 204)
  assert.equal((await visit(second).then(r => r.json())).visitors.length, 1)
})
