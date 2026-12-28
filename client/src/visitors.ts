import { useEffect, useState } from 'react'
import zones from './zone-country.json'

export type Guest = { country: string; animal: number; hue: number; you: boolean }
export type Audience = { visitors: Guest[]; counts: Record<string, number> }
const tones = ['Blue', 'Tangerine', 'Gold', 'Violet', 'Teal', 'Rose']
const animals = ['Ocelot', 'Ibex', 'Toucan', 'Otter', 'Robin', 'Tarsier', 'Panda', 'Gecko', 'Falcon', 'Finch']
export function nickname(guest: Guest) { return tones[guest.hue] + ' ' + animals[guest.animal] }
export const flag = (code: string) => code === 'ZZ' ? '🌐' : String.fromCodePoint(...Array.from(code, letter => letter.charCodeAt(0) + 127397))

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
const country = (zones as Record<string, string>)[zone] ?? 'ZZ'
const key = crypto.randomUUID()
export const me: Guest = { country, hue: parseInt(key.slice(0, 2), 16) % 6, animal: parseInt(key.slice(2, 4), 16) % 10, you: true }

export function useVisitors() {
  const [audience, setAudience] = useState<Audience>({ visitors: [me], counts: {} })
  useEffect(() => {
    let stopped = false
    let registered = false
    let pending = false
    async function update() {
      if (document.hidden || pending || stopped) return
      pending = true
      let first = false
      try { first = !registered && !localStorage.getItem('visited-oslec') } catch { /* private mode */ }
      try {
        const response = await fetch('/api/presence', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, country, first }), signal: AbortSignal.timeout(6000),
        })
        if (!response.ok || stopped) return
        const data: Audience & { persistent?: boolean } = await response.json()
        if (!data.visitors?.length || !data.counts) return
        setAudience(data)
        registered = true
        if (first && data.persistent !== false) localStorage.setItem('visited-oslec', 'yes')
      } catch { /* Keep the page usable in a standalone preview. */ }
      finally { pending = false }
    }
    const leave = () => {
      const payload = new Blob([JSON.stringify({ key, country, leaving: true })], { type: 'application/json' })
      navigator.sendBeacon('/api/presence', payload)
    }
    void update()
    const interval = window.setInterval(update, 15000)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('pagehide', leave)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('pagehide', leave)
      clearInterval(interval)
    }
  }, [])
  return audience
}
