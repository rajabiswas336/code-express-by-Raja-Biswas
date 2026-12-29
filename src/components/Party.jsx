import { useEffect, useRef } from 'react'

const COLOURS = ['#e2412c', '#ffc72c', '#2f8fdd', '#34b35f', '#ffffff', '#ff8fb1']
const ROCKETS = [0, 260, 620, 1000, 1350, 1800, 2200]

// Fireworks and paper confetti for a finished mission.
export default function Party() {
  const canvas = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.current.width = w * ratio
    canvas.current.height = h * ratio
    const ctx = canvas.current.getContext('2d')
    ctx.scale(ratio, ratio)
    const pick = (list) => list[Math.floor(Math.random() * list.length)]
    const waiting = ROCKETS.map((at, i) => ({ at, x: w * (0.4 + 0.52 * ((i * 0.37) % 1)), top: h * (0.16 + 0.24 * ((i * 0.61) % 1)) }))
    const rockets = []
    const bits = []
    for (let i = 0; i < 130; i += 1) { // two confetti cannons, one in each bottom corner
      const left = i % 2 === 0
      const speed = 520 + Math.random() * 720
      const angle = (left ? -1.15 : -1.99) + (Math.random() - 0.5) * 0.75
      bits.push({ x: left ? 0 : w, y: h, vx: Math.cos(angle) * speed * (w / 1200), vy: Math.sin(angle) * speed, drag: 1.1, fall: 620, life: 4, age: 0, color: pick(COLOURS), size: 7 + Math.random() * 6, spin: Math.random() * 6, paper: true })
    }
    const burst = (x, y) => {
      const color = pick(COLOURS)
      for (let i = 0; i < 64; i += 1) {
        const angle = (i / 64) * Math.PI * 2
        const speed = (i % 2 ? 330 : 190) * (0.85 + Math.random() * 0.3)
        bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, drag: 2.2, fall: 120, life: 1.2 + Math.random() * 0.5, age: 0, color: i % 4 ? color : '#fff', size: 3.4 })
      }
    }
    const start = performance.now()
    let before = start
    let frame
    const tick = (now) => {
      const dt = Math.min(0.04, (now - before) / 1000)
      before = now
      while (waiting.length && now - start > waiting[0].at) { const next = waiting.shift(); rockets.push({ ...next, y: h, color: pick(COLOURS) }) }
      ctx.clearRect(0, 0, w, h)
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i]
        r.y -= (r.y - r.top + 90) * 3.6 * dt
        ctx.strokeStyle = r.color
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + 26); ctx.stroke()
        if (r.y <= r.top) { burst(r.x, r.y); rockets.splice(i, 1) }
      }
      for (let i = bits.length - 1; i >= 0; i -= 1) {
        const b = bits[i]
        b.age += dt
        if (b.age > b.life || b.y > h + 30) { bits.splice(i, 1); continue }
        const slow = Math.exp(-b.drag * dt)
        b.vx *= slow
        b.vy = b.vy * slow + b.fall * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        ctx.globalAlpha = Math.min(1, (b.life - b.age) * 2)
        ctx.fillStyle = b.color
        if (b.paper) {
          ctx.save()
          ctx.translate(b.x, b.y)
          ctx.rotate(b.spin + b.age * 5)
          ctx.scale(1, Math.cos(b.spin + b.age * 9))
          ctx.fillRect(-b.size / 2, -b.size * 0.7, b.size, b.size * 1.4)
          ctx.restore()
        } else { ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, 7); ctx.fill() }
      }
      ctx.globalAlpha = 1
      if (bits.length || rockets.length || waiting.length) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={canvas} className="party" aria-hidden="true" />
}
