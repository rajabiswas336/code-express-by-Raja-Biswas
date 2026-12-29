// Draws the program as a railway. Stations are lines of code, `if` is a switch, and a loop is a real
// loop of track. Everything here is plain numbers; TrackMap.jsx turns it into pictures.

const ROW = 50 // height of one ordinary station
const R = 18 // radius of a bend
const SIGN = 34 // height of a sign
const CHAR = 8.9 // width of one letter on a sign
const LEFT = 24 // room for the track itself
const GAP = 26 // room between side-by-side tracks
const LONGEST = 28
const STOPS = new Set(['break', 'continue', 'return', 'raise']) // after these the train uses a tunnel

export const signText = (code) => (code.length > LONGEST ? `${code.slice(0, LONGEST - 1)}…` : code)
export const signWidth = (code) => Math.round(signText(code).length * CHAR + 44)
export const SIGN_HEIGHT = SIGN
export const SIGN_LEFT = 22

// Labels stand to the right of the track, where a waiting train does not cover them.
const beside = (x, text) => x + 28 + text.length * 4.2

const reach = (item) => SIGN_LEFT + signWidth(item.code) + 6
const widest = (items) => items.reduce((most, item) => {
  const size = measure(item)
  return { l: Math.max(most.l, size.l), r: Math.max(most.r, size.r) }
}, { l: LEFT, r: LEFT })

// How far an item reaches to the left and right of its own track.
function measure(item) {
  const size = { l: LEFT, r: reach(item) }
  if (item.type === 'split') {
    const cols = item.cols.map((col) => widest(col.body))
    const r = cols.slice(1).reduce((x, col) => x + GAP + col.l + col.r, cols[0].r)
    size.l = Math.max(size.l, cols[0].l)
    size.r = Math.max(size.r, r)
  }
  if (item.type === 'loop') {
    const body = widest(item.body)
    size.l = body.l + GAP + LEFT / 2
    size.r = Math.max(size.r, body.r + GAP + LEFT / 2)
  }
  if (item.type === 'group') {
    const body = widest(item.body)
    size.l = body.l
    size.r = Math.max(size.r, body.r)
  }
  if (item.after?.length) {
    const after = widest(item.after)
    size.l = Math.max(size.l, after.l)
    size.r = Math.max(size.r, after.r)
  }
  return size
}

// A path is a list of ['L', x, y] and ['Q', bendX, bendY, x, y]. Points let the train ride it.
function toPoints(from, path) {
  const points = [[from.x, from.y]]
  for (const step of path) {
    const [x0, y0] = points.at(-1)
    if (step[0] === 'L') {
      if (step[1] !== x0 || step[2] !== y0) points.push([step[1], step[2]])
    } else {
      const [, cx, cy, x, y] = step
      for (let i = 1; i <= 8; i += 1) {
        const t = i / 8
        const u = 1 - t
        points.push([u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y])
      }
    }
  }
  return points
}

const toD = (from, path) => `M${from.x} ${from.y} ${path.map((step) => step[0] + step.slice(1).join(' ')).join(' ')}`

