import { progress, type Racer } from './race'
import { drawBackdrop, drawForeground, drawSurface, gate, glow, noise, WATER, type View } from './scenery'
import { KINDS, racerColor, sprite, type Kind } from './sprites'
import type { Theme } from './themes'

export { THEMES, type Theme } from './themes'

export interface Frame extends View {
  theme: Theme
  kind: Kind
  racers: Racer[]
  raceTime: number // seconds since the start
  labels: Map<number, string> // racer id -> label
  confetti: Confetti[]
}

export interface Confetti {
  x: number
  y: number
  vx: number
  vy: number
  spin: number
  color: string
}

export const trackStart = (width: number) => width * 0.2
export const trackLength = (width: number) => width * 2.6

export function cameraTarget(width: number, leader: number): number {
  const x = trackStart(width) + leader * trackLength(width)
  const max = trackStart(width) + trackLength(width) - width * 0.74
  return Math.min(Math.max(0, x - width * 0.74), max)
}

export function drawScene(g: CanvasRenderingContext2D, f: Frame) {
  const { width: w } = f
  const surface = KINDS[f.kind].surface
  drawBackdrop(g, f, surface)
  drawSurface(g, f, surface)

  const start = trackStart(w) - f.camera
  gate(g, f, start, 'START', false)
  gate(g, f, start + trackLength(w), 'FINISH', true)

  drawRacers(g, f)
  drawFireworks(g, f)
  drawForeground(g, f)
  drawConfetti(g, f.confetti)
}

function drawRacers(g: CanvasRenderingContext2D, f: Frame) {
  const { width: w, height: h, racers, clock, raceTime, kind } = f
  const n = racers.length
  const base = Math.max(46, Math.min(h * 0.19, (h * 1.45) / Math.sqrt(n + 6), w * 0.2))
  const top = h * WATER + base * 0.3
  const bottom = h - Math.max(base * 0.35, 84) // keep clear of the progress bar and commentary
  const moving = raceTime > 0
  const water = KINDS[kind].surface === 'water'

  let leader: Racer | undefined
  let winner: Racer | undefined
  for (const r of racers) {
    if (moving && (!leader || progress(r, raceTime) > progress(leader, raceTime))) leader = r
    if (moving && r.place === 1 && raceTime >= r.finish) winner = r
  }
  const star = winner ?? leader

  // racers are sorted by id, so index order is also back to front
  racers.forEach((r, i) => {
    const depth = n === 1 ? 1 : i / (n - 1)
    const size = base * (0.84 + 0.3 * depth) // nearer lanes look bigger
    const y = top + (bottom - top) * depth
    const x = trackStart(w) - f.camera + progress(r, raceTime) * trackLength(w) - size * 0.5
    const label = f.labels.get(r.id)
    if (x < -size || x > w + size) return

    const running = moving && raceTime < r.finish
    const frame = running ? Math.floor(clock * 9 + r.phase) % 2 : 0
    const hop = kind === 'rabbit' || kind === 'horse'
    let bob = Math.sin(clock * (moving ? 7 : 2.5) + r.phase) * size * 0.03
    if (hop) bob = running ? -Math.abs(Math.sin(clock * 9 + r.phase)) * size * 0.13 : 0
    if (kind === 'car') bob = running ? Math.sin(clock * 40 + r.phase) * size * 0.008 : 0
    const tilt = kind === 'car' ? 0 : Math.sin(clock * 5 + r.phase) * (moving ? 0.07 : 0.025)
    const image = sprite(kind, r.id, frame)
    const crowded = n > 150 // skip the extras so big races stay smooth

    if (r === winner) {
      g.save()
      g.translate(x, y - size * 0.35)
      g.rotate(clock * 0.6)
      g.fillStyle = 'rgba(255,224,90,.35)'
      for (let k = 0; k < 14; k++) {
        g.rotate((Math.PI * 2) / 14)
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(size * 1.3, -size * 0.11)
        g.lineTo(size * 1.3, size * 0.11)
        g.fill()
      }
      g.restore()
    }
    if (r === star) glow(g, x, y - size * 0.25, size * 0.85, '255,236,120', 0.55)
    if (f.theme === 'night' && !crowded) {
      if (kind === 'car') glow(g, x + size * 0.56, y - size * 0.1, size * 0.28, '255,244,180', 0.5)
      else glow(g, x, y - size * 0.25, size * 0.6, racerGlow(r.id), 0.28)
    }

    if (running && n <= 40) trail(g, f, r, x, y, size, water)

    if (water && !crowded) {
      g.save()
      g.globalAlpha = 0.22
      g.translate(x, y - bob * 0.5)
      g.scale(1, -0.55)
      g.drawImage(image, -size / 2, -size * 0.8, size, size)
      g.restore()
    } else if (!water) {
      g.fillStyle = 'rgba(0,0,0,.28)'
      g.beginPath()
      g.ellipse(x, y, size * (0.36 + bob / size), size * 0.055, 0, 0, Math.PI * 2)
      g.fill()
    }

    g.save()
    g.translate(x, y + bob)
    g.rotate(tilt)
    g.drawImage(image, -size / 2, -size * 0.8, size, size)
    g.restore()

    if (water && !crowded) {
      // foam and bow wave
      g.fillStyle = 'rgba(255,255,255,.5)'
      g.beginPath()
      g.ellipse(x - size * 0.02, y + size * 0.012, size * 0.38, size * 0.04, 0, 0, Math.PI * 2)
      g.fill()
      if (running) {
        g.strokeStyle = 'rgba(255,255,255,.85)'
        g.lineWidth = 2.5
        g.beginPath()
        g.ellipse(x + size * 0.28, y, size * 0.16, size * 0.07, 0, -0.5, 1.6)
        g.stroke()
      }
    }

    if (r === star && !winner) marker(g, x, y - size * (hop ? 1.02 : 0.86) + Math.sin(clock * 6) * 4, size * 0.09)

    // the name trails behind, so it never hides the artwork
    if (label) tag(g, label, x - size * 0.36, y - size * KINDS[kind].labelY, Math.max(11, base * 0.12), racerColor(r.id), r === star)
  })
}

