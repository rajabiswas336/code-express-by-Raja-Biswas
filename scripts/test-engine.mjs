// Runs every starter program and a pile of typical beginner mistakes through the real engine.
//   npm test              short report
//   npm test -- rocket    show every stop of one ride
import { readFileSync } from 'node:fs'
import { loadPyodide } from 'pyodide'
import { RIDES } from '../src/rides.js'

const read = (name) => readFileSync(new URL(`../public/python/${name}`, import.meta.url), 'utf8')
const python = await loadPyodide()
const engine = python.runPython('{"__name__": "engine"}')
python.runPython(read('tracer.py'), { globals: engine, filename: '<engine>' })
engine.set('TURTLE_SOURCE', read('turtle.py'))

const ride = (code, answers = [], seed = 1) => ({ code, ...JSON.parse(engine.get('ride')(code, JSON.stringify(answers), seed)) })
const check = (code) => JSON.parse(engine.get('check')(code))

let failed = 0
const test = (name, ok, detail = '') => {
  if (!ok) failed += 1
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     ${detail}`}`)
}
const says = (run) => run.steps.map((s) => `${s.k} ${s.n}: ${s.say}${s.math ? `   [${s.math.join(' -> ')}]` : ''}`)

const only = process.argv[2]
if (only) {
  const found = RIDES.find((r) => r.id === only)
  const run = ride(found.code, ['Sam', '9', '5', '5', '5'])
  console.log(says(run).join('\n'), `\n--- ${run.status}\n${run.out}`)
  process.exit(0)
}

// Every starter program runs, and its mission is not already won.
const answers = { talk: ['Sam', '9'], guess: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] }
for (const r of RIDES) {
  const run = ride(r.code, answers[r.id])
  test(`${r.id} runs`, run.status === (r.id === 'bug' ? 'error' : 'ok'), JSON.stringify(run.error || run.status))
  if (r.id !== 'guess') test(`${r.id} mission is still open`, !r.won(run))
}

// Every mission can be won.
const wins = {
  hello: (c) => c + 'print("I am Sam")\n',
  boxes: (c) => c.replace('apples = 3', 'apples = 6'),
  bug: (c) => c.replace('scroe', 'score'),
  rocket: (c) => c.replace('count = 3', 'count = 5'),
  jumps: (c) => c.replace('1, 5', '1, 9'),
  choice: (c) => c.replace('110', '130'),
  party: (c) => c.replace('for friend', 'friends.append("A")\nfriends.append("B")\nfor friend'),
  square: (c) => c.replace('range(4)', 'range(3)').replace('90', '120'),
  rainbow: (c) => c.replace('61', '91'),
  flowers: (c) => c.replace('t.hideturtle', 'flower(0, -80, "purple")\nt.hideturtle'),
  talk: (c) => c + 'pet = input("Favourite animal? ")\n',
  cheer: (c) => c + 'cheer("Ali")\ncheer("Zoe")\n',
  machine: (c) => c.replace('double(4)', 'double(10)'),
  tables: (c) => c.replace('1, 4', '1, 6'),
  guess: (c) => c.replace('random.randint(1, 10)', '4'),
}
for (const r of RIDES) {
  const run = ride(wins[r.id](r.code), r.id === 'guess' ? ['4'] : ['Sam', '9', 'cat'])
  test(`${r.id} mission can be won`, run.status === 'ok' && r.won(run), JSON.stringify([run.status, run.out, run.error]))
}

