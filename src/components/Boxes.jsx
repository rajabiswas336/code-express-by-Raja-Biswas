import { useEffect, useRef } from 'react'
import { isSame } from '../lib/parcels.js'

const KIND = { num: 'number', str: 'words', bool: 'yes or no', list: 'list', tuple: 'fixed list', set: 'set', dict: 'labels', turtle: 'turtle', none: 'empty' }

function Small({ value }) {
  switch (value.t) {
    case 'num': return <span className="v-num">{value.v}</span>
    case 'str': return <span className="v-str">{value.v === '' ? <i>no words</i> : value.v}</span>
    case 'bool': return <span className={`v-bool is-${value.v}`}><i />{value.v ? 'True' : 'False'}</span>
    case 'none': return <span className="v-none">nothing</span>
    case 'turtle': return (
      <svg className="v-turtle" viewBox="-20 -20 40 40" width="40" height="40" aria-label="a turtle">
        <g fill="#5aa845"><circle cx="13" r="5.500" /><circle cx="7" cy="-10" r="4" /><circle cx="7" cy="10" r="4" /><circle cx="-8" cy="-10" r="4" /><circle cx="-8" cy="10" r="4" /></g>
        <ellipse rx="12" ry="10.500" fill="#2c7a3a" /><circle r="4.500" fill="#8fd16f" />
      </svg>
    )
    case 'list': case 'tuple': case 'set':
      return <span className="v-mini">{value.v.map((item, i) => <Small key={i} value={item} />)}{value.more > 0 && '…'}</span>
    case 'dict': case 'thing':
      return <span className="v-mini">{value.v.map(([key, item]) => <span key={key}><b>{key}</b> <Small value={item} /></span>)}</span>
    default: return <span className="v-obj">{value.v}</span>
  }
}

const LISTS = ['list', 'tuple', 'set']
const BEADS = 10 // small whole numbers can be counted, two rows of five

const canCount = (n) => Number.isInteger(n) && n >= 0 && n <= BEADS

// How much a number, or the length of a list, went up or down. 0 when there is nothing to compare.
function difference(before, value) {
  if (before?.t !== value.t) return 0
  if (value.t === 'num') return Number((Number(value.v) - Number(before.v)).toPrecision(10)) || 0
  if (LISTS.includes(value.t)) return value.v.length + value.more - before.v.length - before.more
  return 0
}

// A number that shows where it came from: 3 -> 2, with one bead taken away.
function Count({ value, before, diff }) {
  const now = Number(value.v)
  const was = diff ? Number(before.v) : now
  const beads = canCount(now) && canCount(was)
  return (
    <span className="count">
      <span className="count-sum">
        {diff !== 0 && <><s className="was">{before.v}</s><span className="count-arrow" aria-label="is now">→</span></>}
        <span className="v-num">{value.v}</span>
      </span>
      {beads && (
        <span className="beads" aria-hidden="true">
          {Array.from({ length: Math.max(now, was) }, (_, i) => <i key={i} className={i >= now ? 'is-gone' : i >= was ? 'is-extra' : undefined} />)}
        </span>
      )}
    </span>
  )
}

// If exactly one wagon was taken out, which one was it?
function takenOut(before, value) {
  if (before?.t !== value.t || value.more || before.more || before.v.length !== value.v.length + 1) return -1
  let at = value.v.findIndex((item, i) => !isSame(item, before.v[i]))
  if (at < 0) at = value.v.length
  return value.v.slice(at).every((item, i) => isSame(item, before.v[at + 1 + i])) ? at : -1
}

function Wagons({ value, before, hot, quick }) {
  const gone = quick ? -1 : takenOut(before, value)
  if (!value.v.length && gone < 0) return <span className="v-none">no wagons</span>
  const wagons = value.v.map((item, i) => {
    const changed = gone < 0 && before?.t === value.t && !isSame(before.v[i], item)
    return (
      <span key={i} className={`wagon ${hot === i ? 'is-hot' : ''} ${changed ? 'is-new' : ''}`}>
        <span className="wagon-load"><Small value={item} /></span>
        {value.t !== 'set' && <span className="wagon-no">{i}</span>}
      </span>
    )
  })
  if (gone >= 0) wagons.splice(gone, 0, <span key="gone" className="wagon is-gone"><span className="wagon-load"><Small value={before.v[gone]} /></span><span className="wagon-no">out</span></span>)
  return (
    <span className="wagons">
      {wagons}
      {value.more > 0 && <span className="wagon-more">and {value.more} more</span>}
    </span>
  )
}

