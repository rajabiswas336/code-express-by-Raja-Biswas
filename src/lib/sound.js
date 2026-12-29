// Small train noises made in the browser, so there are no sound files to load.
let ctx
let on = true

export const setSound = (value) => { on = value }

function audio() {
  ctx ||= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, start, length, volume = 0.08, type = 'sine') {
  const a = audio()
  const osc = a.createOscillator()
  const gain = a.createGain()
  const t = a.currentTime + start
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

let hiss
function puff(volume = 0.05) {
  const a = audio()
  if (!hiss) {
    hiss = a.createBuffer(1, a.sampleRate * 0.12, a.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  }
  const source = a.createBufferSource()
  const filter = a.createBiquadFilter()
  const gain = a.createGain()
  source.buffer = hiss
  filter.type = 'bandpass'
  filter.frequency.value = 900
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(a.destination)
  source.start()
}

const SOUNDS = {
  whistle: () => { [622, 740, 932].forEach((f) => { tone(f, 0, 0.22, 0.04, 'triangle'); tone(f, 0.28, 0.5, 0.04, 'triangle') }) },
  chuff: () => puff(),
  pop: () => { tone(440, 0, 0.09, 0.05, 'triangle'); tone(660, 0.05, 0.12, 0.05, 'triangle') },
  ding: () => { tone(1046, 0, 0.35, 0.06); tone(1568, 0.05, 0.35, 0.04) },
  yes: () => { tone(659, 0, 0.16, 0.06, 'triangle'); tone(988, 0.12, 0.3, 0.06, 'triangle') },
  no: () => { tone(440, 0, 0.18, 0.06, 'triangle'); tone(349, 0.15, 0.3, 0.06, 'triangle') },
  ask: () => { tone(523, 0, 0.18); tone(784, 0.14, 0.3) },
  oops: () => { tone(294, 0, 0.25, 0.07, 'triangle'); tone(220, 0.2, 0.45, 0.07, 'triangle') },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.4, 0.07, 'triangle')) },
}

export function play(name) {
  if (!on) return
  try { SOUNDS[name]() } catch { /* no sound on this device: the ride goes on */ }
}