const racerGlow = (id: number) => {
  const n = parseInt(racerColor(id).slice(1), 16)
  return `${n >> 16},${(n >> 8) & 255},${n & 255}`
}

/** Water spray behind swimmers, dust and speed lines behind everything else. */
function trail(g: CanvasRenderingContext2D, f: Frame, r: Racer, x: number, y: number, size: number, water: boolean) {
  const { clock } = f
  for (let k = 0; k < 4; k++) {
    const s = (clock * 2 + k / 4 + r.phase) % 1
    if (water) {
      g.strokeStyle = `rgba(255,255,255,${0.55 * (1 - s)})`
      g.lineWidth = 2
      g.beginPath()
      g.ellipse(x - size * (0.3 + s * 0.7), y, size * (0.07 + s * 0.2), size * (0.025 + s * 0.06), 0, Math.PI / 2, Math.PI * 1.5)
      g.stroke()
    } else {
      g.fillStyle = `rgba(235,222,200,${0.4 * (1 - s)})`
      g.beginPath()
      g.arc(x - size * (0.38 + s * 0.6), y - size * (0.03 + 0.08 * s), size * (0.035 + s * 0.09), 0, Math.PI * 2)
      g.fill()
    }
  }
  for (let k = 0; k < 6; k++) {
    const s = (clock * 2.6 + noise(r.id * 7 + k)) % 1
    const px = x - size * (0.3 + s * 0.55)
    if (water) {
      g.fillStyle = `rgba(230,250,255,${1 - s})`
      g.beginPath()
      g.arc(px, y - Math.sin(s * Math.PI) * size * (0.1 + noise(k + r.id) * 0.2), size * 0.018 * (1.4 - s), 0, Math.PI * 2)
      g.fill()
    } else if (k < 3) {
      g.fillStyle = `rgba(255,255,255,${0.45 * (1 - s)})`
      g.fillRect(px - size * 0.2, y - size * (0.2 + k * 0.14), size * 0.2, 2)
    }
  }
}

