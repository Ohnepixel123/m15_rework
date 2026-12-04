'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase/client'
import { Casopis } from '@/components/casopis'

type Godina = { godina: number; predmeti: string[] }
type Pristup = { skola: string; smer: string; generacija: number; godine: Godina[] }

const codeKey = (slug: string) => `casopis-sifra-${slug}`
const yearKey = (slug: string) => `casopis-godina-${slug}`

async function verify(slug: string, sifra: string) {
  const { data, error } = await getSupabase().rpc('pristup_smeru', { p_slug: slug, p_sifra: sifra })
  if (error) throw new Error('Provera šifre nije uspela. Pokušaj ponovo.')
  return (data as Pristup | null) ?? null
}

export function SchoolGate({ slug }: { slug: string }) {
  const [schoolName, setSchoolName] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'missing' | 'locked' | 'open'>('loading')
  const [access, setAccess] = useState<Pristup | null>(null)
  const [godina, setGodina] = useState(1)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  function open(data: Pristup, sifra: string) {
    window.localStorage.setItem(codeKey(slug), sifra)
    const savedYear = Number(window.localStorage.getItem(yearKey(slug)))
    const years = data.godine.map((item) => item.godina)
    setGodina(years.includes(savedYear) ? savedYear : years[0] ?? 1)
    setAccess(data)
    setStatus('open')
  }

  useEffect(() => {
    let cancelled = false
    async function init() {
      const { data } = await getSupabase().rpc('get_skola', { p_slug: slug })
      if (cancelled) return
      if (!data) { setStatus('missing'); return }
      setSchoolName((data as { naziv: string }).naziv)
      const saved = window.localStorage.getItem(codeKey(slug))
      const result = saved ? await verify(slug, saved).catch(() => null) : null
      if (cancelled) return
      if (result && saved) open(result, saved)
      else { if (saved) window.localStorage.removeItem(codeKey(slug)); setStatus('locked') }
    }
    void init().catch(() => { if (!cancelled) setStatus('locked') })
    return () => { cancelled = true }
  }, [slug])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const sifra = code.trim().toLowerCase()
    if (!sifra) return
    setChecking(true)
    setError('')
    try {
      const result = await verify(slug, sifra)
      if (result) open(result, sifra)
      else setError('Pogrešna šifra. Proveri i pokušaj ponovo.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Provera šifre nije uspela.')
    } finally {
      setChecking(false)
    }
  }

  function changeYear(next: number) {
    window.localStorage.setItem(yearKey(slug), String(next))
    setGodina(next)
  }

  function exit() {
    window.localStorage.removeItem(codeKey(slug))
    window.localStorage.removeItem(yearKey(slug))
    setAccess(null)
    setCode('')
    setStatus('locked')
  }

  if (status === 'open' && access) {
    const subjects = access.godine.find((item) => item.godina === godina)?.predmeti ?? []
    return (
      <Casopis
        subjects={subjects}
        showRedari={slug === 'masinska'}
        context={{ skola: access.skola, smer: access.smer, generacija: access.generacija, godina, godine: access.godine.map((item) => item.godina) }}
        onYearChange={changeYear}
        onExit={exit}
      />
    )
  }

  return (
    <main className="name-gate">
      <div className="name-card">
        <div className="brand-mark">Č</div>
        {status === 'loading' && <p aria-live="polite">Učitavanje…</p>}
        {status === 'missing' && (
          <>
            <h1>Škola nije pronađena</h1>
            <p>Ova adresa ne postoji. Vrati se i izaberi svoju školu.</p>
            <Link className="primary-action full" href="/">Izbor škole</Link>
          </>
        )}
        {status === 'locked' && (
          <>
            <p className="eyebrow">{schoolName}</p>
            <h1>Unesi šifru smera</h1>
            <p>Šifru dobijaš od razrednog. Posle unosa ostaje zapamćena na ovom uređaju.</p>
            <form onSubmit={submit}>
              <label htmlFor="school-code">Šifra</label>
              <input
                id="school-code"
                value={code}
                onChange={(event) => { setCode(event.target.value); setError('') }}
                placeholder="npr. giza2026pm"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'school-code-error' : undefined}
                autoFocus
                required
              />
              {error && <p id="school-code-error" className="gate-error" role="alert">{error}</p>}
              <button className="primary-action full" type="submit" disabled={checking}>{checking ? 'Proveravam…' : 'Uđi'}</button>
            </form>
            <Link className="gate-back" href="/">← Druga škola</Link>
          </>
        )}
      </div>
    </main>
  )
}
