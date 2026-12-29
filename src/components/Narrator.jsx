import { useEffect, useRef, useState } from 'react'
import { Rich, canSpeak, speak } from '../lib/words.jsx'
import { Driver, Icon } from './icons.jsx'

function Question({ onAnswer }) {
  const [text, setText] = useState('')
  const field = useRef(null)
  useEffect(() => { field.current?.focus() }, [])
  return (
    <form className="question" onSubmit={(event) => { event.preventDefault(); onAnswer(text) }}>
      <input ref={field} value={text} onChange={(event) => setText(event.target.value)} aria-label="Your answer" placeholder="Type your answer" autoComplete="off" />
      <button type="submit" className="button is-go">Send</button>
    </form>
  )
}

// The driver explains what is happening, one stop at a time.
export default function Narrator({ state, step, error, rushing, onAnswer, asking, thinking, checking, cheering }) {
  let mood = 'happy'
  let text = 'Write some code, then press **Go!** I will drive through it line by line.'
  if (state === 'loading') text = 'Warming up the engine. This takes a moment the first time.'
  if (state === 'broken') text = 'The engine did not start. Check the internet and load this page again.'
  if (thinking) text = 'Python is thinking hard about this one. Hold on!'
  if (step) text = checking ? step.check.q : step.say
  if (rushing) text = 'Full steam ahead! Press pause to look around.'
  if (asking || checking) mood = 'ask'
  if (cheering) mood = 'win'
  const problem = error && (!step || step.k === 'error') ? error : null
  if (problem) { text = problem.say; mood = 'oops' }
  if (step?.k === 'long') mood = 'oops'

  return (
    <section className={`narrator is-${mood}`} aria-label="The driver says" aria-live={rushing ? 'off' : 'polite'}>
      <Driver mood={mood} talk={rushing ? 'rushing' : text} />
      <div className="bubble">
        <div className="narrator-words">
          <p className="say">{problem?.line > 0 && <b className="line-no">Line {problem.line}</b>}<Rich text={text} /></p>
          {problem && <p className="hint"><Rich text={problem.hint} /></p>}
          {problem?.python && <p className="python-says">Python calls this: <code>{problem.python}</code></p>}
          {step?.math && !rushing && !problem && (
            <p className="math" key={step.math.slice(0, -1).join()}>
              {(checking ? step.math.slice(0, -1) : step.math).map((part, i) => (
                <span key={i} className="math-part">{i > 0 && <span className="math-arrow" aria-label="becomes">→</span>}<code className={i < step.math.length - 1 ? undefined : step.check ? `is-answer is-${step.res}` : 'is-answer'}>{part}</code></span>
              ))}
              {checking && <span className="math-part"><span className="math-arrow" aria-hidden="true">→</span><code className="is-question">?</code></span>}
            </p>
          )}
          {asking && <Question key={step.n + step.out} onAnswer={onAnswer} />}
        </div>
        {canSpeak && (step || problem) && !rushing && (
          <button type="button" className="round-button" onClick={() => speak(problem ? `${problem.say} ${problem.hint}` : text)} aria-label="Read this to me" title="Read this to me">
            <Icon name="soundOn" />
          </button>
        )}
      </div>
    </section>
  )
}
