import { Check, FileText } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router'
import { formatPrice } from '../data/currency'
import { shortDate } from '../data/dates'
import { HOME_PATH } from '../navigation'
import { secondaryButton } from '../search/fields'
import { times } from '../search/flightText'
import { calendarFile, findTrip } from '../search/trips'

/** Figma tela 44: Booking confirmed. */
export function ConfirmationScreen() {
  const { ref = '' } = useParams()
  const trip = findTrip(ref)
  if (!trip) return <Navigate to={HOME_PATH} replace />
  const held = trip.status === 'held'
  const until = trip.heldUntil
    ? new Date(trip.heldUntil).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : ''

  const download = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(trip)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `nimbo-${trip.ref}.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col items-center gap-1 rounded-md border-2 border-navy-700 bg-surface-raised p-4 text-center">
        <h1 className="m-0 flex items-center gap-2 text-h2 font-bold text-navy-700">
          <Check size={26} aria-hidden="true" className="text-success" /> {held ? 'Fare held' : 'Booking confirmed'}
        </h1>
        <p className="m-0 font-bold text-ink">
          Booking reference: <span className="tracking-wider">{trip.ref}</span>
        </p>
      </div>

      {held && (
        <p className="m-0 rounded-sm bg-orange-100 px-4 py-3 text-ink">
          Pay {formatPrice(trip.total, trip.currency)} by {until} to keep these flights.
        </p>
      )}

      <div className="flex flex-col gap-1 rounded-md border border-border-field bg-surface-raised p-4">
        {trip.legs.map((f) => {
          const t = times(f)
          return (
            <p key={f.id} className="m-0 text-ink">
              {shortDate(f.date)} · {t.dep} {f.segments[0].from} → {t.arr}
              {t.dayShift > 0 && <sup className="ml-0.5 text-small font-bold">+{t.dayShift}</sup>} {f.segments.at(-1)!.to}
            </p>
          )
        })}
        <p className="m-0 text-small text-ink-muted">{trip.passengers.map((p) => p.name).join(' · ')}</p>
      </div>

      <div className="flex flex-col gap-0.5">
        <p className="m-0 text-ink-muted">We sent your confirmation to</p>
        <p className="m-0 font-bold [overflow-wrap:anywhere] text-ink">{trip.email}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={download} className={secondaryButton}>
          Add to calendar
        </button>
        <Link to={`/trips/${trip.ref}`} className={`${secondaryButton} no-underline`}>
          Manage booking
        </Link>
      </div>

      <Link
        to="/trips"
        className="flex items-start gap-3 rounded-md border-2 border-navy-700 bg-surface-raised p-4 text-ink no-underline hover:bg-navy-50"
      >
        <FileText size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-orange-800" />
        <span className="flex flex-col gap-1">
          <span className="font-bold">Add travel documents</span>
          <span className="text-small text-ink-muted">Needed before check-in. You can also do this later in Manage booking.</span>
        </span>
      </Link>
    </section>
  )
}
