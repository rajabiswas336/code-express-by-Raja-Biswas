import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { checkCode, rideCode, startEngine } from './engine.js'
import { RIDES } from './rides.js'
import giast from './assets/giast-logo.webp'
import { useKept } from './lib/keep.js'
import { parcelsAt } from './lib/parcels.js'
import { play, setSound } from './lib/sound.js'
import { Rich, canSpeak, hush, speak } from './lib/words.jsx'
import Board from './components/Board.jsx'
import Boxes from './components/Boxes.jsx'
import Controls, { SPEEDS } from './components/Controls.jsx'
import Editor from './components/Editor.jsx'
import { HelpDialog, RidesDialog, SavedDialog } from './components/Dialogs.jsx'
import Flights from './components/Flights.jsx'
import Narrator from './components/Narrator.jsx'
import Paper from './components/Paper.jsx'
import Party from './components/Party.jsx'
import TrackMap from './components/TrackMap.jsx'
import { Sky, WorldPicker } from './components/Weather.jsx'
import { Icon, Logo } from './components/icons.jsx'

const OWN = 'own' // the child's own page, not one of the starter rides
const ROCKET = SPEEDS.length - 1
const TURTLE = 'import turtle\n\nt = turtle.Turtle()\n'

const BLOCKS = [
  { name: 'say', icon: 'print', code: 'print("${1:hello}")' },
  { name: 'box', icon: 'set', code: '${1:score} = ${2:5}' },
  { name: 'ask', icon: 'talk', code: '${1:name} = input("${2:What is your name?} ")' },
  { name: 'repeat', icon: 'loop', code: 'for ${1:i} in range(${2:4}):\n\t${3:print(i)}' },
  { name: 'if', icon: 'check', code: 'if ${1:score} > ${2:3}:\n\t${3:print("yes")}\nelse:\n\t${4:print("no")}' },
  { name: 'walk', icon: 'draw', code: 't.forward(${1:100})', turtle: true },
  { name: 'turn', icon: 'return', code: 't.right(${1:90})', turtle: true },
]

const sameOr = (old, fresh) => (JSON.stringify(old) === JSON.stringify(fresh) ? old : fresh)

