// Everything behind and around the racers. All of it is drawn in code.

import type { Surface } from './sprites'
import { THEMES, type Theme } from './themes'

export const HORIZON = 0.27
export const WATER = 0.35

export interface View {
  width: number
  height: number
  theme: Theme
  clock: number
  camera: number
}

export const wrap = (v: number, size: number) => ((v % size) + size) % size

/** Repeatable pseudo-random number in [0, 1) for scenery placement. */
export const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const FLAGS = ['#ff5964', '#ffd93b', '#5cc8ff', '#7ed957', '#c58bff']

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

export function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const fill = g.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, `rgba(${rgb},${alpha})`)
  fill.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = fill
  g.fillRect(x - r, y - r, r * 2, r * 2)
}

const clouds = new Map<Theme, HTMLCanvasElement>()

function cloudSprite(theme: Theme) {
  let c = clouds.get(theme)
  if (!c) {
    c = document.createElement('canvas')
    c.width = 260
    c.height = 140
    const g = c.getContext('2d')!
    for (const [x, y, r] of [[60, 85, 38], [100, 62, 48], [150, 70, 44], [195, 88, 34], [128, 92, 42], [85, 94, 34]])
      glow(g, x, y, r * 1.15, THEMES[theme].cloud, 0.85)
    clouds.set(theme, c)
  }
  return c
}

function sky(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera, theme } = v
  const t = THEMES[theme]
  const fill = g.createLinearGradient(0, 0, 0, h * WATER)
  t.sky.forEach((color, i) => fill.addColorStop(i / 2, color))
  g.fillStyle = fill
  g.fillRect(0, 0, w, h * WATER)

  const sx = w * 0.8
  const sy = theme === 'sunset' ? h * 0.17 : h * 0.1
  const r = h * 0.045

  if (theme === 'night') {
    for (let i = 0; i < 120; i++)
      dot(g, noise(i) * w, noise(i + 500) * h * HORIZON, 0.6 + noise(i + 900) * 1.3, `rgba(255,255,255,${0.45 + 0.4 * Math.sin(clock * 2 + i)})`)
    const s = (clock % 7) / 0.9 // shooting star
    if (s < 1) {
      const x = w * (0.15 + 0.3 * s)
      const y = h * (0.03 + 0.1 * s)
      const trail = g.createLinearGradient(x - 90, y - 30, x, y)
      trail.addColorStop(0, 'rgba(255,255,255,0)')
      trail.addColorStop(1, `rgba(255,255,255,${1 - s})`)
      g.strokeStyle = trail
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x - 90, y - 30)
      g.lineTo(x, y)
      g.stroke()
    }
  } else {
    // slowly turning sun rays
    g.save()
    g.translate(sx, sy)
    g.rotate(clock * 0.04)
    g.fillStyle = 'rgba(255,250,200,.09)'
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6)
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(h * 0.45, -h * 0.028)
      g.lineTo(h * 0.45, h * 0.028)
      g.fill()
    }
    g.restore()
  }

  glow(g, sx, sy, r * 3.5, theme === 'night' ? '200,215,255' : '255,236,150', 0.75)
  dot(g, sx, sy, r, t.sun)
  if (theme === 'night') {
    dot(g, sx - r * 0.35, sy - r * 0.2, r * 0.22, 'rgba(160,165,190,.45)')
    dot(g, sx + r * 0.3, sy + r * 0.3, r * 0.3, 'rgba(160,165,190,.35)')
  }

  const image = cloudSprite(theme)
  for (let i = 0; i < 6; i++) {
    const scale = 0.55 + noise(i + 7) * 0.8
    const x = wrap(i * w * 0.23 + clock * (5 + scale * 6) - camera * 0.04, w + 320) - 260
    g.globalAlpha = theme === 'night' ? 0.35 : 0.9
    g.drawImage(image, x, h * (0.005 + noise(i + 3) * 0.11), 260 * scale, 140 * scale)
  }
  g.globalAlpha = 1
}

