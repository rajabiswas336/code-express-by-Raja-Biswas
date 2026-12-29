import { memo, useMemo } from 'react'
import { SIGN_LEFT, lengthOf, pointAt, signWidth } from '../lib/layout.js'

// Every piece stands on the point 0,0. `size` is how far it reaches: [each side, up, down].
const Shade = ({ w, x = 5, y = 1 }) => <ellipse cx={x} cy={y} rx={w} ry={w * 0.28} className="shade" />

const tree = (leaf, top, fruit) => ({
  size: [21, 50, 5],
  draw: () => (
    <>
      <Shade w={19} />
      <path d="M-3.500 1V-20h7V1z" fill="#80552f" />
      <g fill={leaf}><circle cx="-9" cy="-23" r="12" /><circle cx="9" cy="-24" r="12.500" /><circle cy="-34" r="14" /></g>
      <g fill={top}><circle cx="-4" cy="-38" r="7" /><circle cx="-12" cy="-26" r="5" /></g>
      {fruit && <g fill={fruit}><circle cx="8" cy="-33" r="3" /><circle cx="-7" cy="-20" r="3" /><circle cx="13" cy="-20" r="3" /><circle cx="1" cy="-26" r="3" /></g>}
    </>
  ),
})

const pine = (leaf, top, snow) => ({
  size: [20, 56, 4],
  draw: () => (
    <>
      <Shade w={18} />
      <path d="M-3 1v-9h6v9z" fill="#80552f" />
      <path d="M0-32 20-6H-20z" fill={leaf} /><path d="M0-44 16-20H-16z" fill={top} /><path d="M0-56 12-34H-12z" fill={leaf} />
      {snow && <path d="M0-56 7-43 3-45 0-41-3-45-7-43zM-16-20-10.500-28-6-24-1-29 4-24 10.500-28 16-20zM-20-6-13-15-8-10-2-16 4-10 13-15 20-6z" fill={snow} />}
    </>
  ),
})

const house = ({ wall, roof, door, glass, snow }) => ({
  size: [34, 62, 6],
  draw: () => (
    <>
      <Shade w={33} />
      <path d="M12-58h9v24h-9z" fill="#8a5a3c" />
      <path d="M-24 0v-32h48V0z" fill={wall} />
      <path d="M-32-29 0-56 32-29z" fill={roof} />
      {snow && <path d="M-32-29 0-56 32-29 25-31 19-37 11-34 4-42-5-37-13-41-20-34-26-32z" fill={snow} />}
      <path d="M-6 0v-18a6 6 0 0 1 12 0V0z" fill={door} />
      <path d="M-20-23h10v10h-10zM10-23h10v10H10z" fill={glass} /><path d="M-15-23v10M15-23v10M-20-18h10M10-18h10" stroke={wall} strokeWidth="1.600" />
    </>
  ),
})

const mill = (wall, cap, sail, glass) => ({
  size: [36, 92, 6],
  draw: () => (
    <>
      <Shade w={22} />
      <path d="M-16 0-10-52h20L16 0z" fill={wall} /><path d="M-13.800-19-12.400-31h24.800L13.800-19z" fill={cap} />
      <path d="M-12-51a12 11 0 0 1 24 0z" fill={cap} />
      <path d="M-5 0v-12a5 5 0 0 1 10 0V0z" fill="#6b4a33" /><circle cy="-42" r="3.500" fill={glass} />
      <g transform="translate(0 -56)">
        <g className="turning">
          <circle r="35" fill="none" />
          {[0, 90, 180, 270].map((turn) => <g key={turn} transform={`rotate(${turn})`}><path d="M0 0v-35" stroke="#80552f" strokeWidth="2.500" /><path d="M1-9h9v-25H1z" fill={sail} /><path d="M1-17h9M1-25h9" stroke="#80552f" strokeWidth="1" /></g>)}
        </g>
        <circle r="3.500" fill="#5b3b24" />
      </g>
    </>
  ),
})

