import { Link, Navigate, useParams } from 'react-router'
import { AIRLINES, type AirlineId } from '../data/airlines'
import { AirlineLogo } from '../search/AirlineLogo'
import { PageHeader } from '../search/PageHeader'
import { secondaryButton } from '../search/fields'

/** Onde o botão "Check in on…" leva: a companhia é fictícia, então o site dela não existe (decisão dela, 15/12). */
export function AirlineScreen() {
  const { id = '' } = useParams()
  const airline = AIRLINES[id as AirlineId]
  if (!airline) return <Navigate to="/check-in" replace />

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title={`${airline.name} check-in`} back="/check-in" backLabel="Back to check-in" />
      <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-raised px-4 py-8 text-center">
        <AirlineLogo id={airline.id} size={48} />
        <h2 className="m-0 mt-2 text-h3 font-bold text-navy-700">This page doesn’t exist</h2>
        <p className="m-0 text-ink-muted">{airline.name} is a fictional airline, so it has no website for check-in.</p>
        <Link to="/check-in" className={`${secondaryButton} mt-2 no-underline sm:w-auto`}>
          Back to check-in
        </Link>
      </div>
    </section>
  )
}
