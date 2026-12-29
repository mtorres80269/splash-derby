import { sprite, type Kind } from './sprites'

/** Draws a winner certificate and downloads it as a PNG. */
export function downloadCertificate(options: { winner: string; prize?: string; title: string; kind: Kind; racerId: number; logo?: HTMLImageElement }) {
  const c = document.createElement('canvas')
  c.width = 1600
  c.height = 1130
  const g = c.getContext('2d')!
  g.fillStyle = '#fffaf0'
  g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = '#d99a00'
  g.lineWidth = 18
  g.strokeRect(36, 36, c.width - 72, c.height - 72)
  g.lineWidth = 4
  g.strokeRect(64, 64, c.width - 128, c.height - 128)

  const line = (text: string, y: number, size: number, color: string, weight = 700) => {
    g.fillStyle = color
    g.textAlign = 'center'
    g.font = `${weight} ${size}px Georgia, serif`
    g.fillText(text, c.width / 2, y, c.width - 240)
  }
  if (options.logo) {
    const scale = Math.min(260 / options.logo.width, 130 / options.logo.height)
    g.drawImage(options.logo, (c.width - options.logo.width * scale) / 2, 90, options.logo.width * scale, options.logo.height * scale)
  }
  line(options.title, 290, 46, '#0a6fb8')
  line('Certificate of Winning', 390, 86, '#16213e', 900)
  line('proudly presented to', 460, 34, '#667', 400)
  line(options.winner, 590, 110, '#c2410c', 900)
  if (options.prize) line(options.prize, 670, 48, '#16213e')
  g.drawImage(sprite(options.kind, options.racerId), c.width / 2 - 160, 700, 320, 320)
  line(new Date().toLocaleDateString(undefined, { dateStyle: 'long' }), 1052, 34, '#667', 400)

  const link = document.createElement('a')
  link.href = c.toDataURL('image/png')
  link.download = `certificate-${options.winner.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`
  link.click()
}
