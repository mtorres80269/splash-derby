import { describe, expect, it } from 'vitest'
import { createRace, parseNames, progress, shuffle, standings } from './race'

const names = (n: number) => Array.from({ length: n }, (_, i) => `Duck ${i + 1}`)

describe('race engine', () => {
  it('parses lines and commas, dropping blanks', () => {
    expect(parseNames(' Ana, Ben\n\n Cara \n')).toEqual(['Ana', 'Ben', 'Cara'])
  })

  it('rejects too few or too many ducks', () => {
    expect(() => createRace(names(1), 10)).toThrow()
    expect(() => createRace(names(101), 10)).toThrow()
    expect(createRace(names(1000), 10, Math.random, 1000)).toHaveLength(1000)
  })

  it('winner finishes exactly at the chosen duration, places follow finish times', () => {
    const race = createRace(names(100), 30)
    const byPlace = [...race].sort((a, b) => a.place - b.place)
    expect(byPlace[0].finish).toBe(30)
    byPlace.slice(1).forEach((r, i) => expect(r.finish).toBeGreaterThan(byPlace[i].finish))
    expect(byPlace.at(-1)!.finish).toBeLessThan(30 * 1.3)
  })

  it('ducks never swim backwards', { timeout: 30_000 }, () => {
    for (let n = 0; n < 50; n++) {
      for (const r of createRace(names(10), 10)) {
        let last = 0
        for (let t = 0; t <= r.finish + 1; t += 0.05) {
          const p = progress(r, t)
          expect(p).toBeGreaterThanOrEqual(last - 1e-9)
          last = p
        }
      }
    }
  })

  it('final standings match the drawn places', () => {
    const race = createRace(names(20), 15)
    expect(standings(race, 100).map((r) => r.place)).toEqual(names(20).map((_, i) => i + 1))
  })

  it('every duck wins about equally often', () => {
    const wins = [0, 0, 0, 0]
    for (let i = 0; i < 8000; i++) wins[shuffle([0, 1, 2, 3])[0]]++
    wins.forEach((w) => expect(Math.abs(w - 2000)).toBeLessThan(200))
  })
})
