import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { SIGN_HEIGHT, SIGN_LEFT, layTrack, lengthOf, pointAt, railsOf, signText, signWidth } from '../lib/layout.js'
import { worldOf } from '../lib/worlds.js'
import Check from './Check.jsx'
import { Icon, shapeOf } from './icons.jsx'
import Scenery from './Scenery.jsx'
import { Weather } from './Weather.jsx'

const SIZE = 1.32
const CARS = [0, 31, 57].map((far) => far * SIZE) // how far the engine and each wagon sit behind the front
const TAIL = 80 * SIZE
const PUFFS = 12
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const Rails = memo(function Rails({ track }) {
  const rails = useMemo(() => track.edges.map((edge) => railsOf(edge.points)).join(''), [track])
  const lines = track.edges.map((edge, i) => <path key={i} d={edge.d} />)
  return (
    <>
      <g className="bed">{lines}</g>
      <g className="sleepers">{lines}</g>
      <path d={rails} className="rails" />
      <path d={rails} className="shine" />
    </>
  )
})

// The two station houses, at the start and the end of the main line.
function Depot({ y, last }) {
  return (
    <g transform={`translate(-52 ${y + 20})`}>
      <ellipse cx="4" cy="1" rx="30" ry="6" className="shade" />
      <path d="M-22 0v-27h44V0z" fill="#fff1d0" /><path d="M-22 0v-6h44v6z" fill="#e0c48f" />
      <path d="M-29-25l9-18h40l9 18z" fill={last ? '#1f5fbf' : '#d8432f'} /><path d="M-29-25l2-4h54l2 4z" fill={last ? '#17498f' : '#a82213'} />
      <path d="M-6 0v-16a6 6 0 0 1 12 0V0z" fill="#80552f" />
      <path d="M-18-20h8v9h-8zM10-20h8v9h-8z" className="window" />
      {last
        ? <g transform="translate(0 -43)"><path d="M0 1v-27" stroke="#80552f" strokeWidth="2.500" strokeLinecap="round" /><path d="M1-26h20l-5 6 5 6H1z" fill="#ffc72c" className="flag" /></g>
        : <g transform="translate(0 -35)"><circle r="7" fill="#fff" stroke="#17315c" strokeWidth="2" /><path d="M0-4v4l3 2" stroke="#17315c" strokeWidth="1.600" fill="none" strokeLinecap="round" /></g>}
    </g>
  )
}

function Station({ station, state, round, light }) {
  const { x, y, act, code, kind } = station
  const width = signWidth(code)
  const badge = round > 0 ? `round ${round}` : ''
  return (
    <g className={`station is-${state} kind-${kind}`} transform={`translate(${x} ${y})`}>
      <path className="post" d={`M0 0H${SIGN_LEFT + 6}`} />
      {(kind === 'check' || kind === 'loop') && (
        <g className={`signal is-${light}`} transform="translate(-26 0)">
          <path d="M0 14v8" /><rect x="-8" y="-17" width="16" height="32" rx="7" />
          <circle cy="-8" r="5" className="signal-no" /><circle cy="6" r="5" className="signal-yes" />
        </g>
      )}
      {(state === 'now' || state === 'oops') && <circle className="pulse" r="9" />}
      <circle className="lamp" r="8" />
      <g className="sign">
        <rect className="sign-edge" x={SIGN_LEFT} y={-SIGN_HEIGHT / 2 + 3} width={width} height={SIGN_HEIGHT} rx="8" />
        <rect className="sign-face" x={SIGN_LEFT} y={-SIGN_HEIGHT / 2} width={width} height={SIGN_HEIGHT} rx="8" />
        <rect className={`tile act-${act}`} x={SIGN_LEFT + 5} y="-12" width="24" height="24" rx="6" />
        <svg x={SIGN_LEFT + 9} y={-8} width="16" height="16" viewBox="0 0 24 24" className="act">{shapeOf(act)}</svg>
        <text x={SIGN_LEFT + 35} y="5">{signText(code)}</text>
        {badge && (
          <g transform={`translate(${SIGN_LEFT + width - 6} ${-SIGN_HEIGHT / 2 - 3})`} className="round">
            <rect x={-badge.length * 3.6 - 10} y="-10" width={badge.length * 7.2 + 20} height="20" rx="10" />
            <text textAnchor="middle" y="4.500">{badge}</text>
          </g>
        )}
      </g>
    </g>
  )
}

