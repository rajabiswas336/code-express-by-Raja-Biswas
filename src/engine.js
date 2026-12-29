// Talks to the Python worker. If a program gets stuck where Python can't be interrupted
// (say, 9 ** 9 ** 9), the worker is thrown away and a new one is started.
const PATIENCE = 11000

let worker
let started
let nextId = 1
const waiting = new Map()
let tell = () => {}

function start() {
  worker = new Worker(new URL('python/worker.mjs', document.baseURI), { type: 'module' })
  started = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') { tell('ready'); resolve(); return }
      if (data.type === 'broken') { tell('broken'); reject(new Error(data.message)); return }
      const job = waiting.get(data.id)
      if (!job) return
      waiting.delete(data.id)
      clearTimeout(job.timer)
      if (data.type === 'done') job.resolve(data.result)
      else job.reject(new Error(data.message))
    }
    worker.onerror = () => { tell('broken'); reject(new Error('The Python engine could not start.')) }
  })
  started.catch(() => {})
}

export function startEngine(onState) {
  tell = onState
  if (!worker) start()
}

function restart() {
  worker.terminate()
  waiting.forEach((job) => { clearTimeout(job.timer); job.reject(new Error('stuck')) })
  waiting.clear()
  tell('loading')
  start()
}

async function ask(message) {
  await started
  const id = nextId++
  return new Promise((resolve, reject) => {
    const timer = setTimeout(restart, PATIENCE)
    waiting.set(id, { resolve, reject, timer })
    worker.postMessage({ id, ...message })
  })
}

export const checkCode = (code) => ask({ job: 'check', code })
export const rideCode = (code, answers, seed) => ask({ job: 'ride', code, answers, seed })
