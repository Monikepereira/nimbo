import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatPrice } from '../data/currency'
import { todayIso } from '../data/dates'
import { destinationsFrom } from '../data/destinations'
import { useSearch } from './SearchContext'

/**
 * "Off the beaten path": fotos grandes de lugares pouco turísticos, com o lugar e o
 * menor preço por cima (mudança no app em relação ao Figma, aprovada 16/12/2026).
 * Computador: 2 por vez, com setas. Celular: 1 por vez, passa com o dedo.
 * Só voos: tocar na foto preenche o To e abre o calendário.
 */
export function DestinationsCarousel({ onPick }: { onPick: (id: string, cheapestDate: string) => void }) {
  const { search } = useSearch()
  const items = useMemo(() => destinationsFrom(search.fromId, todayIso()), [search.fromId])
  const track = useRef<HTMLUListElement>(null)
  const [first, setFirst] = useState(0)
  const [perView, setPerView] = useState(1)

  // Quantos cabem na tela agora (2 no computador, 1 no celular); muda se a janela mudar.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => {
      const card = el.firstElementChild as HTMLElement | null
      if (card) setPerView(Math.max(1, Math.round(el.clientWidth / card.offsetWidth)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Para onde a seta mandou ir (cliques rápidos somam, mesmo com a rolagem ainda andando).
  const target = useRef<number | null>(null)
  const step = () => {
    const card = track.current?.firstElementChild as HTMLElement | null
    return card ? card.offsetWidth + 16 : 1
  }
  const onScroll = () => {
    const el = track.current
    if (!el) return
    const at = Math.round(el.scrollLeft / step())
    setFirst(at)
    if (target.current === at) target.current = null
  }
  const go = (dir: 1 | -1) => {
    const el = track.current
    if (!el) return
    const next = Math.min(Math.max((target.current ?? first) + dir, 0), items.length - perView)
    target.current = next
    el.scrollTo({ left: next * step(), behavior: 'smooth' })
  }
  const shown = Math.min(items.length, first + perView)

  return (
    <section aria-labelledby="offbeat-title" aria-roledescription="carousel" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="offbeat-title" className="m-0 text-h2 font-bold text-navy-700">
            Off the beaten path
          </h2>
          <p className="m-0 text-small text-ink-muted">Low fares to places most people skip</p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <span aria-live="polite" className="text-small text-ink-muted">
            {first + 1}–{shown} of {items.length}
          </span>
          <button
            type="button"
            aria-label="Previous places"
            disabled={first === 0}
            onClick={() => go(-1)}
            className="flex size-11 items-center justify-center rounded-pill border border-border-field bg-surface-raised text-navy-700 hover:bg-navy-50 disabled:cursor-not-allowed disabled:text-border-field"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next places"
            disabled={shown >= items.length}
            onClick={() => go(1)}
            className="flex size-11 items-center justify-center rounded-pill border border-border-field bg-surface-raised text-navy-700 hover:bg-navy-50 disabled:cursor-not-allowed disabled:text-border-field"
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul
        ref={track}
        onScroll={onScroll}
        className="m-0 flex snap-x snap-mandatory list-none gap-4 overflow-x-auto p-0 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((d, i) => (
          <li
            key={d.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className="w-[85%] shrink-0 snap-start md:w-[calc(50%-8px)]"
          >
            <button
              type="button"
              onClick={() => onPick(d.id, d.date)}
              aria-label={`${d.city}, ${d.country}. Flights from ${formatPrice(d.fare, search.currency)}`}
              className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg text-left"
            >
              <img
                src={d.image}
                alt={d.photo}
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
              {/* Sombra escura embaixo: o texto branco fica legível em qualquer foto. */}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-navy-900/90 via-navy-900/50 to-transparent" />
              <span className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
                <span className="flex flex-col">
                  <span className="text-h2 font-bold">{d.city}</span>
                  <span className="text-small">{d.country}</span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="text-small">from</span>
                  <span className="text-h2 font-bold">{formatPrice(d.fare, search.currency)}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="m-0 text-small text-ink-muted">Lowest one-way fare per adult in the next 2 months. Flights only.</p>
    </section>
  )
}