// While its parcel is still in the air (`waiting`), a box shows what it held before.
function Box({ name, depth, value: next, before, hot, stamp, quick, waiting }) {
  const holding = waiting && (before === undefined || !isSame(before, next))
  const value = holding && before ? before : next
  const changed = !holding && (before === undefined || !isSame(before, value))
  const wide = [...LISTS, 'dict', 'thing'].includes(value.t)
  const diff = quick || holding ? 0 : difference(before, value)
  const counting = value.t === 'num' && diff !== 0
  const leaving = changed && before && !wide && !counting && ![...LISTS, 'dict', 'thing'].includes(before.t)
  return (
    <li className={`box box-${value.t} ${wide ? 'is-wide' : ''} ${changed && !quick ? 'is-changed' : ''} ${holding ? 'is-waiting' : ''}`} data-box={name} data-depth={depth}>
      <span className="box-name">{name}</span>
      <span className="box-body">
        {leaving && !quick && <span key={`old${stamp}`} className="leaving" aria-hidden="true"><Small value={before} /></span>}
        <span key={changed && !quick ? `new${stamp}` : 'same'} className={changed && !quick && !wide && !counting ? 'arriving' : undefined}>
          {holding && !before ? <span className="v-empty" />
            : LISTS.includes(value.t) ? <Wagons value={value} before={before} hot={hot} quick={quick} />
            : value.t === 'num' ? <Count value={value} before={before} diff={diff} />
            : value.t === 'dict' || value.t === 'thing' ? (
              <span className="labels">
                {value.v.length ? value.v.map(([key, item]) => <span key={key} className="label"><b>{key}</b><Small value={item} /></span>) : <span className="v-none">no labels yet</span>}
              </span>
            ) : <Small value={value} />}
        </span>
      </span>
      {diff
        ? <span className={`box-diff ${diff < 0 ? 'is-less' : 'is-more'}`}><span aria-hidden="true">{diff < 0 ? '▼' : '▲'}</span> {Math.abs(diff)} {diff < 0 ? 'less' : 'more'}</span>
        : <span className="box-kind">{value.cls || KIND[value.t] || 'thing'}</span>}
    </li>
  )
}

export default function Boxes({ steps, index, quick, waiting }) {
  const step = steps?.[index]
  const last = steps?.[index - 1]
  const frames = step?.frames.filter((frame) => frame.name || frame.vars.length) || []
  const empty = !frames.some((frame) => frame.vars.length)
  const body = useRef(null)

  // Keep the box that just changed in sight, scrolling only this panel and never the page.
  useEffect(() => {
    const view = body.current
    const target = view.querySelector('.is-hot, .wagon.is-new') || [...view.querySelectorAll('.is-changed, .is-waiting')].at(-1)
    if (!target) return
    const outer = view.getBoundingClientRect()
    const inner = target.getBoundingClientRect()
    if (inner.bottom > outer.bottom - 10) view.scrollTop += inner.bottom - outer.bottom + 14
    else if (inner.top < outer.top) view.scrollTop -= outer.top - inner.top + 8
  }, [step, waiting])
  return (
    <section className="panel boxes" aria-label="Boxes">
      <h2>Boxes <span>where your program keeps things</span></h2>
      <div className="panel-body" ref={body}>
        {empty && <p className="nothing">{steps ? 'No boxes yet.' : 'When your program remembers something, it goes in a box here.'}</p>}
        {step && step.frames.map((frame, depth) => {
          if (!frame.vars.length && !frame.name) return null
          const old = last?.frames[depth]?.name === frame.name ? new Map(last.frames[depth].vars) : new Map()
          return (
            <div key={depth} className={frame.name ? 'tray' : undefined}>
              {frame.name && <h3>Inside {frame.name}</h3>}
              <ul>
                {frame.vars.map(([name, value]) => (
                  <Box key={name} name={name} depth={depth} waiting={waiting} value={value} before={index === 0 ? undefined : old.get(name)} stamp={index} quick={quick}
                    hot={step.hl?.v === name ? step.hl.i : undefined} />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