/** A hot-air balloon by day, plus a small flock of birds. */
function skyLife(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera, theme } = v
  if (theme === 'night') return
  const x = wrap(w * 0.55 - clock * 6 - camera * 0.05, w + 200) - 100
  const y = h * 0.11 + Math.sin(clock * 0.6) * 8
  const r = h * 0.038
  g.strokeStyle = 'rgba(60,40,30,.6)'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(x - r * 0.6, y + r * 0.8)
  g.lineTo(x - r * 0.2, y + r * 1.7)
  g.moveTo(x + r * 0.6, y + r * 0.8)
  g.lineTo(x + r * 0.2, y + r * 1.7)
  g.stroke()
  const balloon: [number, string][] = [[1, '#ff5964'], [0.66, '#ffd93b'], [0.3, '#ff5964']]
  for (const [k, color] of balloon) {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, r * k, r * 1.15, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = '#7a4b2a'
  g.fillRect(x - r * 0.25, y + r * 1.65, r * 0.5, r * 0.4)

  g.strokeStyle = 'rgba(30,40,70,.6)'
  g.lineWidth = 2
  for (let i = 0; i < 4; i++) {
    const bx = wrap(clock * 30 + i * 34 - camera * 0.06, w + 300) - 100
    const by = h * 0.08 + noise(i) * h * 0.05
    const flap = Math.sin(clock * 9 + i) * 4
    g.beginPath()
    g.moveTo(bx - 7, by - flap)
    g.quadraticCurveTo(bx - 3, by - 3, bx, by)
    g.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - flap)
    g.stroke()
  }
}

function mountains(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, camera, theme } = v
  const [far, haze] = THEMES[theme].mountain
  const base = h * WATER
  const fill = g.createLinearGradient(0, h * 0.13, 0, base)
  fill.addColorStop(0, far)
  fill.addColorStop(1, haze)
  g.fillStyle = fill
  const step = 190
  const offset = camera * 0.08
  g.beginPath()
  g.moveTo(-step, base)
  for (let i = Math.floor(offset / step) - 1; i * step - offset < w + step * 2; i++) {
    const x = i * step - offset
    g.lineTo(x, h * (0.215 + noise(i) * 0.04))
    g.lineTo(x + step * 0.5, h * (0.13 + noise(i + 40) * 0.06))
  }
  g.lineTo(w + step * 2, base)
  g.fill()
}

const ridge = (x: number, base: number, amp: number) =>
  base - amp * (0.55 + 0.3 * Math.sin(x / 140) + 0.15 * Math.sin((x / 140) * 2.7))

function hillLayer(g: CanvasRenderingContext2D, v: View, base: number, amp: number, speed: number, color: string) {
  const offset = v.camera * speed + base
  g.fillStyle = color
  g.beginPath()
  g.moveTo(0, v.height * WATER)
  for (let x = 0; x <= v.width + 16; x += 16) g.lineTo(x, ridge(x + offset, base, amp))
  g.lineTo(v.width, v.height * WATER)
  g.fill()
  return offset
}

/** Trees and a few houses standing on a ridge. */
function village(g: CanvasRenderingContext2D, v: View, offset: number, base: number, amp: number, gap: number) {
  const { width: w, height: h, theme } = v
  const t = THEMES[theme]
  for (let i = Math.floor(offset / gap) - 1; i * gap - offset < w + gap; i++) {
    const x = i * gap - offset + noise(i) * gap * 0.6
    const y = ridge(x + offset, base, amp) + 4
    const s = h * (0.018 + noise(i + 11) * 0.02)
    const pick = noise(i + 23)
    if (pick < 0.12) {
      g.fillStyle = theme === 'night' ? '#20304a' : '#f7ead2'
      g.fillRect(x - s, y - s * 1.3, s * 2, s * 1.3)
      g.fillStyle = theme === 'night' ? '#3a2040' : '#d95448'
      g.beginPath()
      g.moveTo(x - s * 1.25, y - s * 1.3)
      g.lineTo(x, y - s * 2.3)
      g.lineTo(x + s * 1.25, y - s * 1.3)
      g.fill()
      g.fillStyle = theme === 'day' ? '#4d7fa8' : '#ffd66b'
      g.fillRect(x - s * 0.6, y - s, s * 0.45, s * 0.5)
      g.fillRect(x + s * 0.2, y - s, s * 0.45, s * 0.5)
    } else if (pick < 0.56) {
      g.fillStyle = t.tree
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        g.moveTo(x - s * (0.9 - k * 0.18), y - s * k * 0.55)
        g.lineTo(x, y - s * (1.2 + k * 0.6))
        g.lineTo(x + s * (0.9 - k * 0.18), y - s * k * 0.55)
        g.fill()
      }
    } else {
      g.fillStyle = t.tree
      g.fillRect(x - 1.5, y - s, 3, s)
      dot(g, x, y - s * 1.3, s * 0.75, t.tree)
      dot(g, x - s * 0.25, y - s * 1.55, s * 0.35, 'rgba(255,255,255,.12)')
    }
  }
}

