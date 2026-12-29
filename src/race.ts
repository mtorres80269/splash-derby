// Pure race engine. The finishing order is drawn before the race starts;
// the animation only plays it out, so nothing on screen can change the winner.

export type Random = () => number // [0, 1)

export const secureRandom: Random = () => {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] / 2 ** 32
}

export const FREE_RACERS = 100
export const PREMIUM_RACERS = 1000
export const MIN_RACERS = 2

export interface Racer {
  id: number // entry number, 1-based
  name: string
  place: number // 1 = winner
  finish: number // seconds from start to the finish line
  amp: number
  freq: number
  phase: number
}

export function parseNames(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((n) => n.trim().slice(0, 24))
    .filter(Boolean)
}

export function shuffle<T>(items: readonly T[], random: Random = secureRandom): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** duration is when the winner crosses the line, in seconds. */
export function createRace(names: string[], duration: number, random: Random = secureRandom, max = FREE_RACERS): Racer[] {
  if (names.length < MIN_RACERS || names.length > max)
    throw new Error(`A race needs ${MIN_RACERS} to ${max} racers.`)

  const order = shuffle(names.map((name, i) => ({ id: i + 1, name })), random)
  const spread = duration * 0.18
  let finish = duration

  return order
    .map((entry, i) => {
      if (i > 0) finish += (spread / names.length) * (0.4 + 1.2 * random())
      return {
        ...entry,
        place: i + 1,
        finish,
        // amp * (PI + 2 PI freq) stays below 1, so a racer never goes backwards
        amp: 0.025 + 0.025 * random(),
        freq: 0.8 + 1.2 * random(),
        phase: random() * Math.PI * 2,
      }
    })
    .sort((a, b) => a.id - b.id)
}

/** Distance covered: 0 = start, 1 = finish line, slightly over 1 = gliding past it. */
export function progress(r: Racer, t: number): number {
  const u = Math.max(0, t) / r.finish
  // earlier finishers glide further, so the field does not stack up in one column
  if (u >= 1) return 1 + (0.01 + 0.07 / Math.sqrt(r.place)) * (1 - Math.exp(-(u - 1) * 25))
  return u + r.amp * Math.sin(Math.PI * u) * Math.sin(2 * Math.PI * r.freq * u + r.phase)
}

/** Current standings, leader first. */
export function standings(racers: Racer[], t: number): Racer[] {
  return [...racers].sort((a, b) => {
    const aDone = t >= a.finish
    const bDone = t >= b.finish
    if (aDone || bDone) {
      if (aDone && bDone) return a.place - b.place
      return aDone ? -1 : 1
    }
    return progress(b, t) - progress(a, t)
  })
}
