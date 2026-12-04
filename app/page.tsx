import Link from 'next/link'

const skole = [
  { slug: 'gimnazija', naziv: 'Gimnazija', opis: 'Prirodno-matematički i društveno-jezički smer' },
  { slug: 'masinska', naziv: 'Mašinska škola', opis: 'Mašinski tehničar i tehničar mehatronike' },
]

export default function Page() {
  return (
    <main className="name-gate">
      <div className="name-card">
        <div className="brand-mark">Č</div>
        <p className="eyebrow">Školski planer</p>
        <h1>Izaberi školu</h1>
        <p>Posle izbora unosiš šifru svog smera.</p>
        <nav className="school-picker" aria-label="Škole">
          {skole.map((skola) => (
            <Link key={skola.slug} href={`/${skola.slug}`} className="subject-card">
              <span>
                <strong>{skola.naziv}</strong>
                <small>{skola.opis}</small>
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  )
}