function bunting(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera } = v
  const span = 260
  const top = h * (WATER - 0.085)
  for (let i = Math.floor(camera / span) - 1; i * span - camera < w + span; i++) {
    const x = i * span - camera
    g.fillStyle = '#f4f1e6'
    g.fillRect(x - 2, top, 4, h * WATER - top)
    dot(g, x, top, 4, '#ffd93b')
    g.strokeStyle = 'rgba(255,255,255,.7)'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(x, top + 3)
    g.quadraticCurveTo(x + span / 2, top + 30, x + span, top + 3)
    g.stroke()
    for (let k = 1; k < 9; k++) {
      const u = k / 9
      const fx = x + span * u
      const fy = top + 3 + 54 * u * (1 - u)
      const sway = Math.sin(clock * 4 + k + i) * 3
      g.fillStyle = FLAGS[wrap(k + i, FLAGS.length)]
      g.beginPath()
      g.moveTo(fx - 8, fy)
      g.lineTo(fx + 8, fy)
      g.lineTo(fx + sway, fy + 17)
      g.fill()
    }
  }
}

/** Spectators along the far side of the track. */
function crowd(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera, theme } = v
  const base = h * WATER - 6
  g.fillStyle = theme === 'night' ? '#161c38' : '#59607a'
  g.fillRect(0, base - 22, w, 24)
  const gap = 17
  for (let row = 1; row >= 0; row--)
    for (let i = Math.floor(camera / gap) - 1; i * gap - camera < w + gap; i++) {
      const x = i * gap - camera + row * 8
      const hop = Math.max(0, Math.sin(clock * (3 + noise(i + row) * 4) + i)) * 4
      const y = base - 6 - row * 12 - hop
      dot(g, x, y + 8, 7, FLAGS[wrap(i * 3 + row, FLAGS.length)])
      dot(g, x, y - 1, 4.5, ['#f1c9a5', '#c68a62', '#8d5a3b', '#e8b48a'][wrap(i * 7 + row, 4)])
    }
}

export function drawBackdrop(g: CanvasRenderingContext2D, v: View, surface: Surface) {
  const { height: h, theme } = v
  const t = THEMES[theme]
  sky(g, v)
  skyLife(g, v)
  mountains(g, v)
  const farBase = h * (HORIZON + 0.015)
  village(g, v, hillLayer(g, v, farBase, h * 0.08, 0.16, t.hill[0]), farBase, h * 0.08, 62)
  const nearBase = h * (HORIZON + 0.07)
  village(g, v, hillLayer(g, v, nearBase, h * 0.055, 0.38, t.hill[1]), nearBase, h * 0.055, 150)
  if (surface !== 'water') crowd(g, v)
  bunting(g, v)
}

