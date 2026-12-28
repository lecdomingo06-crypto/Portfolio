import assert from 'node:assert/strict'
import test from 'node:test'
import { followUps, homeQuestions, order, topics, wordDelay, type Topic, type Question } from '../client/src/conversation.ts'

test('the starting prompt and the four project questions stay in the intended order', () => {
  assert.equal(homeQuestions[0].id, 'projects')
  assert.deepEqual(followUps('projects', []).map(q => q.id), ['stack', 'ai', 'experience', 'contact'])
})

test('the next suggestion depends on the last answer', () => {
  const options = followUps('projects', [])
  const after = (id: Topic) => followUps('projects', options.filter(q => q.id === id))[0].id
  assert.equal(after('ai'), 'stack')
  assert.equal(after('stack'), 'ai')
  assert.equal(after('experience'), 'contact')
})

test('every path ends with no missing or repeated suggestions', () => {
  for (const first of order) {
    const available = order.filter(id => id !== first && !(first === 'projects' && id === 'about'))
    function walk(asked: Question[]) {
      const next = followUps(first, asked)
      const remaining = available.filter(id => !asked.some(q => q.id === id))
      assert.deepEqual(next.map(q => q.id).sort(), remaining.sort())
      for (const question of next) walk([...asked, question])
    }
    walk([])
  }
})

test('reply timing pauses at punctuation and keeps each answer short', () => {
  assert.ok(wordDelay('code.') > wordDelay('code,'))
  assert.ok(wordDelay('code,') > wordDelay('code'))
  for (const { text } of Object.values(topics)) {
    const duration = text.split(' ').slice(0, -1).reduce((sum, word) => sum + wordDelay(word), 0)
    assert.ok(duration < 2800, 'Check reading speed for ' + text)
  }
})
