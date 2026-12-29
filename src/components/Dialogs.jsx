import { useEffect, useRef, useState } from 'react'
import giast from '../assets/giast-logo.webp'
import { GROUPS, RIDES } from '../rides.js'
import { Rich } from '../lib/words.jsx'
import { Icon } from './icons.jsx'

function Dialog({ title, onClose, children, wide }) {
  const box = useRef(null)
  useEffect(() => { box.current.showModal() }, [])
  return (
    <dialog ref={box} className={wide ? 'is-wide' : undefined} aria-label={title} onClose={onClose}
      onClick={(event) => { if (event.target === box.current) box.current.close() }}>
      <div className="dialog-inside">
        <header>
          <h2>{title}</h2>
          <button type="button" className="round-button" onClick={() => box.current.close()} aria-label="Close"><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function RidesDialog({ stamps, current, onPick, onClose }) {
  return (
    <Dialog title="Pick a ride" onClose={onClose} wide>
      {GROUPS.map((group, g) => (
        <section key={group} className="ride-group">
          <h3>{group}</h3>
          <ul>
            {RIDES.filter((ride) => ride.group === g).map((ride) => (
              <li key={ride.id}>
                <button type="button" className={`ride ride-${g} ${current === ride.id ? 'is-current' : ''}`} onClick={() => onPick(ride)}>
                  <strong>{ride.title}</strong>
                  <span>{ride.about}</span>
                  {stamps.includes(ride.id) && <em className="stamp"><Icon name="star" size={16} /> Done</em>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Dialog>
  )
}

export function SavedDialog({ saved, onSave, onOpen, onDelete, onNew, onClose }) {
  const [name, setName] = useState('')
  const [sure, setSure] = useState(null)
  return (
    <Dialog title="My programs" onClose={onClose}>
      <form className="save" onSubmit={(event) => { event.preventDefault(); if (name.trim()) { onSave(name.trim()); setName('') } }}>
        <label htmlFor="save-name">Save what is in the editor now</label>
        <div>
          <input id="save-name" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} placeholder="Give it a name" autoComplete="off" />
          <button type="submit" className="button is-go" disabled={!name.trim()}>Save</button>
        </div>
      </form>
      {saved.length === 0 && <p className="nothing">Nothing saved yet. Your programs stay on this computer.</p>}
      <ul className="saved">
        {saved.map((item) => (
          <li key={item.name}>
            <button type="button" className="saved-open" onClick={() => onOpen(item)}>
              <strong>{item.name}</strong><span>{item.code.trim().split('\n').length} lines</span>
            </button>
            {sure === item.name
              ? <button type="button" className="button is-danger" onClick={() => { onDelete(item.name); setSure(null) }}>Really delete?</button>
              : <button type="button" className="round-button" onClick={() => setSure(item.name)} aria-label={`Delete ${item.name}`} title="Delete"><Icon name="bin" /></button>}
          </li>
        ))}
      </ul>
      <button type="button" className="button" onClick={onNew}>Start with an empty page</button>
    </Dialog>
  )
}

const HOW = [
  ['Write', 'Type Python code, or pick a ride to start from.'],
  ['Go', 'Press **Go!** and the train drives through your code, one stop for every line.'],
  ['Watch', 'Boxes hold what the program remembers. The board shows what it prints. The paper shows what the turtle draws.'],
  ['Change it', 'Change something and press Go again. You can\'t break anything!'],
]

export function HelpDialog({ onClose }) {
  return (
    <Dialog title="How it works" onClose={onClose}>
      <ol className="how">
        {HOW.map(([word, text]) => <li key={word}><strong>{word}</strong><p><Rich text={text} /></p></li>)}
      </ol>
      <div className="grown-ups">
        <img className="giast" src={giast} width="900" height="325" alt="GIAST, Global Institute for Advanced Science and Technology" />
        <h3>For grown-ups</h3>
        <p>This is real Python 3, running inside the browser. There are no accounts, no ads and no tracking. Programs, stamps and saved work stay on this computer.</p>
        <p>Keyboard: <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to go, <kbd>Space</kbd> to play or pause, <kbd>←</kbd> <kbd>→</kbd> to move one stop.</p>
      </div>
    </Dialog>
  )
}