// Mistakes get a clear message on the right line.
const mistakes = [
  ['missing colon', 'n = 1\nif n > 0\n    print(n)', 2, /colon/],
  ['missing quote', 'print("hi)', 1, /quote/],
  ['open bracket', 'print("hi"', 1, /bracket/],
  ['extra bracket', 'print("hi"))', 1, /bracket/],
  ['no indent', 'for i in range(3):\nprint(i)', 2, /right/],
  ['too much indent', 'a = 1\n    b = 2', 2, /right/],
  ['lines do not line up', 'if True:\n        a = 1\n    b = 2', 3, /line up/],
  ['one equals sign', 'x = 1\nif x = 1:\n    pass', 2, /equals/],
  ['old print', 'print "hi"', 1, /brackets/],
  ['backwards box', '5 = x', 1, /left/],
  ['lonely else', 'a = 1\nelse:\n    a = 2', 2, /if/],
  ['break outside', 'break', 1, /wrong place/],
  ['number first', '1player = 5', 1, /number/],
  ['curly quotes', 'print(“hi”)', 1, /strange/],
  ['missing comma', 'a = [1 2]', 1, /comma/],
  ['spelling', 'pritn("hi")', 1, /pritn/],
  ['word plus number', 'a = "x" + 1', 1, /Words and numbers/],
  ['compare', 'a = "5" > 3', 1, /compared/],
  ['divide by zero', 'a = 0\nb = 5 / a', 2, /zero/],
  ['list too short', 'a = [1]\nprint(a[5])', 2, /wagon/],
  ['int of word', 'a = int("cat")', 1, /cat/],
  ['no such toolbox', 'import pygame', 1, /pygame/],
  ['method typo', 'a = []\na.apend(1)', 2, /apend/],
  ['bad colour', 'import turtle\nturtle.color("purpel")', 2, /purpel/],
  ['no way out', 'def f():\n    f()\nf()', 2, /calling itself/],
  ['error in a trick', 'def f(a):\n    return a / 0\nf(3)', 2, /zero/],
  ['js is closed', 'import js', 1, /toolbox/],
]
for (const [name, code, line, words] of mistakes) {
  const run = ride(code)
  const e = run.error
  test(`mistake: ${name}`, e && e.line === line && words.test(e.say), JSON.stringify(run.error || run.status))
}

// The tricky parts of following a program.
const forever = ride('while True:\n    x = 1')
test('endless loop is stopped', forever.status === 'long')
const stubborn = ride('while True:\n    try:\n        x = int("a")\n    except:\n        pass')
test('endless loop with except is stopped', stubborn.status === 'long')
const ask = ride('a = input("One?")\nb = input("Two?")', ['x'])
const done = ride('a = input("One?")\nb = input("Two?")', ['x', 'y'])
test('input pauses and carries on', ask.status === 'input' && ask.prompt === 'Two?' && done.status === 'ok'
  && done.steps[ask.steps.length - 1].n === ask.steps.at(-1).n, JSON.stringify(ask.steps))
