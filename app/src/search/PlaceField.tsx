import { useId, useMemo, useRef, useState } from 'react'
import { placeById, samePlace, searchPlaces, type Place } from '../data/places'
import { fieldBox } from './fields'

/**
 * Figma telas 02 e 03: campo com sugestões enquanto digita
 * ("London (All airports)" + país à direita) e buscas recentes com o campo vazio.
 */
export function PlaceField(props: {
  label: string
  placeholder: string
  value: string | null
  onChange: (id: string) => void
  exclude?: string | null
  recent?: string[]
  onFocus?: () => void
}) {
  const { label, placeholder, value, onChange, exclude, recent = [], onFocus } = props
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const selected = placeById(value)
  const excluded = placeById(exclude)
  const [query, setQuery] = useState<string | null>(null) // null = mostrando o lugar escolhido
  const [active, setActive] = useState(0)
  const editing = query !== null

  const keep = (p: Place) => !excluded || !samePlace(p, excluded)
  const recentPlaces = recent.map(placeById).filter((p): p is Place => !!p && keep(p))
  const showingRecent = editing && query.trim() === '' && recentPlaces.length > 0
  const options = useMemo(
    () => (!editing ? [] : query.trim() === '' ? recentPlaces : searchPlaces(query, 12).filter(keep).slice(0, 8)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editing, query, exclude, recent.join()],
  )
  const open = editing && options.length > 0
  const noMatch = editing && query.trim().length > 1 && options.length === 0

  const choose = (p: Place) => {
    onChange(p.id)
    setQuery(null)
  }

  return (
    <div className="relative flex flex-col gap-1">
      <label htmlFor={id} className="text-small text-ink">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={editing ? query : (selected?.label ?? '')}
        onFocus={(e) => {
          onFocus?.()
          setQuery('')
          setActive(0)
          e.target.select()
        }}
        onBlur={() => setQuery(null)}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && open) {
            e.preventDefault()
            setActive((a) => (a + 1) % options.length)
          } else if (e.key === 'ArrowUp' && open) {
            e.preventDefault()
            setActive((a) => (a - 1 + options.length) % options.length)
          } else if (e.key === 'Enter' && open) {
            e.preventDefault()
            choose(options[active])
            inputRef.current?.blur()
          } else if (e.key === 'Escape') {
            setQuery(null)
          }
        }}
        className={`${fieldBox(editing)} placeholder:text-ink-muted`}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 xl:right-auto xl:w-96 rounded-md border border-border-field bg-surface-raised py-2 shadow-lg">
          {showingRecent && (
            <p id={`${id}-recent`} className="m-0 px-4 pb-1 text-small text-ink-muted">
              Recent searches
            </p>
          )}
          <ul id={`${id}-list`} role="listbox" aria-label={showingRecent ? 'Recent searches' : `${label} suggestions`} className="m-0 list-none p-0">
            {options.map((p, i) => (
              <li
                key={p.id}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  choose(p)
                  inputRef.current?.blur()
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2 ${
                  i === active ? 'bg-navy-50' : ''
                } ${!p.allAirports && options.some((o) => o.allAirports && samePlace(o, p)) ? 'pl-8' : ''}`}
              >
                <span className="flex flex-col">
                  <span className="font-bold text-ink">{p.label}</span>
                  {!p.allAirports && p.airportName && <span className="text-small text-ink-muted">{p.airportName}</span>}
                </span>
                <span className="shrink-0 text-small text-ink-muted">{p.countryName}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p aria-live="polite" className={noMatch ? 'm-0 text-small text-ink-muted' : 'sr-only'}>
        {noMatch ? 'No cities or airports found. Try another name or code.' : open ? `${options.length} suggestions` : ''}
      </p>
    </div>
  )
}
