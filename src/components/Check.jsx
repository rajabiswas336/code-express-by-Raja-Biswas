import { useState } from 'react'

const BEADS = 10
const isAmount = (text) => text.trim() !== '' && Number.isFinite(Number(text)) && Number(text) >= 0

// How big is this number? Small ones are beads to count, big ones are bars to compare.
function Size({ of, most, beads }) {
  if (beads) return <span className="beads">{Array.from({ length: of }, (_, i) => <i key={i} />)}</span>
  return <span className="check-bar"><i style={{ width: `${most ? (of / most) * 100 : 0}%` }} /></span>
}

function Part({ part, done, big }) {
  const { l, r, lfrom, rfrom, op, words, ok } = part
  const sizes = big && op && isAmount(l) && isAmount(r) ? [Number(l), Number(r)] : null
  const most = sizes && Math.max(...sizes)
  const beads = sizes?.every((n) => Number.isInteger(n) && n <= BEADS)
  const side = (text, from, n) => (
    <span className="check-side">
      {(big ? lfrom || rfrom : from) && <span className="check-from">{from || ' '}</span>}
      <span className="check-value">{text}</span>
      {sizes && <Size of={n} most={most} beads={beads} />}
    </span>
  )
  return (
    <div className="check-part">
      {side(l, lfrom, sizes?.[0])}
      {op && <span className="check-op"><b>{op}</b><small>{words}</small></span>}
      {op && side(r, rfrom, sizes?.[1])}
      {!big && <span className={`check-mark ${!done ? '' : ok === null ? 'is-skipped' : ok ? 'is-true' : 'is-false'}`}>{!done ? '?' : ok === null ? 'not needed' : ok ? '✓' : '✗'}</span>}
    </div>
  )
}

// The signal at a condition. While the train waits it compares both sides, then shows True or False.
// The driver says the same thing in words, so this picture is hidden from screen readers.
export default function Check({ ref, check, yes, checking }) {
  const [late] = useState(checking) // comes up when the train arrives, or at once if you jumped here
  const { parts, join } = check
  const state = checking ? 'is-checking' : yes ? 'is-true' : 'is-false'
  return (
    <div className={`check ${state} ${late ? 'is-late' : ''}`} ref={ref} aria-hidden="true">
      <div className="check-signal"><i className="is-red">✗</i><i className="is-green">✓</i></div>
      <div className="check-words">
        <div className={`check-parts ${parts.length > 1 ? 'is-many' : ''}`}>
          {parts.map((part, i) => (
            <div key={i}>
              {i > 0 && <span className="check-join">{join}</span>}
              <Part part={part} done={!checking} big={parts.length === 1} />
            </div>
          ))}
          <svg className="check-glass" viewBox="0 0 40 40" width="38" height="38"><path d="M25 25 36 36" stroke="#80552f" strokeWidth="6" strokeLinecap="round" /><circle cx="16" cy="16" r="12" fill="#bfe5ff" fillOpacity=".45" stroke="#17315c" strokeWidth="4" /><path d="M9 14a8 8 0 0 1 6-6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
        </div>
        <p className="check-answer" key={state}>{checking ? <>Checking<span className="dots"><i>.</i><i>.</i><i>.</i></span></> : yes ? '✓ True' : '✗ False'}</p>
      </div>
    </div>
  )
}
