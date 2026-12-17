import { Check, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { formatPrice } from '../data/currency'
import { addDays, rangeLabel, shortDate, todayIso } from '../data/dates'
import { generateFlights } from '../data/flights'
import { placeById, type Place } from '../data/places'
import { lowestFare } from '../data/prices'
import { HOME_PATH } from '../navigation'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { primaryButton } from '../search/fields'
import { FlightCard } from '../search/FlightCard'
import { times } from '../search/flightText'
import { applyFilters, sortFlights } from '../search/listing'
import { PageHeader } from '../search/PageHeader'
import { NO_FILTERS, passengerLabel, useSearch, type DayPart, type Filters, type SortBy } from '../search/SearchContext'

const SORTS: { value: SortBy; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'cheapest', label: 'Cheapest' },
  { value: 'fastest', label: 'Fastest' },
  { value: 'earliest', label: 'Earliest departure' },
]
const DAY_PARTS: { value: DayPart; label: string; hint: string }[] = [
  { value: 'morning', label: 'Morning', hint: 'before 12:00' },
  { value: 'afternoon', label: 'Afternoon', hint: '12:00 to 18:00' },
  { value: 'evening', label: 'Evening', hint: 'after 18:00' },
]

const toggleBtn = (on: boolean) =>
  `flex min-h-11 items-center justify-center gap-1 rounded-sm px-3 font-bold ${
    on ? 'border-2 border-navy-700 bg-navy-50 px-[11px] text-navy-700' : 'border border-border-field text-ink hover:border-navy-500'
  }`

/**
 * Campos do filtro (paradas, horário, aeroportos). No celular mudam um rascunho que
 * vale ao tocar em "Show N flights"; no computador valem na hora (stacked: uma coluna).
 */
