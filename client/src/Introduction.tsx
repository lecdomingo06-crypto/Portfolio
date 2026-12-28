import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { email, github, photo } from './content.ts'
import { flag, nickname, type Audience } from './visitors.ts'
import { VisitorMap } from './VisitorMap.tsx'

const start = { profile: 0, photo: 500, intro: 1000, visitors: 1650, map: 1900, details: 2450 }
const buildDuration = 3000
const completedPause = 550

function People({ audience }: { audience: Audience }) {
  const visitors = [...audience.visitors].sort((a, b) => Number(b.you) - Number(a.you))
  return <ul className="people">
    {visitors.map((v, i) => <li key={i}>
      <i className="dot"/>
      <span className="flag">{flag(v.country)}</span>{nickname(v)}{v.you && <span className="subtle">you</span>}
    </li>)}
  </ul>
}

function BuildSteps({ audience, elapsed }: { audience: Audience; elapsed: number }) {
  const steps = [
    { at: start.profile, label: 'Reading profile' },
    { at: start.photo, label: 'Placing photo' },
    { at: start.intro, label: 'Writing intro' },
    { at: start.visitors, label: elapsed < start.map ? 'Connecting to visitors' : 'Connected · ' + audience.visitors.length + ' here' },
    { at: start.map, label: "Mapping everyone who's stopped by" },
    { at: start.details, label: 'Drawing details' },
  ]
  return <ol>
    {steps.map(({ at, label }, i) => {
      const end = steps[i + 1]?.at ?? buildDuration
      const state = elapsed < at ? 'pending' : elapsed < end ? 'current' : 'done'
      return <li key={at} className={state} aria-current={state === 'current' ? 'step' : undefined}>
        <span className="step-label">{label}</span>
        {at === start.visitors && state !== 'pending' && <div className="connections"><People audience={audience}/></div>}
      </li>
    })}
  </ol>
}

const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila', hour12: true, hour: 'numeric', minute: '2-digit',
})

function LocalConditions() {
  const [now, setNow] = useState(new Date())
  const [weather, setWeather] = useState<{ temperature_2m: number; weather_code: number; is_day: number }>()
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 10000)
    const refresh = () => fetch('/api/weather').then(r => r.json()).then(data => {
      if (Number.isFinite(data?.temperature_2m)) setWeather(data)
    }).catch(() => {})
    void refresh()
    const timer = setInterval(refresh, 900_000)
    return () => { clearInterval(tick); clearInterval(timer) }
  }, [])
  const code = weather?.weather_code || 0
  const symbol = code >= 95 ? '⛈️' : code >= 51 ? '🌧️' : code >= 45 ? '🌫️' :
    code >= 3 ? '☁️' : !weather?.is_day ? '🌙' : code ? '🌤️' : '☀️'
  const clock = timeFormat.format(now)
  return <div className="where mono">
    <span className="flag" aria-hidden="true">🇵🇭</span> PH
    <time dateTime={now.toISOString()} aria-label={'Philippine time, ' + clock}>
      {Array.from(clock, (digit, i) => <span key={i + digit} aria-hidden="true">{digit}</span>)}
    </time>
    {weather && <span className="weather">
      <span aria-hidden="true">·</span>
      <a href="https://open-meteo.com/" rel="noopener noreferrer" target="_blank"
        title="Cauayan weather via Open-Meteo" aria-label={'Cauayan, ' + Math.round(weather.temperature_2m) + ' degrees Celsius, weather by Open-Meteo'}>
        <span className="weather-icon" aria-hidden="true">{symbol}</span>{Math.round(weather.temperature_2m)}°
      </a>
    </span>}
  </div>
}

export function Introduction({ audience, about, ready, finish }: {
  audience: Audience; about: () => void; ready: boolean; finish: () => void
}) {
  const reduce = useReducedMotion()
  const [animateIntro] = useState(!ready && !reduce)
  const [time, setTime] = useState(0)
  const [details, setDetails] = useState(!ready && !reduce)
  const [peopleOpen, setPeopleOpen] = useState(false)
  const total = Object.values(audience.counts).reduce((n, count) => n + count, 0)
  const countries = Object.keys(audience.counts).filter(key => key !== 'ZZ').length
  const online = audience.visitors.length
  const playing = !ready && !reduce
  const elapsed = playing ? time : buildDuration
  useEffect(() => {
    if (ready) return
    if (reduce) { setDetails(false); finish(); return }
    const startedAt = performance.now()
    const interval = setInterval(() => {
      const ms = performance.now() - startedAt
      setTime(Math.min(buildDuration, ms))
      if (ms >= buildDuration + completedPause) { clearInterval(interval); setDetails(false); finish() }
    }, 50)
    return () => clearInterval(interval)
  }, [ready, reduce, finish])
  const show = (ms: number) => !animateIntro ? '' : playing && elapsed < ms ? 'waiting' : 'reveal'
  return <>
    <div className="build">
      <div className="build-controls">
        <button aria-expanded={details} aria-controls="steps" onClick={() => setDetails(!details)}>
          <ChevronRight size={12} className={details ? 'expanded' : ''}/>
          {playing ? <><span className="thinking">Thinking</span><span className="mono subtle">{(elapsed / 1000).toFixed(1)}s</span></> : 'Built in 3s'}
        </button>
        {playing && <button className="mono skip" onClick={() => { setDetails(false); finish() }}>Skip</button>}
      </div>
      <div className={'fold' + (details ? ' open' : '')} id="steps" aria-hidden={!details}>
        <div><BuildSteps audience={audience} elapsed={elapsed}/></div>
      </div>
    </div>
    <div className={'profile-row ' + show(start.photo)}>
      <span className="portrait-frame">
        <img className="portrait" src={photo || '/media/avatar.png'} alt="Oslec Domingo" width="44" height="44"/>
      </span>
      <div className={'presence ' + show(start.visitors)}>
        <button className="mono here" aria-expanded={peopleOpen} onClick={() => setPeopleOpen(!peopleOpen)}
          onBlur={() => setPeopleOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setPeopleOpen(false) }}>
          <i className="dot live"/>{online} here
        </button>
        <div className="presence-panel" inert={!peopleOpen}><People audience={audience}/></div>
      </div>
    </div>
    <section className={'intro ' + show(start.intro)}>
      <h1>Hey, I'm Oslec Domingo</h1>
      <p className="muted">a third-year student based in the Philippines</p>
      <p className="bio">I study <a className="school" href="/about" onClick={e => { e.preventDefault(); about() }}>WMAD</a> at Isabela State University – Cauayan Campus. I build full-stack web apps with MERN and WAMP. I use AI agents to plan features and test my code.</p>
    </section>
    <div className={show(start.map)}>
      <VisitorMap audience={audience}/>
      <div className="visits">
        <h2>Visitors from around the world</h2>
        <p className="muted">{total ? <>{total.toLocaleString('en-US')} {total === 1 ? 'visitor' : 'visitors'}{countries > 0 &&
          <> from {countries} {countries === 1 ? 'country' : 'countries'}</>} {total === 1 ? 'has' : 'have'} visited this page. Thanks for exploring my little corner of the internet.</>
          : <>You’re here! Thanks for visiting my little corner of the internet. Take a look around.</>}</p>
      </div>
    </div>
  </>
}

export function Footer() {
  return <footer>
    <p>Say hi <span className="wave" aria-hidden="true">👋</span> via <a href={'mailto:' + email}>email</a> or <a href={github} target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
    <LocalConditions/>
  </footer>
}