// How long things take at each speed. All but Rocket leave time to watch the values fly. At a
// condition the train waits longer: first the signal checks (until `verdict`), then it shows the answer.
function timing(ms) {
  if (ms < 1000) return { drive: ms * 0.75, leave: 0, fly: 0, verdict: 0, wait: ms }
  const drive = Math.min(ms * 0.38, 1600)
  return { drive, leave: drive * 0.7, fly: ms * 0.27, verdict: drive + ms * 0.5, wait: drive + ms }
}
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const [engine, setEngine] = useState('loading')
  const [desk, setDesk] = useKept('desk', { rideId: 'rocket', drafts: {} })
  const [stamps, setStamps] = useKept('stamps', [])
  const [saved, setSaved] = useKept('saved', [])
  const [sound, setSoundOn] = useKept('sound', true)
  const [reading, setReading] = useKept('reading', false)
  const [speed, setSpeed] = useKept('speed', 1)
  const [world, setWorld] = useKept('world', 'meadow')
  const [map, setMap] = useState({ main: [], lines: [] })
  const [unfinished, setUnfinished] = useState(null)
  const [run, setRun] = useState(null)
  const [error, setError] = useState(null)
  const [index, setIndex] = useState(0)
  const [landed, setLanded] = useState(-1) // the last stop whose values have all been delivered
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [thinking, setThinking] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [party, setParty] = useState(0)
  const editor = useRef(null)
  const spoken = useRef(null)

  const ride = RIDES.find((r) => r.id === desk.rideId)
  const code = desk.drafts[desk.rideId] ?? ride?.code ?? ''
  const latest = useRef(code)
  const step = run?.steps[index]
  const last = run ? run.steps.length - 1 : 0
  const asking = step?.k === 'ask'
  const rushing = playing && speed === ROCKET
  const ms = SPEEDS[speed].ms
  const { drive, leave, fly, verdict, wait } = timing(ms)

  // Values only fly when the train moves on by one stop. Jumping about shows the answer straight away.
  const fresh = Boolean(run && fly && landed === index - 1)
  const parcels = useMemo(() => (fresh && !isCalm() ? parcelsAt(run, index) : null), [run, index, fresh])
  const checking = fresh && Boolean(step?.check)
  const aloud = reading && speed < 2

  useEffect(() => { startEngine(setEngine) }, [])
  useLayoutEffect(() => { document.documentElement.dataset.world = world }, [world])
  useEffect(() => { setSound(sound) }, [sound])

  useEffect(() => {
    if (!busy) return undefined
    const timer = setTimeout(() => setThinking(true), 900)
    return () => { clearTimeout(timer); setThinking(false) }
  }, [busy])

  // While the child types, keep laying track. A half-typed line is normal, so wait before mentioning it.
  useEffect(() => {
    if (engine !== 'ready') return undefined
    let live = true
    let later
    const soon = setTimeout(() => {
      checkCode(code).then((result) => {
        if (!live) return
        if (result.map) { setMap((old) => sameOr(old, result.map)); setUnfinished(null) }
        else later = setTimeout(() => setUnfinished(result.error), 1500)
      }).catch(() => {})
    }, 220)
    return () => { live = false; clearTimeout(soon); clearTimeout(later) }
  }, [code, engine])

  const stopRide = () => { setRun(null); setPlaying(false); setError(null); setIndex(0); hush() }

  const typed = (text) => {
    latest.current = text
    setDesk((old) => ({ ...old, drafts: { ...old.drafts, [old.rideId]: text } }))
    setUnfinished(null)
    stopRide()
  }

  const send = async (answers, seed) => {
    const mine = latest.current
    setBusy(true)
    setError(null)
    try {
      const result = await rideCode(mine, answers, seed)
      if (latest.current !== mine) return
      if (result.status === 'unreadable') {
        stopRide()
        setError(result.error)
        play('oops')
        return
      }
      setLanded(answers.length ? index - 1 : -1)
      setRun((old) => ({ ...result, map: sameOr(old?.map || map, result.map), code: mine, answers, seed }))
      setPlaying(true)
    } catch (problem) {
      if (latest.current !== mine) return
      stopRide()
      setError({
        line: 0, say: 'This program is working so hard that it got stuck.', hint: 'Is there a giant number, or something that never ends?',
        python: problem.message === 'stuck' ? '' : problem.message,
      })
      play('oops')
    } finally {
      setBusy(false)
    }
  }

  const go = () => {
    if (engine !== 'ready' || busy) return
    if (!code.trim()) {
      setError({ line: 0, say: 'There is no code yet!', hint: 'Pick a ride, or type `print("hello")`.', python: '' })
      return
    }
    play('whistle')
    setIndex(0)
    send([], Math.floor(Math.random() * 1e6))
  }

  const answer = (text) => send([...run.answers, text], run.seed)

  // The values have arrived, or the signal has made up its mind.
  const settle = () => {
    setLanded(index)
    if (checking) play(step.res)
    else if (parcels?.print) play('ding')
    else if (parcels?.put.length) play('pop')
  }

  // The clock: wait at each stop, or until the sentence has been read out. At a condition the voice
  // asks the question first, and the signal changes when it has finished asking.
  useEffect(() => {
    if (!run || !step) return undefined
    let live = true
    let timer
    const next = () => { if (live) { setLanded(index); setIndex(Math.min(index + 1, last)) } }
    const mark = `${run.seed}/${run.answers.length}/${index}`
    if (playing && index >= last) setPlaying(false)
    else if (playing && aloud) {
      const read = (text) => speak(text, () => { timer = setTimeout(next, 300) })
      if (checking) speak(step.check.q, () => { if (live) { settle(); read(step.say.slice(step.check.q.length)) } })
      else read(step.say)
    } else if (playing) timer = setTimeout(next, step.check ? wait : ms)
    if (!(playing && index < last) && aloud && spoken.current !== mark) speak(run.error && step.k === 'error' ? `${run.error.say} ${run.error.hint}` : step.say)
    spoken.current = mark
    return () => { live = false; clearTimeout(timer) }
    // `checking` ends in the middle of a stop, and that must not start the clock again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, step, index, last, playing, ms, reading, speed])

  useEffect(() => { if (!playing) hush() }, [playing])

  useEffect(() => {
    if (!run) return undefined
    if (!parcels && !checking) { setLanded(index); return undefined }
    if (checking && playing && aloud) return undefined
    const timer = setTimeout(settle, checking ? verdict : leave + fly)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, index, parcels, checking, playing, aloud, ms])

  // Noises, and a stamp when the mission is done.
  useEffect(() => {
    if (!run || !step) return
    if (step.k === 'end') {
      if (ride?.won(run)) {
        play('win')
        setParty((n) => n + 1)
        setStamps((old) => (old.includes(ride.id) ? old : [...old, ride.id]))
      } else play('ding')
    } else if (step.k === 'error' || step.k === 'long' || step.k === 'oops') play('oops')
    else if (step.k === 'ask') play('ask')
    else if (!rushing) play(!parcels && step.out > (run.steps[index - 1]?.out ?? 0) ? 'ding' : 'chuff')
    // Only when the train reaches a new stop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, index])

  useEffect(() => {
    if (!party) return undefined
    const timer = setTimeout(() => setParty(0), 5200)
    return () => clearTimeout(timer)
  }, [party])

  const seek = (to) => {
    setPlaying(false)
    if (to === index + 1) setLanded(index) // one stop on: finish here, so the next stop plays in full
    setIndex(Math.max(0, Math.min(last, to)))
  }
  const toggle = () => {
    if (!run || asking) return
    if (!playing && index === last) setIndex(0)
    setPlaying(!playing)
  }

  useEffect(() => {
    const keys = (event) => {
      if (event.target.closest?.('.editor, input, button, dialog, textarea') || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === ' ') toggle()
      else if (event.key === 'ArrowRight' && run) seek(index + 1)
      else if (event.key === 'ArrowLeft' && run) seek(index - 1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  const openPage = (rideId, text) => {
    setDialog(null)
    setDesk((old) => ({ rideId, drafts: { ...old.drafts, [rideId]: text } }))
    editor.current.replace(text)
    latest.current = text
    stopRide()
  }

  // Never lose the child's own page: if it was not saved, put it in My programs first.
  const openOwn = (text) => {
    const mine = desk.drafts[OWN]
    if (mine?.trim() && mine !== text && !saved.some((item) => item.code === mine)) save('My last page', mine)
    openPage(OWN, text)
  }
  const save = (name, text) => setSaved((old) => [{ name, code: text }, ...old.filter((item) => item.name !== name)])

  const block = ({ code: text, turtle }) => {
    editor.current.insert(turtle && !/\bt\s*=/.test(code) ? TURTLE + text : text)
  }

  const drawing = run ? run.ops.length > 0 || /\bturtle\b/.test(run.code) : /\bturtle\b/.test(code)
  const problem = run ? (step?.k === 'error' ? run.error : null) : error
  const winning = step?.k === 'end' && Boolean(ride?.won(run))
  const cheer = step?.k === 'end' && ride ? (winning ? 'You did it! Mission finished. Pick another ride?' : 'End of the line! Now try the mission.') : null
  const markLine = problem?.line || step?.l || 0
  const won = ride && stamps.includes(ride.id)

  return (
    <div className="app" style={{ '--drive': `${drive}ms` }}>
      <Sky world={world} />
      <header className="top">
        <img className="giast" src={giast} width="900" height="325" alt="GIAST, Global Institute for Advanced Science and Technology" />
        <h1><Logo /> Code Express</h1>
        <nav aria-label="Main">
          <button type="button" className="button is-yellow" onClick={() => setDialog('rides')}><Icon name="ticket" /> Pick a ride</button>
          <button type="button" className="button" onClick={() => setDialog('saved')}><Icon name="folder" /> My programs</button>
        </nav>
        <p className="stamps" title="Finished missions"><Icon name="star" size={20} /> {stamps.length} of {RIDES.length}<span className="unseen"> missions finished</span></p>
        <div className="switches">
          <WorldPicker world={world} onPick={setWorld} />
          {canSpeak && (
            <button type="button" className="button" aria-pressed={reading} onClick={() => setReading(!reading)}><Icon name="talk" /> Read to me</button>
          )}
          <button type="button" className="round-button" aria-pressed={sound} onClick={() => setSoundOn(!sound)} aria-label="Sound" title={sound ? 'Turn sound off' : 'Turn sound on'}><Icon name={sound ? 'soundOn' : 'soundOff'} /></button>
          <button type="button" className="round-button" onClick={() => setDialog('help')} aria-label="How it works" title="How it works"><Icon name="help" /></button>
        </div>
      </header>

      <main>
        <div className="workshop">
          <section className="panel code" aria-label="Your code">
            <h2>{ride ? ride.title : 'My own program'}</h2>
            <div className="blocks" role="group" aria-label="Add a line">
              <span>Add:</span>
              {BLOCKS.map((b) => (
                <button key={b.name} type="button" onClick={() => block(b)}><Icon name={b.icon} size={14} />{b.name}</button>
              ))}
            </div>
            <Editor ref={editor} code={code} onChange={typed} onGo={go} line={markLine} tone={problem ? 'oops' : 'now'} />
            {unfinished && !problem && !run && <p className="unfinished"><b>Line {unfinished.line}</b> <Rich text={unfinished.say} /></p>}
            <button type="button" className="button is-go is-huge" onClick={go} disabled={engine !== 'ready' || busy}>
              {engine === 'loading' ? 'Warming up…' : engine === 'broken' ? 'No engine' : run ? 'Go again!' : 'Go!'}
            </button>
          </section>
          {ride && (
            <section className={`mission ${won ? 'is-won' : ''}`} aria-label="Mission">
              <div>
                <h2>Mission</h2>
                <p><Rich text={ride.mission} /></p>
              </div>
              {won && <span className="big-stamp" key={party}><Icon name="star" size={26} />Done</span>}
              {code !== ride.code && <button type="button" className="link" onClick={() => openPage(ride.id, ride.code)}>Put the first code back</button>}
            </section>
          )}
        </div>

        <div className="stage">
          <Narrator state={engine} step={cheer ? { ...step, say: cheer } : step} error={problem} rushing={rushing && !asking && index < last} asking={asking && !busy} thinking={thinking} checking={checking} cheering={winning} onAnswer={answer} />
          <div className={`scenery ${drawing ? 'has-paper' : ''}`}>
            <TrackMap map={run?.map || map} steps={run?.steps} index={index} time={drive} world={world} checking={checking} deciding={fresh && Boolean(step?.res)} rushing={rushing} />
            {drawing && <Paper ops={run?.ops || []} steps={run?.steps} index={index} ms={playing ? ms : 700} />}
          </div>
          <div className="shelves">
            <Boxes steps={run?.steps} index={index} quick={rushing} waiting={Boolean(parcels?.put.length)} />
            <Board out={run?.out || ''} steps={run?.steps} index={parcels?.print ? index - 1 : index} quick={rushing} />
          </div>
        </div>
      </main>

      <Controls steps={run?.steps} index={index} playing={playing} speed={speed} onSeek={seek} onPlay={toggle} onSpeed={setSpeed} />

      {dialog === 'rides' && <RidesDialog stamps={stamps} current={desk.rideId} onClose={() => setDialog(null)} onPick={(r) => { setSpeed(r.speed ?? 1); openPage(r.id, desk.drafts[r.id] ?? r.code) }} />}
      {dialog === 'saved' && (
        <SavedDialog saved={saved} onClose={() => setDialog(null)} onSave={(name) => save(name, code)} onOpen={(item) => openOwn(item.code)}
          onDelete={(name) => setSaved((old) => old.filter((item) => item.name !== name))} onNew={() => openOwn('')} />
      )}
      {dialog === 'help' && <HelpDialog onClose={() => setDialog(null)} />}
      <Flights parcels={parcels} leave={leave} time={fly} />
      {party > 0 && <Party key={party} />}
    </div>
  )
}
