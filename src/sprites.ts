// Original racer art, drawn with canvas paths and cached as sprites.
// Every racer faces right and stands on a ground line at y = 0.8 * SPRITE.

const COLORS = ['#ffd93b', '#ff8a5c', '#7ed957', '#5cc8ff', '#c58bff', '#ff7eb6', '#f5f5f0', '#4fd6c2']
const HATS = ['none', 'cap', 'shades', 'party', 'bow', 'crown', 'flower'] as const
type Hat = (typeof HATS)[number]

export const SPRITE = 160

export type Surface = 'water' | 'grass' | 'road'

export const KINDS = {
  duck: { label: 'Duck', emoji: '🦆', surface: 'water', labelY: 0.14 },
  turtle: { label: 'Turtle', emoji: '🐢', surface: 'water', labelY: 0.2 },
  rabbit: { label: 'Rabbit', emoji: '🐇', surface: 'grass', labelY: 0.2 },
  horse: { label: 'Horse', emoji: '🐎', surface: 'grass', labelY: 0.3 },
  car: { label: 'Race car', emoji: '🏎️', surface: 'road', labelY: 0.2 },
} satisfies Record<string, { label: string; emoji: string; surface: Surface; labelY: number }>

export type Kind = keyof typeof KINDS

export const racerColor = (id: number) => COLORS[(id - 1) % COLORS.length]

const cache = new Map<string, HTMLCanvasElement>()

/** frame is 0 or 1, for legs and wheels in motion. */
export function sprite(kind: Kind, id: number, frame = 0): HTMLCanvasElement {
  const variant = (id - 1) % (COLORS.length * HATS.length)
  const key = `${kind}.${variant}.${frame}`
  let c = cache.get(key)
  if (!c) {
    c = finish(paint(kind, variant, frame))
    cache.set(key, c)
  }
  return c
}

const RES = 3 // pixels per logical unit, so racers stay sharp full screen

function canvas() {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE * RES
  return c
}

function paint(kind: Kind, variant: number, frame: number) {
  const c = canvas()
  const g = c.getContext('2d')!
  g.scale(RES, RES)
  g.lineWidth = 2
  g.lineJoin = g.lineCap = 'round'
  g.strokeStyle = 'rgba(70,35,10,.45)'

  const color = COLORS[variant % COLORS.length]
  const hat = HATS[variant % HATS.length]
  const shade = g.createLinearGradient(0, 40, 0, 132)
  shade.addColorStop(0, '#ffffff')
  shade.addColorStop(0.32, color)
  shade.addColorStop(1, color)

  if (kind === 'duck') {
    duck(g, color, shade)
    wear(g, hat, 108, 62, 29)
  } else if (kind === 'turtle') {
    turtle(g, color, shade, frame)
    wear(g, hat, 124, 84, 22)
  } else if (kind === 'rabbit') {
    rabbit(g, shade, frame)
    wear(g, hat, 110, 72, 26)
  } else if (kind === 'horse') {
    horse(g, color, shade, frame)
    wear(g, hat, 126, 48, 20)
  } else car(g, color, shade, frame)
  return c
}

function finish(art: HTMLCanvasElement) {
  // light from the upper left, shadow underneath, painted only on the racer
  const g = art.getContext('2d')!
  g.setTransform(RES, 0, 0, RES, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  const shadow = g.createLinearGradient(0, 70, 0, 134)
  shadow.addColorStop(0, 'rgba(60,20,90,0)')
  shadow.addColorStop(1, 'rgba(60,20,90,.38)')
  g.fillStyle = shadow
  g.fillRect(0, 0, SPRITE, SPRITE)
  const light = g.createRadialGradient(62, 40, 0, 62, 40, 100)
  light.addColorStop(0, 'rgba(255,255,255,.4)')
  light.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = light
  g.fillRect(0, 0, SPRITE, SPRITE)

  const silhouette = canvas()
  const s = silhouette.getContext('2d')!
  s.drawImage(art, 0, 0)
  s.globalCompositeOperation = 'source-in'
  s.fillStyle = '#26183a'
  s.fillRect(0, 0, silhouette.width, silhouette.height)

  const out = canvas()
  const o = out.getContext('2d')!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    o.drawImage(silhouette, Math.cos(a) * 2.2 * RES, Math.sin(a) * 2.2 * RES)
  }
  o.drawImage(art, 0, 0)
  return out
}

