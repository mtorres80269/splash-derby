import { useMemo, useState } from 'react'
import RaceCanvas, { type Phase } from './RaceCanvas'
import { createRace, MAX_RACERS, MIN_RACERS, parseNames, type Racer } from './race'
import { THEMES, type Theme } from './scene'
import { call, setMuted, unlock } from './sound'
import { KINDS, sprite, type Kind } from './sprites'

const SAMPLE = ['Ana', 'Ben', 'Carlo', 'Dina', 'Eli', 'Faye', 'Gino', 'Hana'].join('\n')

const load = (key: string, fallback: string) => localStorage.getItem(`splash-derby.${key}`) ?? fallback
const save = (key: string, value: string) => localStorage.setItem(`splash-derby.${key}`, value)

const preview = (names: string[]): Racer[] =>
  names.slice(0, MAX_RACERS).map((name, i) => ({ id: i + 1, name, place: i + 1, finish: 1, amp: 0, freq: 1, phase: i * 1.7 }))

export default function App() {
  const [text, setText] = useState(() => load('names', SAMPLE))
  const [duration, setDuration] = useState(() => Number(load('duration', '20')))
  const [theme, setTheme] = useState<Theme>(() => (load('theme', 'day') in THEMES ? (load('theme', 'day') as Theme) : 'day'))
  const [kind, setKind] = useState<Kind>(() => (load('kind', 'duck') in KINDS ? (load('kind', 'duck') as Kind) : 'duck'))
  const [sound, setSound] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [race, setRace] = useState<Racer[]>([])
  const [copied, setCopied] = useState(false)

  const names = useMemo(() => parseNames(text), [text])
  const waiting = useMemo(() => preview(names), [names])
  const results = [...race].sort((a, b) => a.place - b.place)
  const problem =
    names.length < MIN_RACERS ? `Add at least ${MIN_RACERS} names.` : names.length > MAX_RACERS ? `The limit is ${MAX_RACERS} racers.` : ''

  function changeNames(value: string) {
    setText(value)
    save('names', value)
  }

  function go(list: string[]) {
    unlock()
    setCopied(false)
    setRace(createRace(list, duration))
    setPhase('countdown')
  }

  function withoutWinner() {
    const list = race.filter((r) => r.place !== 1).map((r) => r.name)
    changeNames(list.join('\n'))
    go(list)
  }

  async function copyResults() {
    await navigator.clipboard.writeText(results.map((r) => `${r.place}. ${r.name}`).join('\n'))
    setCopied(true)
  }

  return (
    <main>
      <RaceCanvas
        theme={theme}
        kind={kind}
        racers={phase === 'idle' ? waiting : race}
        phase={phase}
        onStart={() => setPhase('racing')}
        onFinish={() => setPhase('done')}
      />

      <div className="toolbar">
        <button
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            setSound(!sound)
            setMuted(sound)
          }}
        >
          {sound ? '🔊' : '🔇'}<span> {sound ? 'Sound on' : 'Sound off'}</span>
        </button>
        <button aria-label="Fullscreen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
          ⛶<span> Fullscreen</span>
        </button>
        {phase !== 'idle' && <button aria-label="Stop" onClick={() => setPhase('idle')}>
            ✕<span> Stop</span>
          </button>}
      </div>

      {phase === 'idle' && (
        <section className="panel setup">
          <h1>Splash Derby</h1>
          <label htmlFor="names">
            Racers, one per line <span>{names.length}</span>
          </label>
          <textarea id="names" rows={8} value={text} onChange={(e) => changeNames(e.target.value)} />

          <div className="kinds" role="group" aria-label="Racer type">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => {
                  setKind(k)
                  save('kind', k)
                }}
              >
                <img src={sprite(k, 1).toDataURL()} alt="" />
                {KINDS[k].label}
              </button>
            ))}
          </div>

          <div className="row" role="group" aria-label="Race length">
            {[10, 20, 30, 60].map((d) => (
              <button
                key={d}
                aria-pressed={duration === d}
                onClick={() => {
                  setDuration(d)
                  save('duration', String(d))
                }}
              >
                {d}s
              </button>
            ))}
          </div>
          <div className="row" role="group" aria-label="Theme">
            {(Object.keys(THEMES) as Theme[]).map((k) => (
              <button
                key={k}
                aria-pressed={theme === k}
                onClick={() => {
                  setTheme(k)
                  save('theme', k)
                }}
              >
                {THEMES[k].label}
              </button>
            ))}
          </div>

          {problem && <p className="problem">{problem}</p>}
          <button
            className="start"
            disabled={!!problem}
            onClick={() => {
              unlock()
              call(kind)
              go(names)
            }}
          >
            Start race
          </button>
        </section>
      )}

      {phase === 'done' && (
        <section className="panel results">
          <img src={sprite(kind, results[0].id).toDataURL()} alt="" />
          <h2>{results[0].name} wins!</h2>
          <ol>
            {results.map((r) => (
              <li key={r.id}>
                <b>{r.place}</b>
                <span>{r.name}</span>
                <em>{r.finish.toFixed(2)}s</em>
              </li>
            ))}
          </ol>
          <div className="row">
            <button className="start" onClick={() => go(race.map((r) => r.name))}>
              Race again
            </button>
          </div>
          <div className="row">
            <button onClick={withoutWinner} disabled={race.length <= MIN_RACERS}>
              Remove winner & race
            </button>
            <button onClick={copyResults}>{copied ? 'Copied ✓' : 'Copy results'}</button>
            <button onClick={() => setPhase('idle')}>Edit names</button>
          </div>
        </section>
      )}
    </main>
  )
}