function FilterFields({
  value,
  onChange,
  airportGroups,
  stacked = false,
}: {
  value: Filters
  onChange: (f: Filters) => void
  airportGroups: Place[]
  stacked?: boolean
}) {
  return (
    <>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 font-bold text-ink">Stops</legend>
        {[
          { label: 'Direct only', value: true },
          { label: 'Up to 1 stop', value: false },
        ].map((o) => (
          <label key={o.label} className={`${toggleBtn(value.directOnly === o.value)} cursor-pointer justify-start gap-3 font-normal`}>
            <input
              type="radio"
              name={stacked ? 'stops-side' : 'stops'}
              checked={value.directOnly === o.value}
              onChange={() => onChange({ ...value, directOnly: o.value })}
              className="size-5 accent-navy-700"
            />
            {o.label}
          </label>
        ))}
      </fieldset>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-bold text-ink">Departure time</legend>
        <div className={stacked ? 'flex flex-col gap-2' : 'grid grid-cols-3 gap-2'}>
          {DAY_PARTS.map((d) => {
            const on = value.times.includes(d.value)
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={on}
                title={d.hint}
                onClick={() =>
                  onChange({
                    ...value,
                    times: on ? value.times.filter((x) => x !== d.value) : [...value.times, d.value],
                  })
                }
                className={`${toggleBtn(on)} font-normal`}
              >
                {d.label}
                {stacked ? <span className="ml-auto text-small text-ink-muted">{d.hint}</span> : <span className="sr-only">, {d.hint}</span>}
              </button>
            )
          })}
        </div>
      </fieldset>
      {airportGroups.map((g) => (
        <fieldset key={g.id} className="m-0 border-0 p-0">
          <legend className="mb-2 font-bold text-ink">{g.city} airports</legend>
          <div className="flex flex-wrap gap-2">
            {g.codes.map((c) => {
              const on = value.airports.includes(c)
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    onChange({
                      ...value,
                      airports: on ? value.airports.filter((x) => x !== c) : [...value.airports, c],
                    })
                  }
                  className={`${toggleBtn(on)} min-w-14`}
                >
                  {c}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
    </>
  )
}

/** Figma telas 12 a 15 (ida) e 17 (volta): lista de voos com dia, Sort e Filter. */
export function FlightListScreen({ leg }: { leg: 'outbound' | 'return' }) {
  const { search, update } = useSearch()
  const today = todayIso()
  const isReturnLeg = leg === 'return'
  const origin = placeById(isReturnLeg ? search.toId : search.fromId)
  const dest = placeById(isReturnLeg ? search.fromId : search.toId)
  const date = isReturnLeg ? search.ret : search.depart
  const [panel, setPanel] = useState<'sort' | 'filter' | null>(null)
  const [draft, setDraft] = useState<Filters>(search.filters)
  // Computador largo: filtros sempre à vista à esquerda (mudança no app em relação ao Figma, 16/12/2026).
  const wide = useMediaQuery(WIDE)

  const all = useMemo(() => (origin && dest && date ? generateFlights(origin, dest, date, today) : []), [origin, dest, date, today])
  if (!origin || !dest || !date) return <Navigate to={HOME_PATH} replace />
  if (isReturnLeg && !search.outbound) return <Navigate to="/results" replace />

  const shown = sortFlights(applyFilters(all, search.filters), search.sort)
  const draftCount = applyFilters(all, draft).length
  const airportGroups = [origin, dest].filter((p): p is Place => p.allAirports)

  const openFilter = () => {
    setDraft(search.filters)
    setPanel(panel === 'filter' ? null : 'filter')
  }
  const chips: { label: string; remove: Partial<Filters> }[] = [
    ...(search.filters.directOnly ? [{ label: 'Direct only', remove: { directOnly: false } }] : []),
    ...search.filters.times.map((t) => ({
      label: DAY_PARTS.find((d) => d.value === t)!.label,
      remove: { times: search.filters.times.filter((x) => x !== t) },
    })),
    ...search.filters.airports.map((a) => ({
      label: a,
      remove: { airports: search.filters.airports.filter((x) => x !== a) },
    })),
  ]
  const removeChip = (patch: Partial<Filters>) => update({ filters: { ...search.filters, ...patch } })

  // Ida: troca o dia (Figma tela 12). Não passa da volta nem volta antes de hoje.
  const days = [-1, 0, 1].map((n) => addDays(date, n))
  const dayDisabled = (d: string) => d < today || (search.tripType === 'return' && !!search.ret && d > search.ret)

  const datesText = search.depart
    ? search.ret && search.tripType === 'return'
      ? rangeLabel(search.depart, search.ret)
      : shortDate(search.depart)
    : ''

  const header = (
    <PageHeader
      title={isReturnLeg ? 'Return flight' : 'Outbound flight'}
      back={isReturnLeg ? '/results' : HOME_PATH}
      backLabel={isReturnLeg ? 'Back to outbound flights' : 'Back to search'}
    />
  )
  const tripBox = (
    <>
      {isReturnLeg && search.outbound ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-border-field bg-surface-raised px-4 py-3">
          <div className="flex flex-col">
            <span className="flex items-center gap-1 text-small text-ink-muted">
              <Check size={16} aria-hidden="true" className="text-success" /> Outbound · {shortDate(search.outbound.date)}
            </span>
            <span className="font-bold text-ink">
              {times(search.outbound).dep} {search.outbound.segments[0].from} → {times(search.outbound).arr}{' '}
              {search.outbound.segments.at(-1)!.to}
            </span>
          </div>
          <Link to="/results" className="flex min-h-11 items-center font-bold text-navy-700 underline underline-offset-2">
            Change<span className="sr-only"> outbound flight</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border-field bg-surface-raised px-4 py-3">
            <div className="flex flex-col">
              <span className="font-bold text-ink">
                {origin.city} → {dest.city}
              </span>
              <span className="text-small text-ink-muted">
                {datesText} · {passengerLabel(search)}
              </span>
            </div>
            <Link to={HOME_PATH} className="flex min-h-11 min-w-11 items-center justify-center font-bold text-navy-700 underline underline-offset-2">
              Edit<span className="sr-only"> search</span>
            </Link>
          </div>
          <div role="group" aria-label="Change departure day" className="grid grid-cols-3 gap-2">
            {days.map((d) => {
              const selected = d === date
              const off = dayDisabled(d)
              return (
                <button
                  key={d}
                  type="button"
                  disabled={off}
                  aria-pressed={selected}
                  onClick={() => update({ depart: d, outbound: null, inbound: null })}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-sm text-small ${
                    selected
                      ? 'bg-navy-700 font-bold text-white'
                      : off
                        ? 'border border-line text-ink-muted'
                        : 'border border-border-field text-ink hover:border-navy-700'
                  }`}
                >
                  <span>{shortDate(d).split(' ').slice(0, 2).join(' ')}</span>
                  <span className={selected ? '' : 'font-bold'}>
                    {off ? '–' : formatPrice(lowestFare(origin, dest, d, today), search.currency)}
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </>
  )
  const countHeading = (
    <h2 aria-live="polite" className="m-0 text-h3 font-bold text-ink">
      {isReturnLeg
        ? `${shortDate(date)} · ${origin.city} → ${dest.city}`
        : `${shortDate(date)} · ${shown.length} ${shown.length === 1 ? 'flight' : 'flights'}`}
    </h2>
  )
  const list = (
    <>
      {shown.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-md border border-line bg-surface-raised p-4">
          <p className="m-0 text-ink">No flights match your filters.</p>
          <button
            type="button"
            onClick={() => update({ filters: NO_FILTERS })}
            className="min-h-11 font-bold text-navy-700 underline underline-offset-2"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {shown.map((f) => (
            <li key={f.id}>
              <FlightCard flight={f} currency={search.currency} to={`/flight/${leg}/${encodeURIComponent(f.id)}`} />
            </li>
          ))}
        </ul>
      )}
    </>
  )

  if (wide) {
    return (
      <section className="flex flex-col gap-4">
        {header}
        <div className="grid grid-cols-[17rem_minmax(0,42rem)] items-start gap-6">
          <aside
            aria-labelledby="filters-title"
            className="sticky top-6 flex flex-col gap-4 rounded-lg border border-line bg-surface-raised p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="filters-title" className="m-0 text-h3 font-bold text-navy-700">
                Filters
              </h2>
              {chips.length > 0 && (
                <button
                  type="button"
                  onClick={() => update({ filters: NO_FILTERS })}
                  className="min-h-11 font-bold text-navy-700 underline underline-offset-2"
                >
                  Clear all
                </button>
              )}
            </div>
            <FilterFields value={search.filters} onChange={(f) => update({ filters: f })} airportGroups={airportGroups} stacked />
          </aside>
          <div className="flex min-w-0 flex-col gap-4">
            {tripBox}
            <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
              <legend className="float-left mr-2 font-bold text-ink">Sort by</legend>
              {SORTS.map((x) => (
                <label
                  key={x.value}
                  className={`${toggleBtn(search.sort === x.value)} cursor-pointer bg-surface-raised font-normal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700`}
                >
                  {/* Botões lado a lado (o rádio fica escondido, mas o teclado e o leitor de tela usam ele). */}
                  <input
                    type="radio"
                    name="sort-side"
                    checked={search.sort === x.value}
                    onChange={() => update({ sort: x.value })}
                    className="sr-only"
                  />
                  {x.label}
                </label>
              ))}
            </fieldset>
            {countHeading}
            {list}
          </div>
        </div>
      </section>
    )
  }

  // Esc fecha Sort ou Filter e volta o foco para o botão (etapa 9, 17/12/2026).
  const closeOnEscape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !panel) return
    e.preventDefault()
    const id = `${panel}-panel`
    setPanel(null)
    document.querySelector<HTMLElement>(`[aria-controls="${id}"]`)?.focus()
  }

  return (
    <section onKeyDown={closeOnEscape} className="flex max-w-xl flex-col gap-4">
      {header}
      {tripBox}
      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <button
          type="button"
          aria-expanded={panel === 'sort'}
          aria-controls="sort-panel"
          onClick={() => setPanel(panel === 'sort' ? null : 'sort')}
          className={`${toggleBtn(panel === 'sort')} bg-surface-raised whitespace-nowrap`}
        >
          Sort: {SORTS.find((s) => s.value === search.sort)!.label}
        </button>
        <button
          type="button"
          aria-expanded={panel === 'filter'}
          aria-controls="filter-panel"
          onClick={openFilter}
          className={
            panel === 'filter'
              ? 'flex min-h-11 items-center justify-center gap-2 rounded-sm bg-navy-700 px-3 font-bold text-white'
              : `${toggleBtn(false)} bg-surface-raised`
          }
        >
          <SlidersHorizontal size={18} aria-hidden="true" /> Filter
          {chips.length > 0 && <span className="sr-only">, {chips.length} active</span>}
        </button>
      </div>

      {panel === 'sort' && (
        <fieldset id="sort-panel" className="m-0 flex flex-col gap-2 rounded-md border-2 border-navy-700 bg-surface-raised p-3">
          <legend className="sr-only">Sort flights by</legend>
          {SORTS.map((s) => (
            <label key={s.value} className={`${toggleBtn(search.sort === s.value)} cursor-pointer justify-start gap-3`}>
              <input
                type="radio"
                name="sort"
                checked={search.sort === s.value}
                onChange={() => {
                  update({ sort: s.value })
                  setPanel(null)
                }}
                className="size-5 accent-navy-700"
              />
              {s.label}
            </label>
          ))}
        </fieldset>
      )}

      {panel === 'filter' && (
        <div id="filter-panel" className="flex flex-col gap-4 rounded-md border-2 border-navy-700 bg-surface-raised p-3">
          <FilterFields value={draft} onChange={setDraft} airportGroups={airportGroups} />
          <button
            type="button"
            disabled={draftCount === 0}
            onClick={() => {
              update({ filters: draft })
              setPanel(null)
            }}
            className={primaryButton}
          >
            {draftCount === 0 ? 'No flights match' : `Show ${draftCount} ${draftCount === 1 ? 'flight' : 'flights'}`}
          </button>
        </div>
      )}

      {chips.length > 0 && (
        <ul aria-label="Active filters" className="m-0 flex list-none flex-wrap gap-2 p-0">
          {chips.map((c) => (
            <li key={c.label}>
              <button
                type="button"
                onClick={() => removeChip(c.remove)}
                className="flex min-h-11 items-center gap-1 rounded-pill border border-navy-700 bg-surface-raised px-4 text-ink hover:bg-navy-50"
              >
                {c.label}
                <X size={16} aria-hidden="true" />
                <span className="sr-only">, remove filter</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {countHeading}
      {list}
    </section>
  )
}