function ellipse(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
}

function shape(g: CanvasRenderingContext2D, path: string, fill: string | CanvasGradient, outline = true) {
  const p = new Path2D(path)
  g.fillStyle = fill
  g.fill(p)
  if (outline) g.stroke(p)
}

function duck(g: CanvasRenderingContext2D, color: string, shade: CanvasGradient) {
  // body with an upturned tail
  shape(g, 'M22 70 C34 84 50 82 66 80 C92 76 132 84 134 104 C136 124 108 130 76 130 C40 130 18 116 18 96 C18 86 18 78 22 70 Z', shade)
  // head
  g.beginPath()
  g.arc(108, 62, 29, 0, Math.PI * 2)
  g.fillStyle = shade
  g.fill()
  g.stroke()
  // wing
  shape(g, 'M42 96 C58 84 88 88 94 100 C84 118 56 118 42 96 Z', color)
  g.fillStyle = 'rgba(0,0,0,.08)'
  g.fill(new Path2D('M42 96 C58 108 82 108 94 100 C84 118 56 118 42 96 Z'))
  // tail feathers, wing tips and a tuft
  g.stroke(new Path2D('M28 86 C34 92 40 92 46 90 M56 102 C66 108 78 108 86 103 M62 110 C70 114 78 113 84 110'))
  shape(g, 'M102 34 C100 22 108 18 112 22 C108 24 108 29 111 34 Z', color)
  // beak
  shape(g, 'M131 60 C146 58 156 66 155 71 C150 74 140 73 132 72 Z', '#ff9f1c')
  shape(g, 'M132 73 C140 75 148 74 151 74 C148 82 138 83 130 77 Z', '#e8810c')
  // eye and cheek
  ellipse(g, 116, 55, 8, 9, '#fff')
  ellipse(g, 118, 56, 5, 6, '#22150a')
  ellipse(g, 120, 53, 2, 2, '#fff')
  ellipse(g, 108, 72, 7, 4, 'rgba(255,90,90,.35)')
}

// Hats are designed for a head at (108, 62) with radius 29, then moved to fit each animal.
function wear(g: CanvasRenderingContext2D, hat: Hat, x: number, y: number, r: number) {
  g.save()
  g.translate(x, y)
  g.scale(r / 29, r / 29)
  g.translate(-108, -62)
  if (hat === 'cap') {
    shape(g, 'M83 47 C84 26 118 22 130 40 C112 40 96 42 83 47 Z', '#e63946')
    shape(g, 'M126 38 C140 36 150 40 152 45 C142 45 132 43 126 42 Z', '#c1121f')
  } else if (hat === 'shades') {
    shape(g, 'M104 49 L130 49 C130 66 108 66 104 49 Z', '#161a2b')
    g.beginPath()
    g.moveTo(104, 50)
    g.lineTo(84, 54)
    g.stroke()
    ellipse(g, 112, 53, 5, 2, 'rgba(255,255,255,.6)', -0.4)
  } else if (hat === 'party') {
    shape(g, 'M90 40 L96 4 L120 36 Z', '#8338ec')
    ellipse(g, 96, 5, 6, 6, '#ffbe0b')
    ellipse(g, 99, 27, 3, 3, '#fff')
    ellipse(g, 109, 33, 3, 3, '#fff')
  } else if (hat === 'bow') {
    shape(g, 'M100 34 L80 22 L82 46 Z', '#ff006e')
    shape(g, 'M100 34 L120 22 L118 46 Z', '#ff006e')
    ellipse(g, 100, 34, 6, 6, '#c9004f')
  } else if (hat === 'crown') {
    shape(g, 'M88 39 L86 14 L98 27 L107 10 L115 27 L128 16 L124 39 C112 34 100 34 88 39 Z', '#ffc300')
    ellipse(g, 107, 30, 3, 3, '#e63946')
  } else if (hat === 'flower') {
    for (let i = 0; i < 6; i++)
      ellipse(g, 94 + Math.cos(i * 1.047) * 8, 36 + Math.sin(i * 1.047) * 8, 6, 6, '#fff')
    ellipse(g, 94, 36, 5, 5, '#ffb703')
  }
  g.restore()
}

