// Runs Python away from the page, so a stuck program can never freeze the screen.
import { loadPyodide } from '../pyodide/pyodide.mjs'

const text = (name) => fetch(new URL(name, import.meta.url)).then((r) => {
  if (!r.ok) throw new Error(`Could not load ${name}`)
  return r.text()
})

const ready = (async () => {
  const [python, tracer, turtle] = await Promise.all([
    loadPyodide({ indexURL: new URL('../pyodide/', import.meta.url).href }),
    text('tracer.py'),
    text('turtle.py'),
  ])
  const engine = python.runPython('{"__name__": "engine"}')
  python.runPython(tracer, { globals: engine, filename: '<engine>' })
  engine.set('TURTLE_SOURCE', turtle)
  return { check: engine.get('check'), ride: engine.get('ride') }
})()

ready.then(
  () => postMessage({ type: 'ready' }),
  (error) => postMessage({ type: 'broken', message: String(error) }),
)

onmessage = async ({ data }) => {
  const { id, job, code, answers, seed } = data
  try {
    const engine = await ready
    const json = job === 'check' ? engine.check(code) : engine.ride(code, JSON.stringify(answers), seed)
    postMessage({ type: 'done', id, result: JSON.parse(json) })
  } catch (error) {
    postMessage({ type: 'failed', id, message: String(error) })
  }
}
