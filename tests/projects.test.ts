import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProject } from '../server/api.ts'

const valid = { title: '  Portfolio ', description: 'Hello', technologies: ['React', ' React '], url: 'https://example.org' }

test('stores only intended fields and trims duplicate tags', () => {
  assert.deepEqual(parseProject({ ...valid, _id: 'ignore' }), {
    title: 'Portfolio', description: 'Hello', technologies: ['React'], url: valid.url,
  })
})

test('rejects invalid URLs and empty or malformed input', () => {
  for (const bad of [null, {}, { title: ' ' }, { description: ' ' }, { url: 'javascript:alert(1)' }, { technologies: [false] }, { title: { $gt: '' } }]) {
    assert.equal(parseProject(bad && Object.keys(bad).length ? { ...valid, ...bad } : bad), null)
  }
})