const Duck = ({ flip }) => (
  <g transform={flip ? 'scale(-1 1)' : undefined}>
    <path d="M-9-2c-3-1-4-4-4-6 4 3 8 2 11 1 6 0 9 2 9 5 0 4-4 6-9 6-4 0-7-2-7-6z" fill="#fff" />
    <circle cx="6" cy="-8" r="4.500" fill="#fff" /><path d="M10-9l6 1.500-6 2z" fill="#f28a1d" /><circle cx="7.500" cy="-9" r="1" fill="#17203a" />
  </g>
)

const Penguin = () => (
  <>
    <path d="M-6 1h5v-3h-5zM1 1h5v-3H1z" fill="#f28a1d" />
    <path d="M-10-12c0-10 4-17 10-17s10 7 10 17c0 7-4 11-10 11s-10-4-10-11z" fill="#22304f" />
    <path d="M-6-11c0-6 2-10 6-10s6 4 6 10-2 8-6 8-6-2-6-8z" fill="#fff" />
    <path d="M-10-17-15-7l5 1zM10-17 15-7l-5 1z" fill="#22304f" />
    <circle cx="-3" cy="-23" r="1.600" fill="#fff" /><circle cx="3" cy="-23" r="1.600" fill="#fff" /><circle cx="-3" cy="-23" r=".8" /><circle cx="3" cy="-23" r=".8" />
    <path d="M-2.500-20.500h5L0-17z" fill="#f28a1d" />
  </>
)

const sheep = (wool, face, asleep) => ({
  size: [18, 28, 4],
  draw: () => (
    <>
      <Shade w={15} />
      <g className={asleep ? undefined : 'grazing'}>
        <path d="M-9 0v-9M-3 0v-9M4 0v-9M9 0v-9" stroke={face} strokeWidth="3" />
        <g fill={wool}><circle cx="-8" cy="-12" r="7" /><circle cx="0" cy="-15" r="8" /><circle cx="8" cy="-12" r="7" /><circle cx="0" cy="-9" r="7" /></g>
        <ellipse cx="14" cy="-15" rx="5" ry="6" fill={face} /><circle cx="13" cy="-20" r="4" fill={wool} />
        {asleep ? <path d="M12.500-14.500q2 1.500 4 0" stroke="#fff" fill="none" /> : <circle cx="15.500" cy="-16" r="1.200" fill="#fff" />}
      </g>
      {asleep && <text x="19" y="-24" className="zzz">z z</text>}
    </>
  ),
})

const pond = (shore, water, light, extra) => ({
  size: [58, 28, 28],
  draw: () => (
    <>
      <path d="M-56 2c0-18 22-27 50-26 32 1 60 7 61 25 1 16-22 25-52 25-34 0-59-7-59-24z" fill={shore} />
      <path d="M-49 2c0-14 19-21 44-20 28 0 52 5 53 20 0 13-20 19-46 19-29 0-51-6-51-19z" fill={water} />
      <path d="M-30-6h22M-2 11h26M-36 7h12M20-7h14" stroke={light} strokeWidth="3" strokeLinecap="round" className="ripple" />
      {extra}
    </>
  ),
})

const PETALS = ['#ff7d6b', '#ffffff', '#ffd23f', '#7fb4ff']
const grass = (color) => ({ size: [8, 11, 2], draw: () => <path d="M-6 0q-1-6-3-8 5 2 6 7 0-7 3-11 1 5 1 11 2-5 7-7-3 3-3 8z" fill={color} /> })
const moon = (face, crater) => ({
  size: [18, 18, 18],
  draw: () => <><circle r="16" fill={face} /><g fill={crater}><circle cx="-5" cy="-5" r="4.500" /><circle cx="6" cy="3" r="3.500" /><circle cx="-4" cy="8" r="2.500" /><circle cx="7" cy="-8" r="2" /></g></>,
})

