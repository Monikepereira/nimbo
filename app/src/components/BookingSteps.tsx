import { Check } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { BOOKING_STEPS, stepIndexForPath, stepStates } from '../search/bookingSteps'
import { useSearch } from '../search/SearchContext'

/** Guarda até onde a pessoa já chegou no fluxo (vale para o celular e o computador). */
export function useTrackBookingStep() {
  const { pathname } = useLocation()
  const { search, update } = useSearch()
  const current = stepIndexForPath(pathname)
  // Só ao chegar numa etapa nova. Se olhasse também o "reached", marcaria Payment de novo
  // logo depois do pagamento, quando a reserva já limpou os voos (achado no teste de 16/12/2026).
  useEffect(() => {
    if (current > search.reached) update({ reached: current })
  }, [current]) // eslint-disable-line react-hooks/exhaustive-deps
}

const SPOKEN = { done: 'done', current: 'current step', locked: 'not available yet' } as const

/**
 * Computador: as 8 etapas da reserva embaixo de "Search flights" (mudança no app
 * em relação ao Figma, pedido da Monike em 16/12/2026). Feitas: check verde e dá
 * para voltar. Atual: destacada. Próximas: visíveis, sem clique.
 */
export function BookingSteps() {
  const { pathname } = useLocation()
  const { search } = useSearch()
  const current = stepIndexForPath(pathname)
  if (current < 0) return null
  const states = stepStates(current, search.reached)

  return (
    <ol aria-label="Booking steps" className="m-0 mt-1 mb-2 ml-7 flex list-none flex-col border-l-2 border-line py-0 pr-0 pl-2">
      {BOOKING_STEPS.map((step, i) => {
        const state = states[i]
        const dot =
          state === 'done' ? (
            <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-pill bg-success text-white">
              <Check size={14} strokeWidth={3} />
            </span>
          ) : (
            <span
              aria-hidden="true"
              className={`flex size-6 shrink-0 items-center justify-center rounded-pill text-small font-bold ${
                state === 'current' ? 'bg-navy-700 text-white' : 'border-2 border-border-field text-ink-muted'
              }`}
            >
              {i + 1}
            </span>
          )
        const text = (
          <>
            {dot}
            <span>
              {step.label}
              <span className="sr-only">, {SPOKEN[state]}</span>
            </span>
          </>
        )
        const row = 'flex min-h-11 items-center gap-2.5 rounded-sm px-2 text-small'
        return (
          <li key={step.path}>
            {state === 'done' ? (
              <Link to={step.path} className={`${row} text-navy-700 underline underline-offset-2 hover:bg-navy-50`}>
                {text}
              </Link>
            ) : state === 'current' ? (
              <span aria-current="step" className={`${row} bg-navy-50 font-bold text-navy-700`}>
                {text}
              </span>
            ) : (
              <span className={`${row} text-ink-muted`}>{text}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
