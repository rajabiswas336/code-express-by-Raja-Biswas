// One set of simple shapes, 24 x 24, drawn with the current text colour.
const PATHS = {
  play: <path d="M7 4.500v15l13-7.500z" />,
  pause: <path d="M6 4h4.500v16H6zM13.500 4H18v16h-4.500z" />,
  next: <path d="M4 5v14l10-7zM16 5h4v14h-4z" />,
  back: <path d="M20 5v14L10 12zM4 5h4v14H4z" />,
  first: <path d="M12 5v14l-9-7zM21 5v14l-9-7z" />,
  last: <path d="M12 5v14l9-7zM3 5v14l9-7z" />,
  edit: <path d="M4 16.500V20h3.500L18 9.500 14.500 6zM16 4.500 19.500 8l1.300-1.300a1.500 1.500 0 0 0 0-2.100l-1.400-1.400a1.500 1.500 0 0 0-2.100 0z" />,
  ticket: <path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zm11 2v2h2V8zm0 4v2h2v-2z" fillRule="evenodd" />,
  folder: <path d="M3 5h7l2 3h9v11H3z" />,
  soundOn: <path d="M4 9v6h4l5 4.500v-15L8 9zM15.500 8.500a5 5 0 0 1 0 7l1.400 1.400a7 7 0 0 0 0-9.800zM18.300 5.700a9 9 0 0 1 0 12.600l1.400 1.400a11 11 0 0 0 0-15.400z" />,
  soundOff: <path d="M4 9v6h4l5 4.500v-15L8 9zM16 9.400 14.600 10.800l1.900 1.900-1.900 1.900L16 16l1.900-1.900L19.800 16l1.400-1.400-1.900-1.900 1.900-1.900-1.400-1.400-1.900 1.900z" />,
  help: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.200 15.500h2.400V20h-2.400zM12 5.500a4 4 0 0 1 2 7.500c-.6.400-.8.700-.8 1.500v1h-2.400v-1.300c0-1.400.600-2.200 1.700-2.900a1.700 1.700 0 1 0-2.600-1.500H7.500A4.200 4.200 0 0 1 12 5.500z" fillRule="evenodd" />,
  talk: <path d="M3 4h18v12h-9l-5 5v-5H3z" />,
  star: <path d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z" />,
  bin: <path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7z" />,
  close: <path d="m6 4 6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z" />,
  whole: <path d="M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z" />,
  // what a line of code does
  print: <path d="M3 5h18v11H3zm3 3v2h12V8zm0 4v2h8v-2zM8 18h8v2H8z" fillRule="evenodd" />,
  set: <path d="M3 7h18v13H3zM5 3h14l2 3H3zM9 10v2h6v-2z" fillRule="evenodd" />,
  check: <path d="M12 2 22 12 12 22 2 12zm-1 5v6h2V7zm0 8v2h2v-2z" fillRule="evenodd" />,
  loop: <path d="M12 4a8 8 0 0 1 7.500 5.200L22 8.500 20.500 15 15 11.400l2.200-.9A5.400 5.400 0 1 0 17 14.500l2.500 1.300A8 8 0 1 1 12 4z" />,
  draw: <path d="M4 16.500V20h3.500L18 9.500 14.500 6zM16 4.500 19.500 8l1.300-1.300a1.500 1.500 0 0 0 0-2.100l-1.400-1.400a1.500 1.500 0 0 0-2.100 0z" />,
  def: <path d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z" />,
  import: <path d="M9 4h6v4h6v12H3V8h6zm2 2v2h2V6zm-1 6v3h4v-3z" fillRule="evenodd" />,
  return: <path d="M10 4v4h5a6 6 0 0 1 0 12H7v-3h8a3 3 0 0 0 0-6h-5v4L3 9.500z" />,
  call: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  dot: <circle cx="12" cy="12" r="5" />,
}

const SAME = { break: 'return', continue: 'loop', raise: 'check', input: 'talk', start: 'play', end: 'star', other: 'dot' }

export const shapeOf = (name) => PATHS[SAME[name] || name] || PATHS.dot

export function Icon({ name, size = 22 }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      {shapeOf(name)}
    </svg>
  )
}

