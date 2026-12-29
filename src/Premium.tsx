import { useState } from 'react'
import { PLANS, SHOP } from './shop'
import type { License } from './license'
import type { PastRace, SavedList } from './storage'

interface Props {
  license: License | null
  onUnlock: (code: string) => Promise<boolean>
  onRemove: () => void
  onClose: () => void
  title: string
  onTitle: (value: string) => void
  logo: string
  onLogo: (value: string) => boolean
  prizes: string
  onPrizes: (value: string) => void
  lists: SavedList[]
  onSaveList: (name: string) => void
  onLoadList: (list: SavedList) => void
  onDeleteList: (name: string) => void
  history: PastRace[]
  onClearHistory: () => void
}

export function HowToBuy() {
  return SHOP.gcashNumber && SHOP.contact ? (
    <ol className="buy">
      <li>
        Send the price by GCash to <b>{SHOP.gcashNumber}</b> ({SHOP.gcashName}).
      </li>
      <li>
        Send your receipt to <b>{SHOP.contact}</b>.
      </li>
      <li>You get an unlock code. Paste it in the Premium window.</li>
    </ol>
  ) : (
    <p>Premium sales open soon.</p>
  )
}

export default function Premium(p: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [listName, setListName] = useState('')

  async function unlockNow() {
    setError((await p.onUnlock(code)) ? '' : 'That code is not valid or has expired.')
  }

  function chooseLogo(file?: File) {
    if (!file) return
    if (file.size > 500_000) return setError('Use a logo smaller than 500 KB.')
    const reader = new FileReader()
    reader.onload = () => setError(p.onLogo(String(reader.result)) ? '' : 'This browser has no room to keep that logo.')
    reader.readAsDataURL(file)
  }

  return (
    <div className="shade" onClick={p.onClose}>
      <section className="panel premium" role="dialog" aria-modal="true" aria-label="Premium" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>⭐ Premium</h2>
          <button onClick={p.onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {!p.license ? (
          <>
            <p>Up to 1,000 racers, your logo and title, prizes, saved lists, race history, certificates and no watermark.</p>
            <ul className="plans">
              {PLANS.map((plan) => (
                <li key={plan.name}>
                  <b>{plan.price}</b> {plan.name} · {plan.term}
                </li>
              ))}
            </ul>
            <HowToBuy />
            <label htmlFor="code">Unlock code</label>
            <input id="code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="start" onClick={unlockNow} disabled={!code.trim()}>
              Unlock
            </button>
          </>
        ) : (
          <>
            <p>
              Unlocked for <b>{p.license.name}</b> until {p.license.expires}.
            </p>
            <label htmlFor="title">Event title</label>
            <input id="title" maxLength={60} value={p.title} placeholder="Christmas Party Raffle" onChange={(e) => p.onTitle(e.target.value)} />

            <label htmlFor="logo">Your logo</label>
            <input id="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseLogo(e.target.files?.[0])} />
            {p.logo && (
              <div className="row">
                <img className="logo" src={p.logo} alt="Your logo" />
                <button onClick={() => p.onLogo('')}>Remove logo</button>
              </div>
            )}

            <label htmlFor="prizes">Prizes, one per line, 1st place first</label>
            <textarea id="prizes" rows={3} value={p.prizes} placeholder={'Rice cooker\nElectric fan\nGrocery pack'} onChange={(e) => p.onPrizes(e.target.value)} />

            <label htmlFor="list">Saved lists</label>
            <div className="row">
              <input id="list" maxLength={40} value={listName} placeholder="List name" onChange={(e) => setListName(e.target.value)} />
              <button
                disabled={!listName.trim()}
                onClick={() => {
                  p.onSaveList(listName.trim())
                  setListName('')
                }}
              >
                Save current names
              </button>
            </div>
            {p.lists.map((list) => (
              <div className="row between" key={list.name}>
                <span>{list.name}</span>
                <span>
                  <button onClick={() => p.onLoadList(list)}>Use</button> <button onClick={() => p.onDeleteList(list.name)}>Delete</button>
                </span>
              </div>
            ))}

            <label>Race history</label>
            {p.history.length === 0 && <p>No races yet.</p>}
            <ul className="history">
              {p.history.map((h) => (
                <li key={h.at}>
                  <small>
                    {new Date(h.at).toLocaleString()} · {h.racers} racers
                  </small>
                  {h.winners.join(', ')}
                </li>
              ))}
            </ul>
            <div className="row">
              {p.history.length > 0 && <button onClick={p.onClearHistory}>Clear history</button>}
              <button onClick={p.onRemove}>Remove code from this device</button>
            </div>
          </>
        )}
        {error && <p className="problem">{error}</p>}
      </section>
    </div>
  )
}