function water(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera, theme } = v
  const t = THEMES[theme]
  const top = h * WATER
  const fill = g.createLinearGradient(0, top, 0, h)
  t.water.forEach((color, i) => fill.addColorStop(i / 2, color))
  g.fillStyle = fill
  g.fillRect(0, top, w, h - top)

  // wobbling reflection of the near hills
  g.fillStyle = t.hill[1]
  g.globalAlpha = 0.28
  const offset = camera * 0.38 + h * (HORIZON + 0.07)
  for (let k = 0; k < 16; k++) {
    const depth = k * 5
    for (let x = 0; x <= w; x += 32) {
      const height = (h * WATER - ridge(x + offset, h * (HORIZON + 0.07), h * 0.055)) * 1.5
      if (height > depth) g.fillRect(x + Math.sin(clock * 2 + k * 0.7) * (2 + k * 0.5), top + depth, 33, 3)
    }
  }
  g.globalAlpha = 1

  // glittering path under the sun or moon
  for (let i = 0; i < 90; i++) {
    const depth = noise(i)
    const y = top + depth * (h - top)
    const x = w * 0.8 + (noise(i + 200) - 0.5) * (60 + depth * 260)
    const alpha = Math.max(0, Math.sin(clock * 3 + i * 2.3))
    g.fillStyle = `rgba(${t.glint},${alpha * 0.55})`
    g.fillRect(x, y, 6 + depth * 26, 1.5 + depth * 2)
  }

  // ripples, closer ones are longer and move faster
  g.lineCap = 'round'
  for (let row = 0; row < 16; row++) {
    const depth = row / 16
    const y = top + (0.02 + depth) * (h - top)
    g.strokeStyle = `rgba(${t.glint},${0.1 + 0.15 * depth})`
    g.lineWidth = 1 + depth * 2.5
    const gap = 120 + depth * 170
    for (let i = -1; i * gap < w + gap; i++) {
      const x = i * gap + wrap(row * 71 - camera * (0.5 + depth * 0.5) + clock * (10 + row), gap)
      const len = 24 + depth * 70
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + len / 2, y + 5 * Math.sin(clock * 2 + row + i), x + len, y)
      g.stroke()
    }
  }

  // lily pads
  const gap = 430
  for (let i = Math.floor(camera / gap) - 1; i * gap - camera < w + gap; i++) {
    const x = i * gap - camera + noise(i) * 200
    const depth = 0.1 + noise(i + 5) * 0.85
    const y = top + depth * (h - top)
    const r = 12 + depth * 22
    g.fillStyle = theme === 'night' ? '#14503f' : '#3fae5a'
    g.beginPath()
    g.ellipse(x, y, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.1)
    g.lineTo(x, y)
    g.fill()
    if (noise(i + 9) > 0.55) {
      dot(g, x - r * 0.3, y - 4, r * 0.2, '#ff8fc7')
      dot(g, x - r * 0.3, y - 6, r * 0.09, '#fff3a3')
    }
  }

  // bank with reeds
  g.fillStyle = theme === 'night' ? '#3a3d4a' : '#e8d49a'
  g.fillRect(0, top - 3, w, 7)
  g.lineWidth = 2
  for (let i = Math.floor(camera / 90) - 1; i * 90 - camera < w + 90; i++) {
    const x = i * 90 - camera + noise(i) * 50
    for (let k = 0; k < 4; k++) {
      const tip = x + (k - 1.5) * 6 + Math.sin(clock * 1.5 + i + k) * 3
      const len = 14 + noise(i * 4 + k) * 18
      g.strokeStyle = t.tree
      g.beginPath()
      g.moveTo(x + k * 3, top + 5)
      g.quadraticCurveTo(x + k * 3, top - len * 0.6, tip, top - len)
      g.stroke()
      if (k === 1) {
        g.fillStyle = '#7a4a28'
        g.fillRect(tip - 2, top - len - 2, 4, 9)
      }
    }
  }
}

function ground(g: CanvasRenderingContext2D, v: View, surface: 'grass' | 'road') {
  const { width: w, height: h, camera, theme } = v
  const top = h * WATER
  const colors = THEMES[theme][surface]
  const fill = g.createLinearGradient(0, top, 0, h)
  fill.addColorStop(0, colors[0])
  fill.addColorStop(1, colors[1])
  g.fillStyle = fill
  g.fillRect(0, top, w, h - top)

  if (surface === 'grass') {
    // mowing stripes, slanted for depth
    const band = 150
    g.fillStyle = 'rgba(255,255,255,.07)'
    for (let x = wrap(-camera, band * 2) - band * 2; x < w + band * 4; x += band * 2) {
      g.beginPath()
      g.moveTo(x, top)
      g.lineTo(x + band, top)
      g.lineTo(x + band - 120, h)
      g.lineTo(x - 120, h)
      g.fill()
    }
    for (let i = 0; i < 110; i++) {
      const depth = noise(i + 60)
      const x = wrap(noise(i) * (w + 100) - camera, w + 100) - 50
      const y = top + 12 + depth * (h - top - 12)
      const s = 3 + depth * 7
      g.strokeStyle = 'rgba(20,70,20,.45)'
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(x - s * 0.6, y - s)
      g.lineTo(x, y)
      g.lineTo(x, y - s * 1.3)
      g.moveTo(x, y)
      g.lineTo(x + s * 0.6, y - s)
      g.stroke()
      if (i % 6 === 0) {
        dot(g, x + s, y - s, s * 0.35, FLAGS[i % FLAGS.length])
        dot(g, x + s, y - s, s * 0.13, '#fff')
      }
    }
  } else {
    for (let i = 0; i < 260; i++) {
      const x = wrap(noise(i) * (w + 40) - camera, w + 40) - 20
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.14)'
      g.fillRect(x, top + noise(i + 80) * (h - top), 3, 2)
    }
    g.fillStyle = 'rgba(255,255,255,.6)'
    for (let row = 1; row < 5; row++) {
      const y = top + (row / 5) * (h - top)
      for (let x = wrap(-camera, 140) - 140; x < w; x += 140) g.fillRect(x, y, 64, 3)
    }
    for (const [y, size] of [[top, 9], [h - 14, 14]]) {
      for (let x = wrap(-camera, 80) - 80, i = 0; x < w; x += 40, i++) {
        g.fillStyle = i % 2 ? '#f4f4f4' : '#e63946'
        g.fillRect(x, y, 41, size)
      }
    }
  }
}

