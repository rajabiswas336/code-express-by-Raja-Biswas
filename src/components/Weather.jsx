import { memo } from 'react'
import { WORLDS } from '../lib/worlds.js'

const Cloud = ({ className }) => (
  <svg className={`cloud ${className}`} viewBox="0 0 120 50" aria-hidden="true"><path d="M22 48a18 18 0 0 1-2-36 27 27 0 0 1 50-4 20 20 0 0 1 30 14 13.500 13.500 0 0 1-2 26z" fill="#fff" /></svg>
)

// Behind the whole page.
export const Sky = memo(function Sky({ world }) {
  const dark = world === 'night' || world === 'space'
  return (
    <div className="sky" aria-hidden="true">
      {dark ? <div className="stars" /> : <><Cloud className="is-one" /><Cloud className="is-two" /><Cloud className="is-three" /></>}
    </div>
  )
})

const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: `${(i * 61) % 100}%`, width: 3 + (i % 4), height: 3 + (i % 4), animationDuration: `${7 + (i % 5) * 1.7}s`, animationDelay: `${-((i * 1.37) % 12)}s`, '--drift': `${((i * 37) % 70) - 35}px`,
}))

// In front of the map: cloud shadows and birds, falling snow, or a shooting star.
export const Weather = memo(function Weather({ world }) {
  return (
    <div className="weather" aria-hidden="true">
      {world === 'snow' && FLAKES.map((style, i) => <i key={i} className="flake" style={style} />)}
      {world === 'meadow' && (
        <>
          <div className="cloud-shadow" /><div className="cloud-shadow is-two" />
          <svg className="birds" viewBox="0 0 60 30">{[[10, 12], [30, 6], [46, 18]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M-7-3Q-3-5 0 0 3-5 7-3" fill="none" stroke="#33415f" strokeWidth="2" strokeLinecap="round" className="wings" /></g>)}</svg>
        </>
      )}
      {(world === 'space' || world === 'night') && <div className="comet" />}
    </div>
  )
})

const PICTURES = {
  meadow: <><path d="M0 0h40v40H0z" fill="#8fd3f4" /><circle cx="28" cy="12" r="6" fill="#ffd23f" /><path d="M0 26q12-10 22-2t18-2v18H0z" fill="#6fb84a" /><path d="M10 30v-7" stroke="#80552f" strokeWidth="3" /><circle cx="10" cy="19" r="6" fill="#3f8c39" /></>,
  night: <><path d="M0 0h40v40H0z" fill="#1c2b52" /><path d="M25 6a10 10 0 1 0 8 15 9 9 0 0 1-8-15z" fill="#ffe08a" /><path d="M0 30q10-6 20-1t20-3v14H0z" fill="#1c5a4c" /><g fill="#fff"><circle cx="8" cy="9" r="1.300" /><circle cx="13" cy="20" r="1" /><circle cx="33" cy="6" r="1" /></g></>,
  snow: <><path d="M0 0h40v40H0z" fill="#a9d3ee" /><path d="M0 29q12-7 22-1t18-2v14H0z" fill="#fff" /><path d="M20 6 30 20H10zM20 13l12 17H8z" fill="#2f7467" /><path d="M20 6l5 7-5-2-5 2z" fill="#fff" /></>,
  space: <><path d="M0 0h40v40H0z" fill="#1a2350" /><g transform="translate(20 21) rotate(-18)"><ellipse rx="17" ry="5" fill="none" stroke="#ffe6b0" strokeWidth="2.500" /><circle r="9.500" fill="#f2873a" /><path d="M-17 0a17 5 0 0 0 34 0" fill="none" stroke="#ffe6b0" strokeWidth="2.500" /></g><g fill="#fff"><circle cx="8" cy="9" r="1.300" /><circle cx="32" cy="9" r="1" /><circle cx="33" cy="33" r="1.300" /></g></>,
}

export function WorldPicker({ world, onPick }) {
  return (
    <fieldset className="worlds">
      <legend className="unseen">World</legend>
      {WORLDS.map(({ id, name }) => (
        <label key={id} className={world === id ? 'is-on' : undefined} title={name}>
          <input type="radio" name="world" checked={world === id} onChange={() => onPick(id)} aria-label={name} />
          <svg viewBox="0 0 40 40" aria-hidden="true">{PICTURES[id]}</svg>
        </label>
      ))}
    </fieldset>
  )
}