// `checking`: the signal is still comparing. `deciding`: the train does not know yet which way to go.
export default function TrackMap({ map, steps, index, time, world, checking, deciding, rushing }) {
  const track = useMemo(() => layTrack(map), [map])
  const step = steps?.[index]
  const [view, setView] = useState({ w: 800, h: 500 })
  const [whole, setWhole] = useState(false)
  const wrap = useRef(null)
  const ground = useRef(null)
  const cars = useRef([])
  const puffs = useRef([])
  const puffed = useRef(0)
  const camera = useRef(null)
  const drag = useRef(null)
  const card = useRef(null)
  const shown = useRef({ steps: null, index: -1 })
  const place = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setView({ w: entry.contentRect.width, h: entry.contentRect.height }))
    watch.observe(wrap.current)
    return () => watch.disconnect()
  }, [])

  // When did the train first call at each station, and which round was each loop on?
  const history = useMemo(() => {
    const first = new Map()
    const rounds = new Map()
    steps?.forEach((s, i) => {
      if (!first.has(s.n)) first.set(s.n, i)
      if (s.round !== undefined) {
        if (!rounds.has(s.n)) rounds.set(s.n, [])
        rounds.get(s.n).push([i, s.round])
      }
    })
    return { first, rounds }
  }, [steps])

  const fit = useMemo(() => {
    const w = track.box.x2 - track.box.x1 + 50
    const h = track.box.y2 - track.box.y1 + 40
    const scale = Math.min(view.w / w, view.h / h, 1.35)
    return { scale, close: Math.max(scale, 0.82), small: scale < 0.72 }
  }, [track, view])

  const follow = fit.small && !whole

  const aim = () => {
    const { x1, y1, x2, y2 } = track.box
    if (!follow) return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, s: fit.scale }
    const s = fit.close
    const hold = (value, low, high, size) => {
      const half = size / s / 2 - 20
      return high - low <= half * 2 ? (low + high) / 2 : Math.min(high - half, Math.max(low + half, value))
    }
    return { x: hold(place.current.x + 90, x1, x2, view.w), y: hold(place.current.y + 30, y1, y2 + 56 / s, view.h), s }
  }

  // Keep the signal card next to its sign: on the right if it fits, else above, else on the left.
  const pin = (cam) => {
    const spot = track.byId.get(step?.n)
    if (!card.current || !spot || !cam) return
    const { offsetWidth: w, offsetHeight: h, style } = card.current
    const within = (value, most) => Math.max(8, Math.min(most - 8, value))
    const x = view.w / 2 + (spot.x - cam.x) * cam.s
    const y = view.h / 2 + (spot.y - cam.y) * cam.s
    const right = x + (SIGN_LEFT + signWidth(spot.code) + (spot.kind === 'loop' ? 32 : 14)) * cam.s
    const above = y - (SIGN_HEIGHT / 2 + 12) * cam.s - h
    let left = within(x + 12, view.w - w)
    let top = within(above, view.h - h)
    if (right + w + 8 <= view.w || above < 8) {
      left = right + w + 8 <= view.w ? right : x - 52 * cam.s - w >= 8 ? x - 52 * cam.s - w : left
      if (left === right || left < x - w) top = within(y + 30 - h, view.h - h)
    }
    style.transform = `translate(${left}px, ${top}px)`
  }

  const look = (cam) => {
    camera.current = cam
    pin(cam)
    ground.current.setAttribute('transform', `translate(${view.w / 2} ${view.h / 2}) scale(${cam.s}) translate(${-cam.x} ${-cam.y})`)
  }

  // Move the camera part of the way to where it should be. True once it has arrived.
  const nudge = (pull) => {
    const goal = aim()
    const c = camera.current || goal
    const there = Math.abs(goal.x - c.x) + Math.abs(goal.y - c.y) < 0.6 && Math.abs(goal.s - c.s) < 0.002
    look(there ? goal : { x: c.x + (goal.x - c.x) * pull, y: c.y + (goal.y - c.y) * pull, s: c.s + (goal.s - c.s) * pull })
    return there
  }

  const drive = (rail, distance, size = 1) => {
    CARS.forEach((behind, i) => {
      const p = pointAt(rail, distance - behind)
      cars.current[i]?.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(p.angle * 180) / Math.PI}) scale(${size * SIZE})`)
      if (i === 0) place.current = p
    })
  }

  // The track behind the train at stop `i`, so the wagons have something to stand on.
  const behind = (i) => {
    let rail = []
    for (let k = i; k >= 0 && (rail.length < 2 || lengthOf(rail) < TAIL); k -= 1) {
      const way = track.route(k ? steps[k - 1].n : 'start', steps[k].n)
      if (!way) break
      rail = way.concat(rail.slice(1))
    }
    const spot = track.byId.get(i >= 0 ? steps[i].n : 'start') || track.stations[0]
    if (rail.length < 2) rail = [[spot.x, spot.y - 1], [spot.x, spot.y]]
    return rail
  }

  useEffect(() => {
    const before = shown.current
    const same = before.steps === steps || (steps && before.steps && index === before.index)
    shown.current = { steps, index }
    const from = same ? before.index : -1
    const at = steps ? index : -1
    const quick = still() || time < 60 || (steps && Math.abs(at - from) !== 1) || !steps || at === from
    const rest = behind(at)
    if (quick) {
      drive(rest, lengthOf(rest))
      if (!camera.current || !steps || at === from || still()) { look(aim()); return undefined }
      let glide = requestAnimationFrame(function settle() {
        if (!nudge(0.3)) glide = requestAnimationFrame(settle)
      })
      return () => cancelAnimationFrame(glide)
    }

    const forward = at > from
    const low = Math.min(at, from)
    const way = track.route(low >= 0 ? steps[low].n : 'start', steps[low + 1].n)
    const stays = (low >= 0 ? steps[low].n : 'start') === steps[low + 1].n
    const old = behind(from)
    const tail = way ? behind(low) : null
    const rail = way ? tail.concat(way.slice(1)) : null
    const begin = way ? lengthOf(tail) : 0
    const finish = way ? lengthOf(rail) : 0
    const start = performance.now()
    let frame
    let lastPuff = 0

    const tick = (now) => {
      const t = Math.min(1, (now - start) / time)
      const ease = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2
      if (rail) {
        drive(rail, forward ? begin + (finish - begin) * ease : finish - (finish - begin) * ease)
        if (t < 1 && now - lastPuff > 85) { lastPuff = now; smoke() }
      } else if (stays) {
        drive(rest, lengthOf(rest) + Math.sin(t * Math.PI) * 5)
      } else if (t < 0.5) { // into the tunnel...
        drive(old, lengthOf(old) + t * 40, Math.max(0.01, 1 - t * 2))
      } else { // ...and out again somewhere else
        drive(rest, lengthOf(rest) - (1 - t) * 40, Math.max(0.01, t * 2 - 1))
      }
      const settled = nudge(0.14)
      if (t < 1 || !settled) frame = requestAnimationFrame(tick)
      else drive(rest, lengthOf(rest))
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, steps, index, view, follow, fit])

  useEffect(() => { pin(camera.current) })

  // Smoke comes out of the chimney, which sits a little way in front of the middle of the engine.
  const smoke = () => {
    const puff = puffs.current[puffed.current]
    puffed.current = (puffed.current + 1) % PUFFS
    if (!puff) return
    const { angle = Math.PI / 2 } = place.current
    const x = place.current.x + Math.cos(angle) * 14
    const y = place.current.y + Math.sin(angle) * 14
    const aside = 6 + Math.random() * 16
    puff.animate([
      { transform: `translate(${x}px, ${y}px) scale(.35)`, opacity: 0.85 },
      { transform: `translate(${x + aside * 0.4}px, ${y - 18}px) scale(1.1)`, opacity: 0.65, offset: 0.4 },
      { transform: `translate(${x + aside}px, ${y - 44}px) scale(1.9)`, opacity: 0 },
    ], { duration: 1200, easing: 'ease-out', fill: 'forwards' })
  }

  // The engine keeps breathing while it stands still.
  useEffect(() => {
    if (still()) return undefined
    const timer = setInterval(() => { if (!document.hidden) smoke() }, 1500)
    return () => clearInterval(timer)
  }, [])

  const grab = (event) => {
    if (event.target.closest('button')) return
    drag.current = { x: event.clientX, y: event.clientY, cam: camera.current }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const pull = (event) => {
    if (!drag.current) return
    const { x, y, cam } = drag.current
    look({ ...cam, x: cam.x - (event.clientX - x) / cam.s, y: cam.y - (event.clientY - y) / cam.s })
  }

  const roundOf = (id) => {
    const list = history.rounds.get(id)
    if (!list) return 0
    let round = 0
    for (const [i, r] of list) {
      if (i > index || (i === index && deciding)) break
      round = r
    }
    return round
  }
  const lightOf = (id) => (step?.n !== id || !step.res ? 'off' : deciding ? 'wait' : step.res)
  // Once the answer is in, light up the way the train will go.
  const way = step?.res && !deciding && !rushing && steps[index + 1] ? track.route(step.n, steps[index + 1].n) : null
  const stateOf = (id) => {
    if (step?.n === id) return step.k === 'error' || step.k === 'oops' ? 'oops' : 'now'
    return history.first.has(id) && history.first.get(id) <= index ? 'done' : 'new'
  }

  return (
    <div className="map" ref={wrap} onPointerDown={grab} onPointerMove={pull} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <svg width="100%" height="100%" role="img" aria-label="A railway map of your program. The train stops at every line that runs.">
        <defs><linearGradient id="headlight"><stop offset="0" stopColor="#fff2a8" stopOpacity=".85" /><stop offset="1" stopColor="#fff2a8" stopOpacity="0" /></linearGradient></defs>
        <g ref={ground}>
          <Scenery track={track} world={worldOf(world)} />
          <Rails track={track} />
          {way && <g className={`way is-${step.res}`} key={index}><polyline points={way.join(' ')} className="way-glow" /><polyline points={way.join(' ')} className="way-dots" /></g>}
          {track.stations.map((s) => (s.kind === 'start' || s.kind === 'end') && <Depot key={s.id} y={s.y} last={s.kind === 'end'} />)}
          {track.tunnels.map((t, i) => (
            <g key={i} transform={`translate(${t.x} ${t.y})${t.entry ? '' : ' rotate(180)'}`} className="tunnel">
              <path d="M-24 6V-6a24 20 0 0 1 48 0V6z" className="tunnel-hill" />
              <path d="M-14 6V-3a14 12 0 0 1 28 0V6z" className="tunnel-hole" />
            </g>
          ))}
          {track.pills.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`} className={`pill pill-${p.side} ${step?.n === p.of && step.res === p.side && !deciding ? 'is-lit' : ''}`}>
              <rect x={-p.text.length * 4.200 - 10} y="-11" width={p.text.length * 8.400 + 20} height="22" rx="11" />
              <text textAnchor="middle" y="5">{p.text}</text>
            </g>
          ))}
          {track.stations.map((s) => <Station key={s.id} station={s} state={stateOf(s.id)} light={lightOf(s.id)} round={s.kind === 'loop' ? roundOf(s.id) : 0} />)}
          <g className="train">
            <g ref={(el) => { cars.current[2] = el }}>
              <path d="M-9-11h7v22h-7zM2-11h7v22H2z" fill="#1b2436" /><path d="M11 0h9" stroke="#1b2436" strokeWidth="3.500" />
              <rect x="-13" y="-10" width="25" height="20" rx="3.500" fill="#1f5fbf" /><rect x="-10" y="-7" width="19" height="14" rx="2" fill="#143f82" />
              <path d="M-8-5.500h8v11h-8z" fill="#d99a4e" /><path d="M-8-1h8M-4-5.500v11" stroke="#8d5a28" strokeWidth="1.500" /><path d="M1.500-5h6v6h-6z" fill="#e2412c" /><circle cx="4.500" cy="4.500" r="2.500" fill="#ffc72c" />
            </g>
            <g ref={(el) => { cars.current[1] = el }}>
              <path d="M-9-11h7v22h-7zM2-11h7v22H2z" fill="#1b2436" /><path d="M11 0h9" stroke="#1b2436" strokeWidth="3.500" />
              <rect x="-12" y="-10" width="24" height="20" rx="3.500" fill="#ffc72c" /><rect x="-9" y="-7" width="18" height="14" rx="2" fill="#b57b00" />
              <g fill="#22304f"><circle cx="-5" cy="-3" r="3.800" /><circle cx="0" cy="3" r="4" /><circle cx="4.500" cy="-2.500" r="3.600" /><circle cx="-5" cy="3.500" r="2.800" /><circle cx="5.500" cy="3.500" r="2.500" /></g><circle cx="-1" cy="1" r="1.200" fill="#5a6c94" /><circle cx="4" cy="-4" r="1.100" fill="#5a6c94" />
            </g>
            <g ref={(el) => { cars.current[0] = el }}>
              <path d="M20-4 92-32a34 34 0 0 1 0 64L20 4z" fill="url(#headlight)" className="beam" />
              <path d="M-16-12h9v24h-9zM-3-12h6v24h-6zM6-12h6v24H6z" fill="#1b2436" />
              <path d="M18-9l7 5v8l-7 5z" fill="#ffc72c" />
              <rect x="-10" y="-9" width="30" height="18" rx="6" fill="#d8321f" className="engine-body" /><path d="M-6-5.500h22" stroke="#ff8a73" strokeWidth="3" strokeLinecap="round" />
              <path d="M16-8.500a9 9 0 0 1 0 17z" fill="#22304f" />
              <circle cx="3" r="3.800" fill="#ffc72c" /><circle cx="2.200" cy="-1" r="1.300" fill="#fff3c4" />
              <circle cx="11" r="5" fill="#17203a" /><circle cx="11" r="2.800" fill="#4a5876" />
              <rect x="-21" y="-11.500" width="16" height="23" rx="3.500" fill="#17315c" /><rect x="-18.500" y="-9" width="11" height="18" rx="2" fill="#2b4f8f" /><path d="M-13-9v18" stroke="#ffc72c" strokeWidth="2.500" />
              <circle cx="20.500" r="2.300" fill="#fff6c9" />
            </g>
          </g>
          {Array.from({ length: PUFFS }, (_, i) => <circle key={i} ref={(el) => { puffs.current[i] = el }} r="6" className="puff" />)}
        </g>
      </svg>
      <Weather world={world} />
      {step?.check && !rushing && <Check key={index} ref={card} check={step.check} yes={step.res === 'yes'} checking={checking} />}
      {fit.small && (
        <button type="button" className="map-button" onClick={() => setWhole(!whole)}>
          <Icon name={whole ? 'next' : 'whole'} size={18} /> {whole ? 'Follow the train' : 'See all the track'}
        </button>
      )}
    </div>
  )
}
