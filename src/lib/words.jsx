// The engine writes **names** and `code` in its sentences. Show them, or say them out loud.
export function Rich({ text }) {
  return text.split(/(\*\*.+?\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>
    return part
  })
}

const SPOKEN = [
  [/\*\*|`|"/g, ''], [/_/g, ' '], [/ \* /g, ' times '], [/ \+ /g, ' plus '], [/ - /g, ' minus '],
  [/ \/ /g, ' divided by '], [/ % /g, ' mod '], [/ == /g, ' is the same as '], [/ > /g, ' is bigger than '], [/ < /g, ' is smaller than '],
]

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function hush() {
  if (canSpeak) window.speechSynthesis.cancel()
}

/** Reads a sentence out loud. Calls `done` when finished, even if this browser has no voice. */
export function speak(text, done = () => {}) {
  if (!canSpeak) { done(); return }
  hush()
  const plain = SPOKEN.reduce((said, [from, to]) => said.replace(from, to), text)
  const voice = new SpeechSynthesisUtterance(plain)
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    clearTimeout(limit)
    done()
  }
  const limit = setTimeout(finish, 2000 + plain.length * 95)
  voice.lang = 'en-US'
  voice.rate = 0.95
  voice.onend = finish
  voice.onerror = finish
  window.speechSynthesis.speak(voice)
}