const nested = ride(RIDES.find((r) => r.id === 'tables').code)
const rounds = nested.steps.filter((s) => s.n === '3' && s.res === 'yes').map((s) => s.round)
test('inner loop counts from 1 again', rounds.join() === [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5].join(), rounds.join())
const wide = ride('a = [\n  1,\n  2,\n]\nprint(\n  "x",\n  a[0],\n)')
test('a statement over many lines is one stop', wide.steps.length === 3, says(wide).join(' | '))
const fact = ride('def f(n):\n    if n == 1:\n        return 1\n    return n * f(n - 1)\nprint(f(4))')
test('a trick can call itself', fact.out === '24\n' && fact.steps.some((s) => s.frames.length === 5), fact.out)
const caught = ride('try:\n    a = 1 / 0\nexcept ZeroDivisionError:\n    print("safe")\nfinally:\n    print("bye")')
test('try and except', caught.status === 'ok' && caught.out === 'safe\nbye\n', says(caught).join(' | '))
const klass = ride('class Dog:\n    def __init__(self, name):\n        self.name = name\n    def bark(self):\n        print(self.name, "says woof")\nd = Dog("Rex")\nd.bark()')
test('classes', klass.status === 'ok' && klass.steps.at(-1).frames[0].vars[0][1].t === 'thing', JSON.stringify(klass.steps.at(-1)))
const match = ride('x = 2\nmatch x:\n    case 1:\n        print("one")\n    case 2:\n        print("two")\n    case _:\n        print("other")')
test('match and case', match.out === 'two\n', says(match).join(' | '))
const extras = ride('import time, random, math\nfrom turtle import *\ntime.sleep(50)\nf = lambda a: a + 1\nb = [f(i) for i in range(3)]\nc = sum(i for i in b)\nspeed(0)\nfillcolor("gold")\nbegin_fill()\ncircle(40)\nend_fill()\ns = Screen()\ns.setup(400, 400)\nx, y = 1, 2\ndone()')
test('everyday extras', extras.status === 'ok' && extras.ops.some((o) => o[0] === 'F'), JSON.stringify(extras.error))
const circle = ride('import turtle\nturtle.circle(50)\nturtle.circle(-50)\nturtle.circle(50, -90)\nprint(turtle.heading())')
const last = circle.ops.filter((o) => o[0] === 'L')
test('circles close up', Math.hypot(last[45][4], last[45][5]) < 0.5, JSON.stringify(last[45]))
const lives = says(ride('lives = 3\nlives = lives - 1\nlives -= 1\nlives += 5\nlives = 2\nlives = 2')).join(' | ')
test('says when a number goes down or up', /goes down from 3 to 2.*goes down from 2 to 1.*goes up from 1 to 6.*goes down from 6 to 2.*old value is gone/.test(lives), lives)
// What the signal shows at a condition.
const signal = (code, nth = 0) => {
  const { q, join = '', parts } = ride(code).steps.filter((step) => step.check)[nth].check
  return `${q} ${parts.map((p) => `${p.lfrom ? `${p.lfrom}=` : ''}${p.l}${p.op ? ` ${p.op} ${p.rfrom ? `${p.rfrom}=` : ''}${p.r}` : ''}:${p.ok}`).join(` ${join} `)}`
}
const signals = [
  ['n = 3\nwhile n > 0:\n    n = 0', 0, 'Is 3 bigger than 0? n=3 > 0:true'],
  ['n = 3\nwhile n > 0:\n    n = 0', 1, 'Is 0 bigger than 0? n=0 > 0:false'],
  ['n = 7\nif n % 2 == 0:\n    pass', 0, 'Is 7 % 2 the same as 0? n % 2=1 == 0:false'],
  ['bag = ["map"]\nif len(bag) >= 2:\n    pass\nelif "map" in bag:\n    pass', 1, 'Is "map" inside bag? "map" in bag=[\'map\']:true'],
  ['a = 7\nb = 1\nif a > 5 and b > 5:\n    pass', 0, 'Is `7 > 5 and 1 > 5` true? a=7 > 5:true and b=1 > 5:false'],
  ['a = 7\nb = 1\nif a > 5 or b > 5:\n    pass', 0, 'Is `7 > 5 or 1 > 5` true? a=7 > 5:true or b=1 > 5:null'],
  ['sunny = True\nif not sunny:\n    pass', 0, 'Is `not True` true? not sunny=not True:false'],
  ['while True:\n    break', 0, 'Is **True** true? True:true'],
  ['def big(n):\n    print("once")\n    return n > 3\nif big(5):\n    pass', 0, 'Is `big(5)` true? big(5):true'],
]
for (const [code, nth, want] of signals) {
  const got = signal(code, nth)
  test(`signal shows ${want}`, got === want, got)
}
test('checking does not run code twice', ride(signals.at(-1)[0]).out === 'once\n')
test('the question starts every answer', signals.every(([code]) => ride(code).steps.every((step) => !step.check || step.say.startsWith(step.check.q))))
const seeds = [ride(RIDES.at(-1).code, [], 5), ride(RIDES.at(-1).code, [], 5)].map((r) => JSON.stringify(r.steps.at(-1).frames))
test('same seed, same secret', seeds[0] === seeds[1])

// Every stop must have a station on the map.
for (const code of [...RIDES.map((r) => r.code), 'try:\n    a = 1 / 0\nexcept ZeroDivisionError:\n    print("safe")']) {
  const run = ride(code, ['3', '3'])
  const ids = new Set(['start', 'end'])
  const walk = (list) => list.forEach((s) => { ids.add(s.id); walk(s.body || []); walk(s.after || []); (s.cols || []).forEach((c) => walk(c.body)) })
  walk(run.map.main)
  run.map.lines.forEach((l) => { ids.add(l.id); walk(l.body) })
  const lost = run.steps.filter((s) => !ids.has(s.n))
  if (lost.length) test('every stop is on the map', false, JSON.stringify(lost[0]))
  if (JSON.stringify(check(code).map) !== JSON.stringify(run.map)) test('live map equals ride map', false, code)
}

console.log(failed ? `\n${failed} failed` : '\nAll good')
process.exit(failed ? 1 : 0)
