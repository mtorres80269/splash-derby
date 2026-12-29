// All sounds are synthesised here, so there are no audio files to license.

import type { Kind } from './sprites'

let ctx: AudioContext | undefined
let muted = false
let musicTimer: number | undefined

export function setMuted(value: boolean) {
  muted = value
}

/** Must be called from a click so the browser allows audio. */
export function unlock() {
  ctx ??= new AudioContext()
  void ctx.resume()
}

function tone(freq: number, length: number, { at = 0, type = 'triangle' as OscillatorType, volume = 0.15, slide = 0 } = {}) {
  if (!ctx || muted) return
  const start = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, start + length)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + length)
}

/** Each racer type has its own little call. */
export function call(kind: Kind) {
  const saw = { type: 'sawtooth' as OscillatorType, volume: 0.08 }
  if (kind === 'duck') {
    tone(520, 0.13, { ...saw, slide: 250 })
    tone(470, 0.16, { ...saw, at: 0.16, slide: 210 })
  } else if (kind === 'turtle') {
    tone(300, 0.18, { type: 'sine', volume: 0.2, slide: 600 }) // bubble
  } else if (kind === 'rabbit') {
    tone(900, 0.08, { type: 'sine', slide: 1400 })
    tone(1100, 0.08, { type: 'sine', at: 0.1, slide: 1600 })
  } else if (kind === 'horse') {
    for (let i = 0; i < 4; i++) tone(180, 0.06, { at: i * 0.09, type: 'square', volume: 0.1, slide: 90 })
  } else {
    tone(110, 0.45, { ...saw, slide: 440 }) // engine rev
  }
}

export const beep = (go: boolean) => tone(go ? 880 : 440, go ? 0.5 : 0.18, { type: 'square', volume: 0.08 })

export const fanfare = () =>
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.9 : 0.18, { at: i * 0.15, volume: 0.2 }))

export function startMusic() {
  stopMusic()
  const tune = [392, 0, 494, 587, 659, 587, 494, 0, 440, 0, 523, 659, 587, 523, 440, 494]
  let step = 0
  musicTimer = window.setInterval(() => {
    const note = tune[step % tune.length]
    if (note) tone(note, 0.14, { volume: 0.07 })
    if (step % 4 === 0) tone(step % 8 === 0 ? 98 : 110, 0.22, { type: 'sine', volume: 0.18 })
    step++
  }, 150)
}

export function stopMusic() {
  window.clearInterval(musicTimer)
}
