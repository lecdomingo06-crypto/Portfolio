import test from 'node:test'
import assert from 'node:assert/strict'
import { featured, projectIds } from '../shared/featured.ts'
import { caseStudies } from '../client/src/content.ts'
import { parseProject } from '../server/api.ts'

test('only FGS and Analista have featured entries and complete case studies', () => {
  assert.deepEqual(projectIds, ['fgs', 'analista'])
  assert.deepEqual(featured.map(p => p.portfolioKey), projectIds)
  for (const item of featured) {
    assert.ok(parseProject(item))
    const study = caseStudies[item.portfolioKey]
    assert.ok(study.approach && study.challenge && study.features.length)
    assert.ok(item.technologies.includes('WAMP'))
  }
})

test('local editor input cannot promote an arbitrary project to the portfolio', () => {
  const result = parseProject({ ...featured[0], portfolioKey: 'other', _id: 'fake' })
  assert.ok(result)
  assert.equal('portfolioKey' in result, false)
  assert.equal('_id' in result, false)
})
