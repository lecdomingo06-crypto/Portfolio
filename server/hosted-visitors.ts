import { get, put, BlobPreconditionFailedError } from '@vercel/blob'
import { getCache } from '@vercel/functions'
import type { HostedVisitors } from './visitors.ts'

const storagePath = 'country-counts.json'
const presenceKey = 'oslecdomingo:presence:v1'
let snapshot: Record<string, number> = {}
let refreshAfter = 0

// A heartbeat only refreshes short-lived aliases. Only first visits write to Blob.
export const hostedVisitors: HostedVisitors = {
  async load() {
    const entries = await getCache().get(presenceKey).catch(() => null)
    return Array.isArray(entries) ? new Map(entries) : null
  },
  async save(guests) {
    await getCache().set(presenceKey, Array.from(guests), { ttl: 30 }).catch(() => {})
  },
  async counts(newCountry) {
    if (!newCountry && Date.now() < refreshAfter) return snapshot
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await get(storagePath, { access: 'private', useCache: false })
      if (current && current.statusCode !== 200) throw new Error('Cannot read totals')
      const counts: Record<string, number> = current ? await new Response(current.stream).json() : {}
      if (newCountry) {
        counts[newCountry] = (counts[newCountry] ?? 0) + 1
        try {
          await put(storagePath, JSON.stringify(counts), {
            access: 'private', contentType: 'application/json', addRandomSuffix: false,
            allowOverwrite: Boolean(current), ifMatch: current?.blob.etag,
          })
        } catch (error) {
          // A concurrent first visit may have created or updated the file.
          if (error instanceof BlobPreconditionFailedError || (!current && attempt === 0)) continue
          throw error
        }
      }
      snapshot = counts
      refreshAfter = Date.now() + 60_000
      return counts
    }
    throw new Error('Visit totals are busy')
  },
}