export function drawSurface(g: CanvasRenderingContext2D, v: View, surface: Surface) {
  if (surface === 'water') water(g, v)
  else ground(g, v, surface)
}

/** Painted line across the track with an arch and banner above it. */
export function gate(g: CanvasRenderingContext2D, v: View, x: number, label: string, checkered: boolean) {
  const { width: w, height: h, clock } = v
  if (x < -200 || x > w + 200) return
  const top = h * WATER
  const height = h - top

  if (checkered) {
    const s = 18
    for (let row = 0; row * s < height; row++)
      for (let col = 0; col < 2; col++) {
        g.fillStyle = (row + col) % 2 ? 'rgba(20,20,30,.8)' : 'rgba(255,255,255,.9)'
        g.fillRect(x + col * s - (row * s) / 12, top + row * s, s, Math.min(s, height - row * s))
      }
  } else {
    g.strokeStyle = 'rgba(255,255,255,.55)'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(x + 18, top)
    g.lineTo(x + 18 - height / 12, h)
    g.stroke()
  }

  const bannerTop = h * (WATER - 0.175)
  for (const px of [x - 70, x + 100]) {
    const pole = g.createLinearGradient(px, 0, px + 12, 0)
    pole.addColorStop(0, '#fff')
    pole.addColorStop(1, '#9aa3b8')
    g.fillStyle = pole
    g.fillRect(px, bannerTop, 12, top - bannerTop + 8)
    dot(g, px + 6, bannerTop - 4, 8, '#ffd93b')
    g.fillStyle = checkered ? '#ff5964' : '#5cc8ff'
    g.beginPath()
    g.moveTo(px + 6, bannerTop - 32)
    g.quadraticCurveTo(px + 24, bannerTop - 30 + Math.sin(clock * 6) * 5, px + 40, bannerTop - 24 + Math.sin(clock * 6 + 1) * 6)
    g.lineTo(px + 6, bannerTop - 14)
    g.fill()
    g.fillStyle = '#fff'
    g.fillRect(px + 5, bannerTop - 32, 2, 30)
  }
  const bh = h * 0.055
  g.fillStyle = checkered ? '#e63946' : '#1565c0'
  g.beginPath()
  g.roundRect(x - 72, bannerTop + 4, 186, bh, 8)
  g.fill()
  g.strokeStyle = '#ffd93b'
  g.lineWidth = 3
  g.stroke()
  g.fillStyle = '#fff'
  g.font = `900 ${bh * 0.65}px system-ui, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(label, x + 21, bannerTop + 5 + bh / 2)
}

/** Night fireflies and a soft vignette over the whole picture. */
export function drawForeground(g: CanvasRenderingContext2D, v: View) {
  const { width: w, height: h, clock, camera, theme } = v
  if (theme === 'night')
    for (let i = 0; i < 24; i++) {
      const x = wrap(noise(i) * w + Math.sin(clock + i) * 30 - camera * 0.7, w)
      const y = h * (0.28 + noise(i + 50) * 0.6) + Math.sin(clock * 1.4 + i) * 14
      glow(g, x, y, 9, '220,255,140', 0.35 + 0.35 * Math.sin(clock * 3 + i))
    }
  const r = Math.hypot(w, h) / 2
  const shade = g.createRadialGradient(w / 2, h / 2, r * 0.55, w / 2, h / 2, r)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,10,40,.4)')
  g.fillStyle = shade
  g.fillRect(0, 0, w, h)
}
