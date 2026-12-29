import { memo, useEffect, useRef } from 'react'

const KEEP = 200
const TILES = 60 // longer lines are shown as plain words
const MIX = 'QKXWZRMBGHVN8352'
const letters = new Intl.Segmenter()

// One line of the board. Each letter has its own tile, and a new line flips into place.
const Line = memo(function Line({ text, fresh }) {
  if (text.length > TILES) return text
  let at = 0
  return (
    <>
      <span className="unseen">{text}</span>
      <span aria-hidden="true" className={fresh ? 'is-new' : undefined}>
        {(text.match(/\S+|\s/g) || []).map((word, i) => (
          <span key={i} className="flaps">
            {[...letters.segment(word)].map(({ segment }) => {
              at += 1
              return <span key={at} className="flap" data-mix={MIX[(at * 7) % MIX.length]} style={fresh ? { '--at': `${at * 26}ms` } : undefined}>{segment}</span>
            })}
          </span>
        ))}
      </span>
    </>
  )
})

// The station board: everything the program prints.
export default function Board({ out, steps, index, quick }) {
  const face = useRef(null)
  const now = steps && index >= 0 ? out.slice(0, steps[index].out) : ''
  const before = steps && index > 0 ? steps[index - 1].out : 0
  const lines = now ? now.replace(/\n$/, '').split('\n') : []
  const skipped = Math.max(0, lines.length - KEEP)
  const starts = []
  lines.reduce((at, line) => { starts.push(at); return at + line.length + 1 }, 0)

  useEffect(() => { face.current?.scrollTo({ top: face.current.scrollHeight }) }, [now])

  return (
    <section className="panel board" aria-label="Board">
      <h2>Board <span>what your program says</span></h2>
      <div className="board-face" ref={face}>
        {!lines.length && <p className="nothing">{steps ? 'Nothing here yet.' : 'print("hello") shows up here.'}</p>}
        <ol>
          {lines.slice(skipped).map((line, i) => {
            const fresh = !quick && now.length > before && starts[i + skipped] + line.length > before
            return <li key={i + skipped}><Line key={fresh ? index : 'still'} text={line} fresh={fresh} /></li>
          })}
        </ol>
      </div>
    </section>
  )
}
