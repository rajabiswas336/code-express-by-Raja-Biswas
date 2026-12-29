import { useEffect, useRef } from 'react'

const middle = (el) => {
  if (!el) return null
  const { left, top, width, height } = el.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

function trainSpot() {
  const spot = middle(document.querySelector('.engine-body'))
  const map = document.querySelector('.map')?.getBoundingClientRect()
  if (!spot || !map) return null
  return { x: Math.min(map.right - 20, Math.max(map.left + 20, spot.x)), y: Math.min(map.bottom - 20, Math.max(map.top + 20, spot.y)) }
}

const boxSpot = ({ name, depth }) => {
  const box = [...document.querySelectorAll(`.box[data-depth="${depth}"]`)].find((el) => el.dataset.box === name)
  const panel = document.querySelector('.boxes .panel-body')?.getBoundingClientRect()
  const spot = middle(box?.querySelector('.box-body'))
  return spot && panel && { x: spot.x, y: Math.min(panel.bottom - 8, Math.max(panel.top + 8, spot.y)) }
}

function boardSpot() {
  const face = document.querySelector('.board-face')?.getBoundingClientRect()
  const line = document.querySelector('.board-face li:last-child')?.getBoundingClientRect()
  return face && { x: face.left + 70, y: Math.min(face.bottom - 18, (line?.bottom ?? face.top) + 18) }
}

// A little ring of sparks where something landed.
function burst(layer, { x, y }, kind) {
  for (let i = 0; i < 9; i += 1) {
    const spark = document.createElement('i')
    spark.className = `spark is-${kind}`
    layer.append(spark)
    const angle = (i / 9) * Math.PI * 2
    const far = 34 + (i % 3) * 12
    spark.animate([
      { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
      { transform: `translate(${x + Math.cos(angle) * far}px, ${y + Math.sin(angle) * far * 0.8}px) scale(.2)`, opacity: 0 },
    ], { duration: 520, easing: 'cubic-bezier(.1, .7, .4, 1)' }).onfinish = () => spark.remove()
  }
}

// Carries values through the air, so you can see the train collect them and deliver them.
// `leave` is when deliveries set off and `time` is how long they fly, both in milliseconds.
export default function Flights({ parcels, leave, time }) {
  const sky = useRef(null)
  useEffect(() => {
    if (!parcels) return undefined
    const layer = sky.current
    const flights = []
    const launch = ({ text, kind }, from, to, begin, length, lands) => {
      const el = document.createElement('span')
      el.className = `parcel is-${kind}`
      el.textContent = text
      el.style.opacity = 0
      layer.append(el)
      flights.push({ el, from, to, begin, length, lands, kind })
    }
    parcels.fetch.forEach((p, i) => launch(p, () => boxSpot(p), trainSpot, i * 50, leave * 0.85))
    parcels.put.forEach((p) => launch(p, trainSpot, () => boxSpot(p), leave, time - 40, true))
    if (parcels.print) launch({ text: parcels.print, kind: 'print' }, trainSpot, boardSpot, leave, time - 40, true)

    const start = performance.now()
    let frame
    const tick = (now) => {
      let left = 0
      for (const flight of flights) {
        const t = (now - start - flight.begin) / flight.length
        if (flight.done) continue
        left += 1
        if (t < 0) continue
        // Hold on to where it set off from, but keep following the place it is going to.
        flight.a ||= flight.from()
        const b = flight.to()
        if (!flight.a || !b) { flight.done = true; flight.el.style.opacity = 0; continue }
        if (t >= 1) {
          flight.done = true
          flight.el.remove()
          if (flight.lands) burst(layer, b, flight.kind)
          continue
        }
        const { a } = flight
        const ease = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2
        const lift = 40 + Math.hypot(b.x - a.x, b.y - a.y) * 0.16
        const x = a.x + (b.x - a.x) * ease
        const y = a.y + (b.y - a.y) * ease - Math.sin(ease * Math.PI) * lift
        const size = Math.min(1, 0.45 + t * 3) * (flight.lands ? 1 : 1 - Math.max(0, t - 0.75) * 2)
        flight.el.style.opacity = 1
        flight.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${Math.sin(t * Math.PI * 2) * 7}deg) scale(${size})`
      }
      if (left) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); flights.forEach(({ el }) => el.remove()) }
  }, [parcels, leave, time])
  return <div className="flights" ref={sky} aria-hidden="true" />
}