function eye(g: CanvasRenderingContext2D, x: number, y: number) {
  ellipse(g, x, y, 6, 7, '#fff')
  ellipse(g, x + 2, y + 1, 4, 5, '#22150a')
  ellipse(g, x + 3, y - 2, 1.5, 1.5, '#fff')
}

function leg(g: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, width: number, color: string) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.fillStyle = color
  g.beginPath()
  g.roundRect(-width / 2, 0, width, length, width / 2)
  g.fill()
  g.stroke()
  g.restore()
}

function turtle(g: CanvasRenderingContext2D, color: string, shade: CanvasGradient, frame: number) {
  const swing = frame ? 0.55 : -0.55
  const skin = '#9bd36a'
  leg(g, 52, 108, swing, 26, 16, skin)
  leg(g, 96, 108, -swing, 26, 16, skin)
  shape(g, 'M30 108 L12 116 L32 118 Z', skin) // tail
  ellipse(g, 124, 88, 23, 21, skin)
  g.stroke()
  shape(g, 'M24 112 C26 40 118 40 122 112 Z', shade) // shell
  g.save()
  g.strokeStyle = 'rgba(0,0,0,.25)'
  g.stroke(new Path2D('M50 70 L74 58 L96 72 L92 96 L56 96 Z M50 70 L30 92 M96 72 L116 94 M56 96 L44 112 M92 96 L104 112'))
  g.restore()
  g.fillStyle = color
  g.fillRect(24, 109, 98, 8)
  eye(g, 133, 82)
  ellipse(g, 126, 95, 6, 3, 'rgba(255,90,90,.4)')
}

function rabbit(g: CanvasRenderingContext2D, shade: CanvasGradient, frame: number) {
  leg(g, 52, 106, frame ? 0.9 : -0.2, 26, 18, '#fff')
  leg(g, 92, 108, frame ? -0.9 : 0.1, 22, 12, '#fff')
  ellipse(g, 30, 92, 13, 13, '#fff') // tail
  g.stroke()
  // ears
  for (const [x, rot] of [[92, -0.45], [112, -0.1]]) {
    ellipse(g, x, 38, 10, 28, shade, rot)
    g.stroke()
    ellipse(g, x, 40, 4, 19, '#ffb3c6', rot)
  }
  ellipse(g, 66, 98, 42, 28, shade)
  g.stroke()
  ellipse(g, 110, 72, 26, 24, shade)
  g.stroke()
  eye(g, 118, 66)
  ellipse(g, 136, 75, 4, 3, '#ff5d8f')
  ellipse(g, 112, 84, 7, 4, 'rgba(255,90,90,.35)')
  ellipse(g, 50, 104, 19, 17, shade) // haunch
  g.stroke()
  ellipse(g, 74, 110, 22, 12, 'rgba(255,255,255,.55)') // tummy
  g.stroke(new Path2D('M128 80 L148 78 M128 83 L146 88 M134 80 C134 86 130 87 127 84'))
}