const PIECES = {
  // ---------- meadow
  tree: tree('#4f9e3d', '#74c156'),
  apple: tree('#418c39', '#62b04c', '#e2412c'),
  pine: pine('#2f7d4a', '#3f9659'),
  sheep: sheep('#fff', '#3b3342'),
  barn: house({ wall: '#fff1d0', roof: '#d8432f', door: '#8d5a35', glass: '#8fd0f5' }),
  windmill: mill('#fff6e3', '#d8432f', '#fff', '#8fd0f5'),
  pond: pond('#d9c98f', '#58b5e6', '#a8dcf6', (
    <>
      <g className="paddling"><Duck /></g>
      <g transform="translate(26 6) scale(.6)"><Duck flip /></g>
      <path d="M-46-10v-20M-41-9v-15M-51-7v-12" stroke="#4f8a35" strokeWidth="2" /><path d="M-46-30v7M-41-24v6" stroke="#8a5a34" strokeWidth="4" strokeLinecap="round" />
    </>
  )),
  balloon: {
    size: [30, 112, 6],
    draw: () => (
      <>
        <Shade w={17} />
        <g className="floating">
          <path d="M-9-42-6-27H6L9-42" fill="none" stroke="#80552f" strokeWidth="1.500" /><path d="M-7-28H7l-1 11H-6z" fill="#a8713f" />
          <path d="M0-110c17 0 28 12 28 28S14-50 8-42H-8c-6-8-20-24-20-40s11-28 28-28z" fill="#ffc72c" />
          <path d="M0-110c10 0 15 13 15 28S8-50 4-42H-4c-4-8-11-25-11-40s5-28 15-28z" fill="#e2412c" />
          <path d="M0-110c4 0 6 13 6 28S3-50 2-42h-4c-1-8-4-25-4-40s2-28 6-28z" fill="#fff" />
        </g>
      </>
    ),
  },
  flower: {
    size: [8, 9, 8],
    draw: ({ pick }) => (
      <g>
        {[[-6, 1], [6, -3], [2, 6]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${i ? 0.8 : 1})`}>
            <g fill={PETALS[pick % PETALS.length]}><circle cy="-2.800" r="2.300" /><circle cx="2.700" cy="-.6" r="2.300" /><circle cx="1.700" cy="2.500" r="2.300" /><circle cx="-1.700" cy="2.500" r="2.300" /><circle cx="-2.700" cy="-.6" r="2.300" /></g>
            <circle r="1.700" fill={pick % PETALS.length === 2 ? '#d98200' : '#ffb400'} />
          </g>
        ))}
      </g>
    ),
  },
  grass: grass('#7cb84c'),
  mushroom: { size: [8, 13, 2], draw: () => <><path d="M-2.500 1v-7h5v7z" fill="#fff3dc" /><path d="M-8-5a8 7 0 0 1 16 0z" fill="#e2412c" /><g fill="#fff"><circle cx="-3.500" cy="-7.500" r="1.400" /><circle cx="2.500" cy="-9" r="1.500" /></g></> },

  // ---------- night
  darktree: tree('#1c5a4c', '#27705b'),
  darkpine: pine('#174a4c', '#1f5c5a'),
  sleeper: sheep('#c9d6e8', '#1c2540', true),
  cottage: house({ wall: '#6b7a96', roof: '#8c3b3a', door: '#3a2c36', glass: '#ffd968' }),
  nightmill: mill('#7f8dab', '#8c3b3a', '#d3dcec', '#ffd968'),
  moonpond: pond('#3c5a5a', '#1d3f66', '#3a6793', <g className="ripple"><circle cx="8" cy="-2" r="9" fill="#ffeeb0" /><path d="M-4 12h24M0 16h15" stroke="#ffeeb0" strokeWidth="2" /></g>),
  camp: {
    size: [48, 44, 12],
    draw: () => (
      <>
        <circle cx="30" cy="-4" r="38" fill="#ffb84d" className="firelight" />
        <Shade w={30} x={-12} />
        <path d="M-46 0-18-40 10 0z" fill="#e8742c" /><path d="M-18-40 10 0h-8z" fill="#b9511a" /><path d="M-29 0-18-24-7 0z" fill="#3a2136" />
        <path d="M21 1l18-5M21-4l18 5" stroke="#80552f" strokeWidth="4" strokeLinecap="round" />
        <g className="flame"><path d="M30-26c6 8 9 11 9 17 0 5-4 8-9 8s-9-3-9-8c0-5 4-7 5-11 2 2 3 3 4-6z" fill="#ff8a1f" /><path d="M30-14c3 4 5 5 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#ffe08a" /></g>
      </>
    ),
  },
  firefly: { size: [14, 14, 10], draw: () => <g fill="#ffe97a"><circle cx="-8" cy="-4" r="2.200" className="blink" /><circle cx="7" cy="-9" r="2.200" className="blink is-late" /><circle cx="3" cy="5" r="1.800" className="blink is-later" /></g> },
  darkgrass: grass('#2f6660'),

  // ---------- snow
  snowpine: pine('#2f7467', '#3a8876', '#fff'),
  cabin: house({ wall: '#b9794a', roof: '#8c4a2f', door: '#5c3520', glass: '#ffd968', snow: '#fff' }),
  penguin: { size: [16, 32, 4], draw: () => <><Shade w={11} /><g className="waddling"><Penguin /></g></> },
  igloo: {
    size: [42, 38, 6],
    draw: () => (
      <>
        <Shade w={40} />
        <path d="M-36 0a36 34 0 0 1 72 0z" fill="#fff" />
        <path d="M-33-12h66M-26-23h52M-12-34v11M8-33v10M-22-23v11M0-23v11M20-23v11M-30-12V0M-12-12V0" stroke="#b5d0e6" strokeWidth="2" fill="none" />
        <path d="M2 0v-9a14 13 0 0 1 28 0v9z" fill="#dcebf7" /><path d="M7 0v-8a9 9 0 0 1 18 0v8z" fill="#33507e" />
      </>
    ),
  },
  icepond: pond('#d5e5f2', '#a9d9f0', '#eefaff', <g className="skating"><g transform="translate(0 8)"><Penguin /></g></g>),
  snowman: {
    size: [27, 64, 5],
    draw: () => (
      <>
        <Shade w={19} />
        <path d="M13-28l13-10M-13-28l-13-8" stroke="#80552f" strokeWidth="2.500" strokeLinecap="round" />
        <g fill="#fff" stroke="#c4d8e8" strokeWidth="1.500"><circle cy="-13" r="15" /><circle cy="-31" r="11" /><circle cy="-46" r="8.500" /></g>
        <path d="M-10-55h20v3h-20zM-6.500-66h13v12h-13z" fill="#22304f" /><path d="M-6.500-58h13v3h-13z" fill="#d8432f" />
        <circle cx="-3" cy="-48" r="1.300" /><circle cx="3" cy="-48" r="1.300" /><path d="M0-46.500l10 2-10 1.500z" fill="#f28a1d" />
        <path d="M-9-40q9 5 18 0v4Q0-31-9-36zM4-37l5 13 5-2-5-12z" fill="#d8432f" />
        <g fill="#22304f"><circle cy="-28" r="1.500" /><circle cy="-17" r="1.500" /><circle cy="-10" r="1.500" /></g>
      </>
    ),
  },
  rock: { size: [16, 18, 4], draw: () => <><Shade w={13} /><path d="M-14 0-10-12-1-17 9-12 14 0z" fill="#8fa3b8" /><path d="M-10-12-1-17 9-12 4-10-1-13-6-9z" fill="#fff" /></> },
  drift: { size: [15, 6, 3], draw: () => <path d="M-14 0c4-6 9-6 13-3 4-4 11-3 14 3z" fill="#d3e3f0" /> },
  twig: { size: [7, 13, 2], draw: () => <path d="M0 1v-13M0-4l-5-5M0-7l5-4" stroke="#9a7252" strokeWidth="2" strokeLinecap="round" fill="none" /> },

  // ---------- space
  moon: moon('#c9d0e6', '#a3adca'),
  asteroid: { size: [17, 14, 14], draw: () => <><path d="M-15-2-9-12 3-13 14-6 13 6 3 13-9 10z" fill="#9b7f72" /><g fill="#7c6259"><circle cx="-4" cy="-3" r="4" /><circle cx="6" cy="4" r="3" /><circle cx="5" cy="-7" r="2" /></g></> },
  ringed: {
    size: [50, 32, 32],
    draw: () => (
      <g transform="rotate(-16)">
        <ellipse rx="46" ry="13" fill="none" stroke="#ffd98a" strokeWidth="6" />
        <circle r="27" fill="#f2873a" /><path d="M-25.500-9h51l1.500 6h-54zM-26 6h52l-3 7h-46z" fill="#ffab5e" /><circle cx="-9" cy="-15" r="5" fill="#ffc487" />
        <path d="M-46 0a46 13 0 0 0 92 0" fill="none" stroke="#ffe6b0" strokeWidth="6" />
      </g>
    ),
  },
  earth: {
    size: [36, 34, 34],
    draw: () => <><circle r="31" fill="#2f8fdd" /><path d="M-22-14c7-9 16-11 22-9 3 5-3 7-5 11s-8 3-9 8-8 4-10 0 0-7 2-10zM4 3c7-5 17-3 20 2 0 8-8 17-13 19-5-3-2-8-5-11S1 6 4 3zM10-22l9 5-6 4z" fill="#5cc46a" /><path d="M-27 6h16M-6-27h14M8-6h15" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>,
  },
  rocket: {
    size: [30, 46, 46],
    draw: () => (
      <g transform="rotate(24)">
        <g className="floating">
          <g className="flame"><path d="M-8 22c0 10 5 13 8 22 3-9 8-12 8-22z" fill="#ff8a1f" /><path d="M-4 22c0 6 3 8 4 13 1-5 4-7 4-13z" fill="#ffe08a" /></g>
          <path d="M-12 4-22 24l12-4zM12 4l10 20-12-4z" fill="#e2412c" />
          <path d="M0-42c12 10 14 24 14 36 0 12-3 22-5 29H-9c-2-7-5-17-5-29 0-12 2-26 14-36z" fill="#f4f7ff" /><path d="M0-42c6 5 9.500 11 11.500 18h-23c2-7 5.500-13 11.500-18z" fill="#e2412c" />
          <circle cy="-9" r="7" fill="#22304f" /><circle cy="-9" r="4.800" fill="#8fe0ff" /><path d="M-10 14H10" stroke="#ffc72c" strokeWidth="4" />
        </g>
      </g>
    ),
  },
  ufo: {
    size: [42, 34, 40],
    draw: () => (
      <g className="floating">
        <path d="M-14 6-26 38h52L14 6z" fill="#9dfdb4" opacity=".28" />
        <path d="M-16-6a16 18 0 0 1 32 0z" fill="#bff0ff" opacity=".85" /><path d="M-7-6c0-9 3-13 7-13s7 4 7 13z" fill="#58c867" /><circle cx="-2.800" cy="-12" r="1.700" /><circle cx="2.800" cy="-12" r="1.700" />
        <ellipse rx="38" ry="11" fill="#c3cbe0" /><ellipse cy="3" rx="30" ry="6" fill="#8d98ba" />
        <g fill="#ffd23f"><circle cx="-25" cy="-1" r="3" className="blink" /><circle cx="-9" cy="3" r="3" className="blink is-late" /><circle cx="9" cy="3" r="3" className="blink is-later" /><circle cx="25" cy="-1" r="3" className="blink" /></g>
      </g>
    ),
  },
  astronaut: {
    size: [26, 34, 34],
    draw: () => (
      <g className="floating">
        <g transform="rotate(-14)">
          <path d="M-13-4h26v22h-26z" fill="#9aa6c8" /><path d="M-10 14-14 28M10 14 13 27M-10 2-22-6M10 2 22 8" stroke="#f4f7ff" strokeWidth="8" strokeLinecap="round" />
          <rect x="-11" y="-5" width="22" height="24" rx="8" fill="#f4f7ff" /><path d="M-5 5H5v6H-5z" fill="#e2412c" />
          <circle cy="-15" r="14" fill="#f4f7ff" /><path d="M-9.500-16a9.500 8 0 0 1 19 0v2a9.500 8 0 0 1-19 0z" fill="#22304f" /><path d="M-5-19h6" stroke="#8fe0ff" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    ),
  },
  satellite: { size: [26, 14, 14], draw: () => <g transform="rotate(-20)"><path d="M-24-6h14V6h-14zM10-6h14V6H10z" fill="#4a86e8" /><path d="M-17-6V6M17-6V6M-24 0h48" stroke="#1a2350" strokeWidth="1.500" /><rect x="-7" y="-8" width="14" height="16" rx="3" fill="#dfe5f5" /><circle cy="-8" r="4" fill="#ffc72c" /></g> },
  star: { size: [4, 4, 4], draw: ({ pick }) => <circle r={1.2 + (pick % 3) * 0.5} fill="#fff" className={pick % 4 ? undefined : 'blink'} /> },
  spark: { size: [7, 8, 8], draw: ({ pick }) => <path d="M0-7 1.600-1.600 7 0 1.600 1.600 0 7-1.600 1.600-7 0-1.600-1.600z" fill="#ffe08a" className={pick % 2 ? 'blink is-late' : undefined} /> },
}

// Scenery goes wherever there is empty ground. Same program and same world, same view.
function plant(track, world) {
  const { x1, y1, x2, y2 } = track.box
  const busy = []
  track.edges.forEach((edge) => {
    for (let d = 0; d <= lengthOf(edge.points); d += 14) {
      const p = pointAt(edge.points, d)
      busy.push([p.x - 18, p.y - 18, p.x + 18, p.y + 18])
    }
  })
  track.stations.forEach((s) => busy.push([s.x - (s.kind === 'start' || s.kind === 'end' ? 88 : s.kind === 'check' || s.kind === 'loop' ? 40 : 18), s.y - 34, s.x + SIGN_LEFT + signWidth(s.code) + 14, s.y + 28]))

  let seed = 11
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const planted = []
  const area = (x2 - x1 + 700) * (y2 - y1 + 400)
  const sow = (names, count, aside, above, tries) => {
    let next = 0
    for (let i = 0; i < count; i += 1) {
      const name = names[next % names.length]
      const [side, up, down] = PIECES[name].size
      for (let k = 0; k < tries; k += 1) {
        const x = x1 - aside + random() * (x2 - x1 + aside * 2)
        const y = y1 - above + random() * (y2 - y1 + above * 2)
        const scale = 0.85 + random() * 0.35
        const room = [x - side * scale - 3, y - up * scale - 3, x + side * scale + 3, y + down * scale + 3]
        if (busy.every(([a, b, c, d]) => room[2] < a || room[0] > c || room[3] < b || room[1] > d)) {
          busy.push(room)
          planted.push({ name, x, y, scale, pick: Math.floor(random() * 60) })
          next += 1
          break
        }
      }
    }
  }
  sow(world.big, Math.min(16, Math.max(6, area / 62000)), 230, 70, 60)
  sow(world.mid, Math.min(110, area / 7500) * (world.density ?? 1), 350, 200, 6)
  sow(world.small, Math.min(150, area / 4200), 350, 200, 4)

  const patches = Array.from({ length: Math.min(26, Math.round(area / 30000)) }, (_, i) => ({
    x: x1 - 330 + random() * (x2 - x1 + 660), y: y1 - 180 + random() * (y2 - y1 + 360), rx: 60 + random() * 120, ry: 28 + random() * 50, light: i % 2 === 0,
  }))
  return { planted: planted.sort((a, b) => a.y - b.y), patches }
}

export default memo(function Scenery({ track, world }) {
  const { planted, patches } = useMemo(() => plant(track, world), [track, world])
  return (
    <>
      {patches.map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} className={p.light ? 'patch is-light' : 'patch'} />)}
      {planted.map((p, i) => <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.scale.toFixed(2)})`}>{PIECES[p.name].draw(p)}</g>)}
    </>
  )
})
