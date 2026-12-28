import { Router } from 'express'
import type { Db } from 'mongodb'

type VisitCount = { _id: string; count: number }
type Guest = { country: string; hue: number; animal: number; seen: number }
export type LiveGuests = Map<string, Guest>
export interface HostedVisitors {
  load: () => Promise<LiveGuests | null>
  save: (guests: LiveGuests) => Promise<void>
  counts: (newCountry?: string) => Promise<Record<string, number>>
}
type Weather = { temperature_2m: number; weather_code: number; is_day: number }

let forecast: Weather | null = null
let refreshAt = 0
async function cauayanWeather() {
  if (Date.now() < refreshAt) return forecast
  refreshAt = Date.now() + 60_000
  try {
    // Fixed public city forecast. No browser coordinates or identifiers are sent.
    const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=16.93&longitude=121.77&current=temperature_2m,weather_code,is_day', { signal: AbortSignal.timeout(4500) })
    if (!response.ok) return null
    const { current } = await response.json() as { current: Weather }
    if (Number.isFinite(current?.temperature_2m)) {
      forecast = current
      refreshAt = Date.now() + 900_000
    }
  } catch { /* Weather is optional, even on an offline laptop. */ }
  return forecast
}

export function visitorApi(db?: Db, hosted?: HostedVisitors) {
  const router = Router()
  const localGuests: LiveGuests = new Map()
  const visits = db?.collection<VisitCount>('portfolioVisitCounts')

  router.get('/weather', async (_req, res) => { res.json(await cauayanWeather()) })
  router.post('/presence', async (req, res) => {
    const { key, country, first, leaving } = req.body ?? {}
    if (typeof key !== 'string' || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/.test(key) ||
        typeof country !== 'string' || !/^[A-Z]{2}$/.test(country)) return res.sendStatus(400)
    const guests = await hosted?.load() ?? localGuests
    for (const [id, guest] of guests) if (Date.now() - guest.seen > 30_000) guests.delete(id)
    if (leaving) {
      guests.delete(key)
      await hosted?.save(guests)
      return res.sendStatus(204)
    }
    const existing = guests.get(key)
    if (!existing && guests.size >= 250) return res.sendStatus(429)
    const guest = existing ?? {
      country, hue: parseInt(key.slice(0, 2), 16) % 6,
      animal: parseInt(key.slice(2, 4), 16) % 10, seen: 0,
    }
    guest.seen = Date.now()
    guests.set(key, guest)
    const newVisit = !existing && first === true
    if (visits && newVisit) {
      await visits.updateOne({ _id: country }, { $inc: { count: 1 } }, { upsert: true })
    }
    const [totals, hostedCounts] = await Promise.all([
      visits ? visits.find().toArray() : [],
      hosted?.counts(newVisit ? country : undefined).catch(() => null),
      hosted?.save(guests),
    ])
    res.json({
      visitors: [...guests].map(([id, { country, animal, hue }]) => ({ country, animal, hue, you: id === key })),
      counts: hostedCounts ?? Object.fromEntries(totals.map(t => [t._id, t.count])),
      persistent: Boolean(visits || hostedCounts),
    })
  })
  return router
}