export function layTrack(map) {
  const stations = []
  const edges = []
  const pills = []
  const tunnels = []
  let joints = 0

  const joint = (x, y) => ({ id: `J${joints++}`, x, y })
  const connect = (from, to, path) => {
    if (from) edges.push({ from: from.id, to: to.id, d: toD(from, path), points: toPoints(from, path) })
  }
  const straight = (from, to) => connect(from, to, [['L', to.x, to.y]])
  const spare = (x, y1, y2) => { // track with nothing to follow, like the bit inside a tunnel
    const from = { x, y: y1 }
    const path = [['L', x, y2]]
    edges.push({ d: toD(from, path), points: toPoints(from, path) })
  }
  const add = (item, x, y, kind = 'stop') => {
    const station = { id: item.id, line: item.line, code: item.code, act: item.act, x, y, kind }
    stations.push(station)
    return station
  }

  function items(list, x, y, at) {
    for (const item of list) {
      const place = { split, loop, group }[item.type] || stop;
      ({ y, at } = place(item, x, y, at))
      if (item.after?.length) ({ y, at } = items(item.after, x, y, at))
    }
    return { y, at }
  }

  function stop(item, x, y, at) {
    const station = add(item, x, y + ROW / 2)
    straight(at, station)
    if (!STOPS.has(item.act)) return { y: y + ROW, at: station }
    spare(x, station.y, station.y + 30)
    tunnels.push({ x, y: station.y + 34 })
    return { y: y + ROW + 24, at: null }
  }

  function group(item, x, y, at) {
    const head = stop(item, x, y, at)
    return items(item.body, x, head.y, head.at)
  }

  function split(item, x, y, at) {
    const head = add(item, x, y + ROW / 2, 'check')
    straight(at, head)
    const fork = head.y + SIGN / 2
    const top = fork + 2 * R + 6
    const sizes = item.cols.map((col) => widest(col.body))
    let side = x
    const ends = item.cols.map((col, i) => {
      if (i > 0) side += sizes[i - 1].r + GAP + sizes[i].l
      let from = head
      if (i > 0) {
        from = joint(side, top)
        connect(head, from, [
          ['L', x, fork], ['Q', x, fork + R, x + R, fork + R],
          ['L', side - R, fork + R], ['Q', side, fork + R, side, fork + 2 * R], ['L', side, top],
        ])
      }
      if (col.label) pills.push({ x: beside(side, col.label), y: top, text: col.label, of: item.id, side: i === 0 ? 'yes' : 'no' })
      return { x: side, ...items(col.body, side, top + 4, from) }
    })
    const bottom = Math.max(...ends.map((end) => end.y), top + 14)
    if (!ends.some((end) => end.at)) return { y: bottom, at: null }
    const merge = joint(x, bottom + 2 * R)
    ends.forEach((end, i) => {
      if (i === 0) connect(end.at, merge, [['L', x, merge.y]])
      else {
        connect(end.at, merge, [
          ['L', end.x, bottom], ['Q', end.x, bottom + R, end.x - R, bottom + R],
          ['L', x + R, bottom + R], ['Q', x, bottom + R, x, merge.y],
        ])
      }
    })
    return { y: merge.y, at: merge }
  }

  function loop(item, x, y, at) {
    const size = widest(item.body)
    const left = x - size.l - GAP
    const right = x + size.r + GAP
    const roof = y + 10
    const enter = joint(x, roof + R)
    straight(at, enter)
    const head = add(item, x, enter.y + 16, 'loop')
    straight(enter, head)
    const fork = head.y + SIGN / 2
    const top = fork + 2 * R + 6
    pills.push({ x: beside(x, item.labels[0]), y: top, text: item.labels[0], of: item.id, side: 'yes' })
    pills.push({ x: right, y: top - 4, text: item.labels[1], of: item.id, side: 'no' })
    const end = items(item.body, x, top + 4, head)
    const floor = end.y + R
    connect(end.at, enter, [
      ['L', x, end.y], ['Q', x, floor, x - R, floor], ['L', left + R, floor], ['Q', left, floor, left, floor - R],
      ['L', left, roof + R], ['Q', left, roof, left + R, roof], ['L', x - R, roof], ['Q', x, roof, x, enter.y],
    ])
    const out = floor + R + 14
    const leave = joint(x, out + R)
    connect(head, leave, [
      ['L', x, fork], ['Q', x, fork + R, x + R, fork + R], ['L', right - R, fork + R], ['Q', right, fork + R, right, fork + 2 * R],
      ['L', right, out - R], ['Q', right, out, right - R, out], ['L', x + R, out], ['Q', x, out, x, leave.y],
    ])
    return { y: leave.y, at: leave }
  }

  // The main line.
  const start = add({ id: 'start', code: 'Start', act: 'start' }, 0, 0, 'start')
  spare(0, -98, 0)
  const main = items(map.main, 0, 22, start)
  const finish = add({ id: 'end', code: 'The end', act: 'end' }, 0, main.y + ROW / 2, 'end')
  straight(main.at, finish)

  // One short line for every function, standing next to the main line.
  let x = widest(map.main).r
  for (const line of map.lines) {
    const size = widest([...line.body, { type: 'stmt', code: line.code }])
    x += 40 + size.l
    const head = add({ ...line, act: 'def' }, x, 22 + ROW / 2, 'head')
    spare(x, head.y - 46, head.y)
    tunnels.push({ x, y: head.y - 46, entry: true })
    const end = items(line.body, x, head.y + ROW / 2, head)
    if (end.at) {
      spare(x, end.at.y, end.y + 22)
      tunnels.push({ x, y: end.y + 26 })
    }
    x += size.r
  }

  const box = { x1: -84, y1: -104, x2: 60, y2: 60 }
  const grow = (px, py) => {
    box.x1 = Math.min(box.x1, px)
    box.x2 = Math.max(box.x2, px)
    box.y1 = Math.min(box.y1, py)
    box.y2 = Math.max(box.y2, py)
  }
  stations.forEach((s) => { grow(s.x - 16, s.y - 24); grow(s.x + reach(s), s.y + 24) })
  edges.forEach((edge) => edge.points.forEach(([px, py]) => { grow(px - 14, py); grow(px + 14, py) }))
  tunnels.forEach((t) => grow(t.x, t.y + 14))

  return { stations, edges, pills, tunnels, box, byId: new Map(stations.map((s) => [s.id, s])), route: makeRoutes(edges) }
}