export function Logo() {
  return (
    <svg className="logo-mark" viewBox="0 0 66 40" width="62" height="38" aria-hidden="true">
      <path d="M2 28V8h20v9h16a10 10 0 0 1 10 10v1z" fill="#d8321f" />
      <path d="M26 20h12a7 7 0 0 1 5 2H26z" fill="#ff8a73" />
      <path d="M0 5h24v5H0z" className="logo-dark" />
      <path d="M6 12h11v9H6z" fill="#ffc72c" />
      <path d="M33 17V7h8v10z" className="logo-dark" />
      <path d="M31 4h12v4H31z" className="logo-dark" />
      <g fill="#fff"><circle cx="46" cy="5" r="4" className="logo-puff" /><circle cx="46" cy="5" r="4" className="logo-puff is-late" /></g>
      <path d="M48 28h8l-6-8z" className="logo-dark" />
      {[[11, 31, 7], [28, 32, 6], [42, 32, 6]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y})`}><g className="logo-wheel"><circle r={r} className="logo-dark" /><circle r={r * 0.6} fill="#fff" /><path d={`M${-r * 0.6} 0H${r * 0.6}M0 ${-r * 0.6}V${r * 0.6}`} className="logo-spoke" /></g></g>
      ))}
    </svg>
  )
}

// `talk` changes with every sentence, which makes the driver's mouth move again.
export function Driver({ mood = 'happy', talk }) {
  return (
    <svg className={`driver is-${mood}`} viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">
      <circle cx="48" cy="50" r="42" fill="#ffd968" /><path d="M6 50a42 42 0 0 1 84 0z" fill="#ffe59a" />
      <g key={talk} className="driver-body">
        <path d="M17 82c2-15 14-19 31-19s29 4 31 19a42 42 0 0 1-62 0z" fill="#1f5fbf" />
        <path d="M33 64v28M63 64v28" stroke="#17498f" strokeWidth="5" /><path d="M37 63h22L48 76z" fill="#d8321f" />
        <circle cx="33" cy="76" r="2.500" fill="#ffc72c" /><circle cx="63" cy="76" r="2.500" fill="#ffc72c" />
        <circle cx="27" cy="46" r="5" fill="#97592f" /><circle cx="69" cy="46" r="5" fill="#97592f" />
        <circle cx="48" cy="45" r="21" fill="#a9673f" />
        <g fill="#c4745a"><circle cx="35" cy="52" r="3.500" /><circle cx="61" cy="52" r="3.500" /></g>
        <g className="eyes"><circle cx="40" cy="45" r="4.600" fill="#fff" /><circle cx="56" cy="45" r="4.600" fill="#fff" /><circle cx="41" cy="45.500" r="2.600" fill="#17203a" /><circle cx="57" cy="45.500" r="2.600" fill="#17203a" /></g>
        {mood === 'happy' && <g className="mouth"><path d="M39 53q9 3 18 0-1 9-9 9t-9-9z" fill="#5b1f1a" /><path d="M43 60q5-3 10 0-2 2-5 2t-5-2z" fill="#ff8a73" /></g>}
        {mood === 'win' && <g><path d="M37 52q11 3 22 0-1 12-11 12T37 52z" fill="#5b1f1a" /><path d="M39 53q9 2 18 0v3q-9 2-18 0z" fill="#fff" /></g>}
        {mood === 'oops' && <ellipse cx="48" cy="58" rx="4" ry="4.600" fill="#5b1f1a" />}
        {mood === 'ask' && <g className="mouth"><ellipse cx="48" cy="57" rx="5" ry="3.500" fill="#5b1f1a" /></g>}
        {mood === 'oops' && <path d="M35 38l8 2.500M61 38l-8 2.500" stroke="#3a2417" strokeWidth="2.500" strokeLinecap="round" />}
        {mood === 'ask' && <path d="M36 37q4-3 8-1M53 34q4-2 8 2" stroke="#3a2417" strokeWidth="2.500" strokeLinecap="round" fill="none" />}
        <g className="hat"><path d="M25 32C24 16 34 9 48 9s24 7 23 23z" fill="#17315c" /><path d="M31 15v17M40 10v22M56 10v22M65 15v17" stroke="#2b4f8f" strokeWidth="3" /><path d="M20 30q28-6 56 0v6q-28-5-56 0z" fill="#d8321f" /><circle cx="48" cy="21" r="6" fill="#ffc72c" /><path d="M45.500 21h5M48 18.500v5" stroke="#17315c" strokeWidth="1.600" /></g>
      </g>
      {mood === 'win' && <g className="waving"><path d="M76 82 84 58" stroke="#1f5fbf" strokeWidth="9" strokeLinecap="round" /><circle cx="86" cy="51" r="6.500" fill="#a9673f" /></g>}
    </svg>
  )
}
