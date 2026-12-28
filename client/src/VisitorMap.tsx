import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import landData from './land.json'
import { flag, type Audience } from './visitors.ts'

type Country = { x: number; y: number; dots: string }
const land: Record<string, Country> = landData
const names = new Intl.DisplayNames(['en'], { type: 'region' })
const origin = land.PH
// Light background arcs represent connections, not visitor records.
const routes = ['US','CA','MX','BR','CO','AR','CL','PE','JM','AU','NZ','ID','MY','JP','KR','IN','CN','BD','VN','KH','TH','PK','TR','KZ','AE','SA','IL','EG','ZA','KE','NG','GH','MA','GB','DE','PL','ES','IT','PT','FR','CH','SE','UA','FI','NO','RO','RU','IE','IS']
const emphasis = new Set(['US','CA','GB','DE','ES','FR','IT','AR','AU','BR','PH','ID','JP','CN','IN','RU','NZ','KR','MX'])
const faint = new Set(['GL','NG','MA','ML','SD','LY','DZ','CG','CD','ET','SA','MN','TD','AO','NE','BO','PY'])
const hits = Object.entries(land).flatMap(([code, region]) =>
  [...region.dots.matchAll(/M([\d.]+) ([\d.]+)/g)].map(match => ({ code, x: Number(match[1]), y: Number(match[2]) })))

function line(to: Country) {
  const dx = to.x - origin.x
  const hump = Math.min(125, Math.abs(dx) * .29 + 12)
  return 'M' + origin.x + ' ' + origin.y + 'Q' + (to.x + origin.x) / 2 + ' ' + (Math.min(origin.y, to.y) - hump) + ' ' + to.x + ' ' + to.y
}

export const VisitorMap = memo(function VisitorMap({ audience }: { audience: Audience }) {
  const [hover, setHover] = useState('')
  const map = useRef<HTMLDivElement>(null)
  const selected = land[hover]
  const inspecting = Boolean(hover)
  useEffect(() => {
    if (!inspecting) return
    function dismiss(e: PointerEvent | KeyboardEvent) {
      if ('key' in e ? e.key === 'Escape' : !map.current?.contains(e.target as Node)) setHover('')
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', dismiss)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', dismiss)
    }
  }, [inspecting])
  function inspect(event: ReactPointerEvent<SVGSVGElement>) {
    const frame = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - frame.left) * 572 / frame.width
    const y = (event.clientY - frame.top) * 254 / frame.height
    let code = ''
    let best = 70
    for (const dot of hits) {
      const distance = (x - dot.x)**2 + (y - dot.y)**2
      if (distance < best) { best = distance; code = dot.code }
    }
    setHover(code)
  }
  const visited = [...new Set(['PH', ...Object.keys(audience.counts)])].filter(code => land[code])
  const arcs = [...new Set([...routes, ...visited, hover])].filter(code => land[code] && code !== 'PH')
  const count = audience.counts[hover] || 0
  const occurrences = new Map<string, number>()
  return <div className="world" ref={map} onPointerLeave={e => { if (e.pointerType !== 'touch') setHover('') }}>
    <svg viewBox="0 0 572 254" onPointerMove={e => { if (e.pointerType !== 'touch') inspect(e) }} onPointerDown={inspect}
      tabIndex={0} onBlur={() => setHover('')}
      onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setHover('PH') }}
      onKeyDown={e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        e.preventDefault()
        const step = e.key === 'ArrowRight' ? 1 : -1
        setHover(visited[(Math.max(0, visited.indexOf(hover)) + step + visited.length) % visited.length])
      }}
      aria-label="Visitor map. Use the left and right arrow keys to explore countries." role="img">
      <g strokeLinecap="round" strokeWidth="1.95" fill="none" stroke="currentColor">
        {Object.entries(land).map(([code, country]) =>
          <path className="country" key={code} d={country.dots} stroke={hover === code ? 'var(--accent)' : 'currentColor'}
            opacity={hover === code || audience.counts[code] ? 1 : faint.has(code) ? .14 : emphasis.has(code) ? .76 : .48}/>)}
      </g>
      <g fill="none" strokeWidth=".54">
        {arcs.map((code,i) => <path className="arc" key={code} pathLength="1" style={{ animationDelay: (i%13)*.045 + 's' }}
          stroke={hover === code || audience.counts[code] ? 'var(--accent)' : 'currentColor'}
          strokeWidth={hover === code ? 1.4 : undefined}
          opacity={hover === code ? .95 : hover ? .10 : audience.counts[code] ? .62 : .23} d={line(land[code])}/>)}
      </g>
      {audience.visitors.map(visitor => {
        const point = land[visitor.country]
        // Keep existing dots mounted across presence polls, even when someone leaves.
        const alias = [visitor.country, visitor.hue, visitor.animal, visitor.you].join('-')
        const index = occurrences.get(alias) ?? 0
        occurrences.set(alias, index + 1)
        return point && <g key={alias + '-' + index} fill="var(--accent)">
          <circle cx={point.x} cy={point.y} r="2"/>
          <circle className="echo" cx={point.x} cy={point.y} r="4" stroke="var(--accent)" fill="none"/>
        </g>
      })}
    </svg>
    <div className="origin"><span className="dot live"/><span>PH</span></div>
    <div aria-live="polite" aria-atomic="true">
      {selected && <div className="map-tip" key={hover}
        style={{ left: 'clamp(98px, '+selected.x / 5.72+'%, 100% - 98px)', top: selected.y / 2.54+'%' }}>
        <span className="flag">{flag(hover)}</span> {names.of(hover)} <span>· {count} {count === 1 ? 'visitor' : 'visitors'}</span>
      </div>}
    </div>
  </div>
})
