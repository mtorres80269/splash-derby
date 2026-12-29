import { useEffect, useRef, useState } from 'react'
import { progress, standings, type Racer } from './race'
import { burst, cameraTarget, drawScene, stepConfetti, type Confetti, type Theme } from './scene'
import { beep, call, fanfare, startMusic, stopMusic } from './sound'
import type { Kind } from './sprites'

export type Phase = 'idle' | 'countdown' | 'racing' | 'done'

interface Props {
  theme: Theme
  kind: Kind
  racers: Racer[]
  phase: Phase
  onStart: () => void // countdown is over
  onFinish: () => void // winner celebrated, show results
}

interface Hud {
  count: string
  time: number
  top: Racer[]
  dots: { id: number; at: number }[]
  message: string
  winner?: Racer
}

const emptyHud: Hud = { count: '', time: 0, top: [], dots: [], message: '' }

export default function RaceCanvas({ theme, kind, racers, phase, onStart, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hud, setHud] = useState<Hud>(emptyHud)
  const state = useRef({ raceTime: 0, camera: 0, since: 0, count: '', confetti: [] as Confetti[], celebrated: false, leader: 0, message: '' })
  const latest = useRef({ theme, kind, racers, phase, onStart, onFinish })

  useEffect(() => {
    latest.current = { theme, kind, racers, phase, onStart, onFinish }
  })

  useEffect(() => {
    const s = state.current
    s.since = 0
    if (phase === 'countdown' || phase === 'idle') {
      Object.assign(s, { raceTime: 0, camera: 0, count: '', confetti: [], celebrated: false, leader: 0, message: '' })
    }
    if (phase === 'racing') startMusic()
    return stopMusic
  }, [phase])

  useEffect(() => {
    const canvas = canvasRef.current!
    const g = canvas.getContext('2d')!
    let frame = 0
    let last = performance.now()
    let hudAt = 0

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const { theme, kind, racers, phase, onStart, onFinish } = latest.current
      const s = state.current
      s.since += dt

      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const dpr = window.devicePixelRatio || 1
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)

      const order = phase === 'idle' || phase === 'countdown' ? [] : standings(racers, s.raceTime)
      const winner = racers.find((r) => r.place === 1)

      if (phase === 'countdown') {
        const step = Math.floor(s.since / 0.8)
        const count = ['3', '2', '1'][step] ?? ''
        if (count !== s.count) {
          s.count = count
          if (count) beep(false)
        }
        if (step >= 3) {
          s.since = 0
          latest.current.phase = 'racing'
          beep(true)
          call(kind)
          onStart()
        }
      } else if (phase === 'racing' || phase === 'done') {
        const lead = order[0] ? progress(order[0], s.raceTime) : 0
        // slow motion for the last stretch
        const slow = winner && s.raceTime < winner.finish && lead > 0.94
        s.raceTime += dt * (slow ? 0.4 : 1)

        if (winner && !s.celebrated && s.raceTime >= winner.finish) {
          s.celebrated = true
          s.confetti = burst(w, h)
          s.since = 0
          stopMusic()
          fanfare()
        }
        if (phase === 'racing' && s.celebrated && s.since > 3.5) {
          latest.current.phase = 'done'
          onFinish()
        }
        const target = cameraTarget(w, Math.min(1, lead))
        s.camera += (target - s.camera) * Math.min(1, dt * 5)
      }
      stepConfetti(s.confetti, dt)

      const labels = new Map<number, string>()
      if (racers.length <= 16) racers.forEach((r) => labels.set(r.id, r.name))
      else {
        if (racers.length <= 150) racers.forEach((r) => labels.set(r.id, String(r.id)))
        order.slice(0, 3).forEach((r) => labels.set(r.id, r.name))
      }

      drawScene(g, { width: w, height: h, theme, kind, racers, raceTime: s.raceTime, clock: now / 1000, camera: s.camera, labels, confetti: s.confetti })

      if (phase !== 'idle' && now - hudAt > 100) {
        hudAt = now
        const first = order[0]
        if (phase === 'racing' && first && winner) {
          const lead = progress(first, s.raceTime)
          let message = s.message
          if (s.celebrated) message = `🏆 ${winner.name} wins!`
          else if (lead > 0.94) message = `📸 Photo finish… ${first.name} is reaching for the line!`
          else if (first.id !== s.leader && s.raceTime > 1) {
            message = s.leader ? `⚡ ${first.name} takes the lead!` : `🚩 ${first.name} is out in front!`
            s.leader = first.id
            call(kind)
          } else if (!message) message = '🚩 And they’re off!'
          s.message = message
        }
        setHud({
          count: s.count,
          time: winner ? Math.max(0, winner.finish - s.raceTime) : 0,
          top: order.slice(0, 3),
          dots: order.slice(0, 60).map((r) => ({ id: r.id, at: Math.min(1, progress(r, s.raceTime)) })),
          message: s.message,
          winner: s.celebrated ? winner : undefined,
        })
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])

  const live = phase === 'racing'

  return (
    <>
      <canvas ref={canvasRef} className="scene" aria-label="Race" />
      {phase === 'countdown' && hud.count && (
        <div className="big" key={hud.count}>
          {hud.count}
        </div>
      )}
      {live && (
        <>
          <div className="timer">{Math.ceil(hud.time)}s</div>
          <ol className="leaders">
            {hud.top.map((r, i) => (
              <li key={r.id}>
                <b>{['🥇', '🥈', '🥉'][i]}</b> {r.name}
              </li>
            ))}
          </ol>
          <div className="minimap" aria-hidden>
            {hud.dots.map((d) => (
              <span key={d.id} style={{ left: `${d.at * 100}%` }} className={d.id === hud.top[0]?.id ? 'lead' : ''} />
            ))}
          </div>
          {hud.message && (
            <div className="commentary" role="status">
              {hud.message}
            </div>
          )}
          {hud.winner && (
            <div className="winner">
              <small>Winner</small>
              <strong>{hud.winner.name}</strong>
            </div>
          )}
        </>
      )}
    </>
  )
}