function marker(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.fillStyle = '#ffd21f'
  g.strokeStyle = '#8a5a00'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(x - s, y - s)
  g.lineTo(x + s, y - s)
  g.lineTo(x, y + s * 0.6)
  g.closePath()
  g.fill()
  g.stroke()
}

function tag(g: CanvasRenderingContext2D, text: string, x: number, y: number, font: number, color: string, star: boolean) {
  g.font = `700 ${font}px system-ui, sans-serif`
  const width = g.measureText(text).width + font * 1.1
  const left = Math.max(4, x - width)
  g.fillStyle = 'rgba(0,10,40,.25)'
  g.beginPath()
  g.roundRect(left + 1, y - font * 0.7 + 2, width, font * 1.45, font)
  g.fill()
  g.fillStyle = star ? '#ffe566' : 'rgba(255,255,255,.95)'
  g.strokeStyle = color
  g.lineWidth = 2.5
  g.beginPath()
  g.roundRect(left, y - font * 0.75, width, font * 1.45, font)
  g.fill()
  g.stroke()
  g.fillStyle = '#1b2440'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, left + width / 2, y)
}

/** Keeps going for as long as the winner is across the line. */
function drawFireworks(g: CanvasRenderingContext2D, f: Frame) {
  const winner = f.racers.find((r) => r.place === 1)
  if (!winner || f.raceTime <= 0 || f.raceTime < winner.finish) return
  const colors = ['#ff5964', '#ffd93b', '#5cc8ff', '#7ed957', '#ff9ff3']
  for (let i = 0; i < 4; i++) {
    const cycle = f.clock / 1.3 + i * 0.27
    const s = cycle % 1
    const seed = Math.floor(cycle) * 13 + i * 101
    const x = f.width * (0.1 + noise(seed) * 0.8)
    const y = f.height * (0.06 + noise(seed + 1) * 0.2)
    const radius = f.height * 0.13 * (1 - (1 - s) ** 3)
    g.globalAlpha = 1 - s
    g.fillStyle = colors[seed % colors.length]
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2
      const reach = radius * (k % 2 ? 1 : 0.65)
      g.beginPath()
      g.arc(x + Math.cos(a) * reach, y + Math.sin(a) * reach + s * s * 40, 3 * (1 - s) + 1, 0, Math.PI * 2)
      g.fill()
    }
  }
  g.globalAlpha = 1
}

export function burst(width: number, height: number): Confetti[] {
  const colors = ['#ff5964', '#ffd93b', '#5cc8ff', '#7ed957', '#c58bff', '#ffffff']
  return Array.from({ length: 260 }, (_, i) => ({
    x: width / 2 + (Math.random() - 0.5) * width * 0.3,
    y: height * 0.45,
    vx: (Math.random() - 0.5) * 800,
    vy: -200 - Math.random() * 650,
    spin: Math.random() * 6,
    color: colors[i % colors.length],
  }))
}

export function stepConfetti(c: Confetti[], dt: number) {
  for (const p of c) {
    p.vy = Math.min(p.vy + 600 * dt, 160)
    p.vx *= 1 - dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.spin += dt * 6
  }
}

function drawConfetti(g: CanvasRenderingContext2D, confetti: Confetti[]) {
  for (const p of confetti) {
    g.save()
    g.translate(p.x, p.y)
    g.rotate(p.spin)
    g.fillStyle = p.color
    g.fillRect(-5, -3, 10, 6 * Math.abs(Math.cos(p.spin * 0.7)) + 1)
    g.restore()
  }
}
