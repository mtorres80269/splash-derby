export const load = (key: string, fallback: string) => localStorage.getItem(`splash-derby.${key}`) ?? fallback

/** Returns false when the browser's storage is full or blocked. */
export function save(key: string, value: string) {
  try {
    localStorage.setItem(`splash-derby.${key}`, value)
    return true
  } catch {
    return false
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(load(key, '')) as T
  } catch {
    return fallback
  }
}

export interface SavedList {
  name: string
  text: string
}

export interface PastRace {
  at: number
  racers: number
  winners: string[]
}
