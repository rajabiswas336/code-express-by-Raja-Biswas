import { Icon } from './icons.jsx'

// `ms` is how long the train spends on each stop.
export const SPEEDS = [
  { name: 'Slow', ms: 4500 },
  { name: 'Normal', ms: 2800 },
  { name: 'Fast', ms: 1200 },
  { name: 'Rocket', ms: 100 },
]

export default function Controls({ steps, index, playing, speed, onSeek, onPlay, onSpeed }) {
  const off = !steps
  const last = steps ? steps.length - 1 : 0
  return (
    <section className="controls" aria-label="Train controls">
      <div className="buttons">
        <button type="button" className="round-button" disabled={off || index === 0} onClick={() => onSeek(0)} aria-label="Back to the start" title="Back to the start"><Icon name="first" /></button>
        <button type="button" className="round-button" disabled={off || index === 0} onClick={() => onSeek(index - 1)} aria-label="One stop back" title="One stop back"><Icon name="back" /></button>
        <button type="button" className="round-button is-big" disabled={off} onClick={onPlay} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}><Icon name={playing ? 'pause' : 'play'} size={30} /></button>
        <button type="button" className="round-button" disabled={off || index === last} onClick={() => onSeek(index + 1)} aria-label="Next stop" title="Next stop"><Icon name="next" /></button>
        <button type="button" className="round-button" disabled={off || index === last} onClick={() => onSeek(last)} aria-label="Go to the end" title="Go to the end"><Icon name="last" /></button>
      </div>
      <label className="scrub">
        <span>{off ? 'Press Go to start the ride' : steps[index].k === 'ask' ? `Stop ${index + 1}. The train is waiting for your answer` : `Stop ${index + 1} of ${steps.length}`}</span>
        <input type="range" min="0" max={last} value={index} disabled={off} onChange={(event) => onSeek(Number(event.target.value))}
          style={{ '--done': `${last ? (index / last) * 100 : 0}%` }} aria-label="Move the train to any stop" />
      </label>
      <fieldset className="speeds">
        <legend className="unseen">Speed</legend>
        {SPEEDS.map(({ name }, i) => (
          <label key={name} className={speed === i ? 'is-on' : undefined}>
            <input type="radio" name="speed" checked={speed === i} onChange={() => onSpeed(i)} />{name}
          </label>
        ))}
      </fieldset>
    </section>
  )
}