function hoofed(g: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string) {
  leg(g, x, y, angle, 38, 11, color)
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  shape(g, 'M-7 30 L7 30 L8 40 L-8 40 Z', '#4a2c1d')
  g.restore()
}

function horse(g: CanvasRenderingContext2D, color: string, shade: CanvasGradient, frame: number) {
  const a = frame ? 0.65 : -0.25
  hoofed(g, 56, 92, -a * 0.6, color)
  hoofed(g, 92, 92, a * 0.6, color)
  shape(g, 'M38 76 C10 64 0 90 6 118 C14 104 18 106 22 112 C22 96 30 94 42 90 Z', '#5a3825') // tail
  shape(g, 'M34 84 C36 64 60 62 76 70 C92 62 108 68 114 84 C118 104 100 110 74 108 C50 112 32 104 34 84 Z', shade)
  shape(g, 'M88 76 C100 62 104 44 114 34 L136 48 C128 62 124 84 112 98 Z', color) // neck
  hoofed(g, 46, 92, a, color)
  hoofed(g, 102, 92, -a, color)
  shape(g, 'M112 28 C130 24 140 46 154 56 C160 68 148 76 136 70 C124 64 108 62 108 44 Z', color) // head
  shape(g, 'M136 58 C146 52 158 60 156 68 C152 76 140 74 136 70 C132 66 132 62 136 58 Z', '#f6d9bd') // muzzle
  shape(g, 'M112 30 L116 10 L128 30 Z', color) // ear
  shape(g, 'M117 17 L124 28 L115 27 Z', '#ffb3c6', false)
  shape(g, 'M112 28 C98 30 98 44 90 48 C96 52 92 62 82 70 C92 74 100 70 104 64 C104 54 112 48 108 44 C112 40 114 36 122 30 Z', '#5a3825') // mane
  eye(g, 129, 44)
  ellipse(g, 150, 65, 2, 2.5, '#22150a')
  shape(g, 'M58 68 C68 70 80 70 90 68 L86 96 L62 96 Z', '#fff') // saddle cloth
  g.stroke(new Path2D('M62 90 L86 90'))
}

function car(g: CanvasRenderingContext2D, color: string, shade: CanvasGradient, frame: number) {
  if (frame) shape(g, 'M16 108 L0 103 L7 110 L-2 116 L16 116 Z', '#ff9f1c', false)
  shape(g, 'M14 74 L40 74 L40 84 L14 84 Z', '#22263a') // spoiler
  shape(g, 'M24 84 L30 84 L34 100 L26 100 Z', '#22263a')
  ellipse(g, 80, 76, 16, 16, '#f5f5f0') // helmet
  g.stroke()
  shape(g, 'M82 70 L97 72 L94 82 L82 80 Z', '#22263a')
  shape(g, 'M16 98 C30 86 52 90 62 86 L98 86 C116 92 146 98 152 110 L150 118 L16 118 Z', shade)
  g.fillStyle = 'rgba(255,255,255,.75)'
  g.fillRect(30, 104, 104, 5)
  shape(g, 'M96 86 L112 74 L120 92 Z', 'rgba(190,230,255,.9)') // windscreen
  shape(g, 'M140 102 L151 108 L150 112 L138 110 Z', '#fff3a3') // headlight
  shape(g, 'M140 116 L160 116 L160 122 L138 122 Z', color) // front wing
  ellipse(g, 76, 97, 10, 10, '#fff')
  g.stroke()
  ellipse(g, 76, 97, 4, 4, '#22263a')
  for (const x of [42, 120]) {
    ellipse(g, x, 116, 18, 18, '#1b1e2b')
    ellipse(g, x, 116, 8, 8, '#cfd6e6')
    g.lineWidth = 3
    g.save()
    g.strokeStyle = '#555c70'
    g.translate(x, 116)
    g.rotate(frame * 0.8)
    g.stroke(new Path2D('M-8 0 L8 0 M0 -8 L0 8'))
    g.restore()
  }
}