// The way from one station to the next along the track, or null if the train needs a tunnel.
function makeRoutes(edges) {
  const from = new Map()
  edges.forEach((edge) => {
    if (!edge.from) return
    if (!from.has(edge.from)) from.set(edge.from, [])
    from.get(edge.from).push(edge)
  })
  const known = new Map()
  return (a, b) => {
    const key = `${a}>${b}`
    if (!known.has(key)) known.set(key, search(from, a, b))
    return known.get(key)
  }
}

function search(from, a, b) {
  const queue = [[a, []]]
  const seen = new Set()
  while (queue.length) {
    const [place, points] = queue.shift()
    for (const edge of from.get(place) || []) {
      const way = points.concat(points.length ? edge.points.slice(1) : edge.points)
      if (edge.to === b) return way
      if (edge.to.startsWith('J') && !seen.has(edge.to)) {
        seen.add(edge.to)
        queue.push([edge.to, way])
      }
    }
  }
  return null
}

// The two rails, one on each side of the line the train rides along.
export function railsOf(points, gap = 5.5) {
  const side = (by) => points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]
    const [bx, bY] = points[Math.min(points.length - 1, i + 1)]
    const size = Math.hypot(bx - ax, bY - ay) || 1
    return `${i ? 'L' : 'M'}${(x - ((bY - ay) / size) * by).toFixed(1)} ${(y + ((bx - ax) / size) * by).toFixed(1)}`
  }).join('')
  return side(gap) + side(-gap)
}

// Riding a line of points.
export function lengthOf(points) {
  let total = 0
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return total
}

export function pointAt(points, distance) {
  let [px, py] = points[0]
  let [nx, ny] = points[1]
  if (distance <= 0) { // behind the first point: carry on straight backwards
    const size = Math.hypot(nx - px, ny - py) || 1
    return { x: px + ((nx - px) / size) * distance, y: py + ((ny - py) / size) * distance, angle: Math.atan2(ny - py, nx - px) }
  }
  let left = distance
  for (let i = 1; i < points.length; i += 1) {
    [px, py] = points[i - 1];
    [nx, ny] = points[i]
    const size = Math.hypot(nx - px, ny - py)
    if (left <= size || i === points.length - 1) {
      const t = size ? Math.min(1, left / size) : 0
      return { x: px + (nx - px) * t, y: py + (ny - py) * t, angle: Math.atan2(ny - py, nx - px) }
    }
    left -= size
  }
  return { x: nx, y: ny, angle: 0 }
}
