// Works out which values move at a stop: `fetch` goes from a box to the train, `put` goes from the
// train to a box, and `print` goes from the train to the board.
const LISTS = ['list', 'tuple', 'set']
const RESTS = new Set(['end', 'error', 'oops', 'long', 'ask'])

export const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const short = (text, most) => (text.length > most ? `${text.slice(0, most - 1)}…` : text)

function textOf(value) {
  if (value.t === 'num') return short(value.v, 9)
  if (value.t === 'str') return short(value.v.trim() || '" "', 11)
  if (value.t === 'bool') return value.v ? 'True' : 'False'
  if (LISTS.includes(value.t)) return value.v.length ? 'list' : '[ ]'
  return { dict: 'labels', turtle: 'turtle', thing: value.cls }[value.t] || ''
}

// The part that is new. For a list that grew or had one thing swapped, that is only the one thing.
function news(before, value) {
  if (!LISTS.includes(value.t) || before?.t !== value.t) return value
  if (value.v.length < before.v.length) return null // something was taken out, so nothing arrives
  const changed = value.v.filter((item, i) => !isSame(item, before.v[i]))
  return changed.length === 1 ? changed[0] : value
}

// The names a line looks at, leaving out words in quotes and the box it is about to fill.
function namesIn(line) {
  if (/^\s*(def|class|import|from|global)\b/.test(line)) return []
  const bare = line
    .replace(/\bf(["'])(.*?)\1/g, (_, quote, words) => (words.match(/{[^}]*}/g) || []).join(' '))
    .replace(/(["']).*?\1/g, '')
    .replace(/#.*/, '')
    .replace(/^\s*for\s.+?\sin\s/, '')
    .replace(/^\s*[\w.,\s]+=(?!=)/, '')
  return [...new Set(bare.match(/(?<![\w.])[A-Za-z_]\w*/g))]
}

export function parcelsAt(run, index) {
  const step = run.steps[index]
  const last = run.steps[index - 1]
  if (!step) return null
  const fetch = []
  const put = []

  if (last && step.l && !RESTS.has(step.k)) {
    for (const name of namesIn(run.code.split('\n')[step.l - 1] || '')) {
      for (const depth of new Set([last.frames.length - 1, 0])) {
        let value = last.frames[depth]?.vars.find(([key]) => key === name)?.[1]
        if (!value) continue
        if (step.hl?.v === name && LISTS.includes(value.t)) value = value.v[step.hl.i] || value
        if (['turtle', 'none', 'obj'].includes(value.t)) break
        fetch.push({ name, depth, kind: value.t, text: textOf(value) })
        break
      }
    }
  }
  step.frames.forEach((frame, depth) => {
    const old = last?.frames[depth]?.name === frame.name ? new Map(last.frames[depth].vars) : new Map()
    frame.vars.forEach(([name, value]) => {
      const before = old.get(name)
      if (before && isSame(before, value)) return
      const item = news(before, value)
      if (item) put.push({ name, depth, kind: item.t, text: textOf(item) || 'nothing' })
    })
  })
  const print = run.out.slice(last?.out ?? 0, step.out).trim().split('\n')[0]
  if (!fetch.length && !put.length && !print) return null
  return { fetch: fetch.slice(0, 3), put: put.slice(0, 4), print: short(print, 18) }
}
