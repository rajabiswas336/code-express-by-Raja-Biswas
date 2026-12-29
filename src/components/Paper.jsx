import { useEffect, useMemo, useRef, useState } from 'react'

// The turtle's paper. `ops` is the whole drawing; we show the first `count` pieces of it, and the
// piece being drawn right now can be half finished.
function paint(ctx, size, area, ops, count) {
  const ratio = window.devicePixelRatio || 1
  const { w, h } = size
  const scale = Math.min(w / (area.x2 - area.x1), h / (area.y2 - area.y1))
  const X = (x) => w / 2 + (x - (area.x1 + area.x2) / 2) * scale
  const Y = (y) => h / 2 - (y - (area.y1 + area.y2) / 2) * scale
  const done = Math.floor(count)
  const part = count - done
  const turtles = new Map()
  const fills = new Map()
  const wiped = new Map()
  let paper = '#ffffff'
  for (let i = 0; i < done; i += 1) {
    const op = ops[i]
    if (op[0] === 'F') fills.set(op[4], [...(fills.get(op[4]) || []), op])
    if (op[0] === 'C') wiped.set(op[1], i)
    if (op[0] === 'B') paper = op[1]
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, w, h)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let i = 0; i <= done && i < ops.length; i += 1) {
    const visible = (id) => i > (wiped.get(id) ?? -1)
    for (const fill of fills.get(i) || []) {
      if (!visible(fill[1])) continue
      ctx.fillStyle = fill[3]
      ctx.beginPath()
      fill[2].forEach(([x, y], k) => (k ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))))
      ctx.fill()
    }
    const now = i === done
    if (now && !part) break
    const [kind, id, ...rest] = ops[i]
    if (kind === 'B') continue
    if (kind === 'N') { turtles.set(id, { x: 0, y: 0, h: 0, color: '#000000', seen: true }); continue }
    const turtle = turtles.get(id)
    if (!turtle) continue
    if (kind === 'L' || kind === 'M') {
      const [x1, y1, x2, y2, color, width] = rest
      const x = now ? x1 + (x2 - x1) * part : x2
      const y = now ? y1 + (y2 - y1) * part : y2
      if (kind === 'L' && visible(id)) {
        ctx.strokeStyle = color
        ctx.lineWidth = Math.max(1, width * scale)
        ctx.beginPath()
        ctx.moveTo(X(x1), Y(y1))
        ctx.lineTo(X(x), Y(y))
        ctx.stroke()
      }
      turtle.x = x
      turtle.y = y
    } else if (kind === 'R') turtle.h = now ? rest[0] + (rest[1] - rest[0]) * part : rest[1]
    else if (kind === 'P') [turtle.color] = rest
    else if (kind === 'V') turtle.seen = Boolean(rest[0])
    else if (kind === 'D' && visible(id)) {
      ctx.fillStyle = rest[3]
      ctx.beginPath()
      ctx.arc(X(rest[0]), Y(rest[1]), Math.max(1, (rest[2] / 2) * scale), 0, Math.PI * 2)
      ctx.fill()
    } else if (kind === 'T' && visible(id)) {
      ctx.fillStyle = rest[3]
      ctx.font = `700 ${Math.max(9, rest[4] * scale * 1.3)}px Andika, sans-serif`
      ctx.textAlign = rest[5]
      ctx.fillText(rest[2], X(rest[0]), Y(rest[1]))
    } else if (kind === 'S' && visible(id)) drawTurtle(ctx, X(rest[0]), Y(rest[1]), rest[2], rest[3], 0.9)
  }
  turtles.forEach((t) => { if (t.seen) drawTurtle(ctx, X(t.x), Y(t.y), t.h, t.color, 1.15) })
}

function drawTurtle(ctx, x, y, heading, color, size) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((-heading * Math.PI) / 180)
  ctx.scale(size, size)
  ctx.fillStyle = '#5aa845'
  for (const [cx, cy, r] of [[13, 0, 5.5], [7, -10, 4], [7, 10, 4], [-8, -10, 4], [-8, 10, 4]]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#17203a'
  for (const cy of [-2.2, 2.2]) {
    ctx.beginPath()
    ctx.arc(15.5, cy, 1.1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.ellipse(0, 0, 12, 10.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#2c7a3a'
  ctx.stroke()
  ctx.restore()
}

export default function Paper({ ops, steps, index, ms }) {
  const canvas = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const shown = useRef(0)

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }))
    watch.observe(canvas.current.parentElement)
    return () => watch.disconnect()
  }, [])

  // Zoom so the finished drawing fits, but never closer than a normal turtle window.
  const area = useMemo(() => {
    const box = { x1: -120, y1: -90, x2: 120, y2: 90 }
    const grow = (x, y, by = 18) => {
      box.x1 = Math.min(box.x1, x - by); box.x2 = Math.max(box.x2, x + by)
      box.y1 = Math.min(box.y1, y - by); box.y2 = Math.max(box.y2, y + by)
    }
    ops.forEach((op) => {
      if (op[0] === 'L' || op[0] === 'M') grow(op[4], op[5])
      if (op[0] === 'D') grow(op[2], op[3], op[4] / 2 + 10)
      if (op[0] === 'T') grow(op[2], op[3], 40)
    })
    return box
  }, [ops])

  const goal = steps ? steps[index].draw : 0
  useEffect(() => {
    if (!size.w) return undefined
    const ctx = canvas.current.getContext('2d')
    const from = shown.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (goal <= from || ms < 120 || calm || goal - from > 800) {
      shown.current = goal
      paint(ctx, size, area, ops, goal)
      return undefined
    }
    const start = performance.now()
    const time = Math.min(ms * 0.75, 1100)
    let frame
    const tick = (now) => {
      const t = Math.min(1, (now - start) / time)
      shown.current = from + (goal - from) * t
      paint(ctx, size, area, ops, shown.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); shown.current = goal }
  }, [goal, ops, size, area, ms])

  const ratio = window.devicePixelRatio || 1
  return (
    <div className="paper">
      {!steps && <p className="nothing">The turtle draws here.</p>}
      <canvas ref={canvas} width={size.w * ratio} height={size.h * ratio} style={{ width: size.w, height: size.h }} role="img" aria-label="The turtle's drawing" />
    </div>
  )
}
