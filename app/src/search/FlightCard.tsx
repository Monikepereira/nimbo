import { Link } from 'react-router'
import { formatPrice, type CurrencyCode } from '../data/currency'
import type { Flight } from '../data/flights'
import { AirlineLogo } from './AirlineLogo'
import { airlineNames, shortAirportName, spokenFlight, stopsLabel, times } from './flightText'

/** Figma tela 12: cartão de voo. Iteração do Figma: o cartão inteiro abre os detalhes. */
export function FlightCard({ flight, to, currency }: { flight: Flight; to: string; currency: CurrencyCode }) {
  const t = times(flight)
  const first = flight.segments[0]
  const last = flight.segments.at(-1)!
  return (
    <Link
      to={to}
      className="block rounded-md border border-border-field bg-surface-raised p-4 text-ink no-underline hover:border-navy-700 hover:shadow-md"
    >
      <span className="sr-only">
        {spokenFlight(flight)} From {formatPrice(flight.price, currency)} per person. Basic fare, operated by{' '}
        {airlineNames(flight)}.
      </span>
      <span aria-hidden="true" className="grid grid-cols-[auto_1fr_auto] items-start gap-x-3">
        <span className="flex flex-col">
          <span className="text-h3 font-bold">{t.dep}</span>
          <span className="font-bold">{first.from}</span>
          <span className="text-small text-ink-muted">{shortAirportName(first.from)}</span>
        </span>
        <span className="flex flex-col items-center pt-1 text-small text-ink-muted">
          <span>{t.duration}</span>
          <span className="my-1 h-px w-full bg-border-field" />
          <span className="text-center">{stopsLabel(flight)}</span>
        </span>
        <span className="flex flex-col items-end text-right">
          <span className="text-h3 font-bold">
            {t.arr}
            {t.dayShift > 0 && <sup className="ml-0.5 text-small font-bold text-orange-800">+{t.dayShift}</sup>}
          </span>
          <span className="font-bold">{last.to}</span>
          <span className="text-small text-ink-muted">{shortAirportName(last.to)}</span>
        </span>
      </span>
      <span aria-hidden="true" className="mt-3 flex flex-col items-center border-t border-dashed border-line pt-3 text-center">
        <span className="text-h3 font-bold">from {formatPrice(flight.price, currency)} per person</span>
        <span className="flex items-center gap-2 text-small text-ink-muted">
          <AirlineLogo id={first.airline} size={18} />
          Basic fare · Operated by {airlineNames(flight)}
        </span>
      </span>
    </Link>
  )
}
