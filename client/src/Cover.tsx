import { memo } from 'react'

// Layers of elliptical rings form a different cover for each project.
export const Cover = memo(function Cover({ id }: { id: string }) {
  const uid = 'art-' + id
  const hue = (parseInt(id.slice(-4), 16) % 6) * 48
  return (
    <svg viewBox="0 0 520 350" preserveAspectRatio="xMidYMid slice" className="cover" aria-hidden="true"
      style={{ filter: 'hue-rotate(' + hue + 'deg)' }}>
      <defs>
        <linearGradient id={uid + '-bg'} x2="1" y2="1">
          <stop stopColor="#0e1657"/><stop offset=".55" stopColor="#3644fe"/><stop offset="1" stopColor="#8b9dff"/>
        </linearGradient>
        <linearGradient id={uid + '-ring'} x1=".1" y1=".2" x2=".9" y2=".75">
          <stop stopColor="#ebffff"/><stop offset=".17" stopColor="#839cff"/>
          <stop offset=".42" stopColor="#2721cd"/><stop offset=".57" stopColor="#16156f"/>
          <stop offset=".76" stopColor="#4962ff"/><stop offset="1" stopColor="#99f5ff"/>
        </linearGradient>
      </defs>
      <path d="M0 0H520V350H0Z" fill={'url(#' + uid + '-bg)'}/>
      <g transform="rotate(-26 260 175)" fill="none" stroke={'url(#' + uid + '-ring)'} strokeWidth="2.8">
        {Array.from({ length: 124 }, (_, i) => {
          const t = i / 123
          const x = 30 + 460 * t
          const y = 175 + 57 * Math.sin(t * Math.PI * 2)
          return <ellipse key={i} cx={x} cy={y} rx={62 + Math.sin(t * Math.PI) * 24} ry={139}
            transform={'rotate(' + (-46 + t * 152) + ' ' + x + ' ' + y + ')'}/>
        })}
      </g>
    </svg>
  )
})
