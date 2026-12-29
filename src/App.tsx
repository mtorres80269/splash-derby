import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadCertificate } from './certificate'
import Landing from './Landing'
import { readLicense, type License } from './license'
import Premium from './Premium'
import publicKey from './publicKey.json'
import { load, loadJson, save, type PastRace, type SavedList } from './storage'
import RaceCanvas, { type Phase } from './RaceCanvas'
import { createRace, FREE_RACERS, MIN_RACERS, parseNames, PREMIUM_RACERS, secureRandom, type Racer } from './race'
import { THEMES, type Theme } from './scene'
import { call, setMuted, unlock } from './sound'
import { KINDS, sprite, type Kind } from './sprites'

const SAMPLE = ['Ana', 'Ben', 'Carlo', 'Dina', 'Eli', 'Faye', 'Gino', 'Hana'].join('\n')

const preview = (names: string[], max: number): Racer[] =>
  names.slice(0, max).map((name, i) => ({ id: i + 1, name, place: i + 1, finish: 1, amp: 0, freq: 1, phase: i * 1.7 }))

export default function App() {
  const [text, setText] = useState(() => load('names', SAMPLE))
  const [duration, setDuration] = useState(() => Number(load('duration', '20')))
  const [theme, setTheme] = useState<Theme>(() => (load('theme', 'day') in THEMES ? (load('theme', 'day') as Theme) : 'day'))
  const [kind, setKind] = useState<Kind>(() => (load('kind', 'duck') in KINDS ? (load('kind', 'duck') as Kind) : 'duck'))
  const [sound, setSound] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [race, setRace] = useState<Racer[]>([])
  const [copied, setCopied] = useState(false)

  const [license, setLicense] = useState<License | null>(null)
  const [showPremium, setShowPremium] = useState(false)
  const [title, setTitle] = useState(() => load('title', ''))
  const [logo, setLogo] = useState(() => load('logo', ''))
  const [prizeText, setPrizeText] = useState(() => load('prizes', ''))
  const [lists, setLists] = useState(() => loadJson<SavedList[]>('lists', []))
  const [history, setHistory] = useState(() => loadJson<PastRace[]>('history', []))
  const stage = useRef<HTMLDivElement>(null)
  const logoImage = useRef<HTMLImageElement>(null)

  const max = license ? PREMIUM_RACERS : FREE_RACERS
  const prizes = license ? prizeText.split('\n').map((p) => p.trim()).filter(Boolean) : []
  const names = useMemo(() => parseNames(text), [text])
  const waiting = useMemo(() => preview(names, max), [names, max])

  useEffect(() => {
    void readLicense(load('code', ''), publicKey).then(setLicense)
  }, [])

  // the page scrolls only while no race is on
  useEffect(() => {
    document.body.classList.toggle('racing', phase !== 'idle')
    if (phase !== 'idle') window.scrollTo(0, 0)
  }, [phase])
  const results = [...race].sort((a, b) => a.place - b.place)
  const problem =
    names.length < MIN_RACERS ? `Add at least ${MIN_RACERS} names.` : names.length > max ? `The limit is ${max.toLocaleString()} racers.` : ''

  function changeNames(value: string) {
    setText(value)
    save('names', value)
  }

  function go(list: string[]) {
    unlock()
    setCopied(false)
    setRace(createRace(list, duration, secureRandom, max))
    setPhase('countdown')
  }

  function finish() {
    setPhase('done')
    if (!license) return
    const winners = results.slice(0, Math.max(1, prizes.length)).map((r, i) => (prizes[i] ? `${r.name} (${prizes[i]})` : r.name))
    const next = [{ at: Date.now(), racers: race.length, winners }, ...history].slice(0, 50)
    setHistory(next)
    save('history', JSON.stringify(next))
  }

  async function unlockPremium(code: string) {
    const found = await readLicense(code, publicKey)
    if (found) {
      setLicense(found)
      save('code', code.trim())
    }
    return !!found
  }

  const keep = (key: string, set: (value: string) => void) => (value: string) => {
    set(value)
    save(key, value)
  }

  function keepLists(next: SavedList[]) {
    setLists(next)
    save('lists', JSON.stringify(next))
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
      <div className="stage" ref={stage}>
      <RaceCanvas
        theme={theme}
        kind={kind}
        racers={phase === 'idle' ? waiting : race}
        phase={phase}
        onStart={() => setPhase('racing')}
        onFinish={finish}
      />

      {(phase !== 'idle' || license) && (
        <div className="brand">
          {license && logo && <img ref={logoImage} src={logo} alt="" />}
          <span>{license ? title : 'Splash Derby · free'}</span>
        </div>
      )}

      <div className="toolbar">
        {phase === 'idle' && (
          <button className="gold" aria-label="Premium" onClick={() => setShowPremium(true)}>
            ⭐<span> Premium</span>
          </button>
        )}
        <button
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            setSound(!sound)
            setMuted(sound)
          }}
        >
          {sound ? '🔊' : '🔇'}<span> {sound ? 'Sound on' : 'Sound off'}</span>
        </button>
        <button aria-label="Fullscreen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen())}>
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
                <span>
                  {r.name}
                  {prizes[r.place - 1] && <mark>🎁 {prizes[r.place - 1]}</mark>}
                </span>
                <em>{r.finish.toFixed(results.length > 100 ? 3 : 2)}s</em>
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
            <button
              onClick={() =>
                license
                  ? downloadCertificate({
                      winner: results[0].name,
                      prize: prizes[0],
                      title: title || 'Splash Derby',
                      kind,
                      racerId: results[0].id,
                      logo: logo ? (logoImage.current ?? undefined) : undefined,
                    })
                  : setShowPremium(true)
              }
            >
              {license ? 'Certificate' : '⭐ Certificate'}
            </button>
          </div>
        </section>
      )}

      {showPremium && (
        <Premium
          license={license}
          onUnlock={unlockPremium}
          onRemove={() => {
            setLicense(null)
            save('code', '')
          }}
          onClose={() => setShowPremium(false)}
          title={title}
          onTitle={keep('title', setTitle)}
          logo={logo}
          onLogo={(value) => {
            const ok = save('logo', value)
            if (ok) setLogo(value)
            return ok
          }}
          prizes={prizeText}
          onPrizes={keep('prizes', setPrizeText)}
          lists={lists}
          onSaveList={(name) => keepLists([{ name, text }, ...lists.filter((l) => l.name !== name)])}
          onLoadList={(list) => {
            changeNames(list.text)
            setShowPremium(false)
          }}
          onDeleteList={(name) => keepLists(lists.filter((l) => l.name !== name))}
          history={history}
          onClearHistory={() => {
            setHistory([])
            save('history', '[]')
          }}
        />
      )}
      </div>
      {phase === 'idle' && <Landing onPremium={() => { window.scrollTo(0, 0); setShowPremium(true) }} />}
    </main>
  )
}
