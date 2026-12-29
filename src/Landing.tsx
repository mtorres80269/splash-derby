import { HowToBuy } from './Premium'
import { PLANS } from './shop'

const STEPS = [
  ['1. Add names', 'Type or paste your list, one name per line.'],
  ['2. Pick a race', 'Ducks, turtles, rabbits, horses or race cars, by day, sunset or night.'],
  ['3. Press Start', 'Put it on the big screen and cheer. The results table shows every place.'],
]

const FREE = ['Up to 100 racers', 'All five racer types and three themes', 'Results, copy and remove-winner', 'Small watermark']
const PAID = ['Up to 1,000 racers', 'Your own logo and event title', 'Named prizes for the top places', 'Saved lists and race history', 'Winner certificate to download', 'No watermark']

const FAQ = [
  ['Is the draw fair?', 'The finishing order is shuffled with your browser’s secure random generator before the race starts. The animation only plays it out, so every name has the same chance.'],
  ['Where are my names kept?', 'Only in this browser, on this device. They are not sent to a server.'],
  ['Can I use it for betting or paid raffles?', 'No. It is for giveaways, classrooms and party games. Raffles that charge an entry fee can need government permits.'],
  ['How do I show it on a TV or projector?', 'Connect the screen, then press Fullscreen.'],
]

export default function Landing({ onPremium }: { onPremium: () => void }) {
  return (
    <div className="landing">
      <section>
        <h2>How it works</h2>
        <div className="cards">
          {STEPS.map(([title, text]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>Free and Premium</h2>
        <div className="cards">
          <article>
            <h3>Free</h3>
            <p className="price">₱0</p>
            <ul>
              {FREE.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </article>
          <article className="featured">
            <h3>Premium</h3>
            <p className="price">
              {PLANS.map((p) => (
                <span key={p.name}>
                  {p.price} <small>/ {p.term}</small>
                </span>
              ))}
            </p>
            <ul>
              {PAID.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <button className="start" onClick={onPremium}>
              Get Premium
            </button>
          </article>
          <article>
            <h3>How to buy</h3>
            <HowToBuy />
          </article>
        </div>
      </section>
      <section>
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer>Splash Derby · Original art and sounds, drawn and made in your browser.</footer>
    </div>
  )
}
