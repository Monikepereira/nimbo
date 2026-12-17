import type { AirlineId } from './airlines'
import type { Flight } from './flights'

/** Figma tela 19: Basic, Regular e Plus valem para os dois voos. */
export type FareId = 'basic' | 'regular' | 'plus'
export type BagCount = { cabin: number; checked: number }

export const FARES: { id: FareId; name: string; includes: { cabin: boolean; checked: boolean } }[] = [
  { id: 'basic', name: 'Basic', includes: { cabin: false, checked: false } },
  { id: 'regular', name: 'Regular', includes: { cabin: true, checked: false } },
  { id: 'plus', name: 'Plus', includes: { cabin: true, checked: true } },
]

// Extras por companhia: a Brisk cobra caro pelos extras ("barato que sai caro"), a Solenne cobra menos.
const EXTRAS_FACTOR: Record<AirlineId, number> = { brisk: 1.25, pipit: 1.1, tidewing: 1, orla: 0.9, solenne: 0.75 }

/** Preço dos extras de um voo (por pessoa), em euros. Voo longo custa mais. */
export function legExtras(f: Flight) {
  const m = EXTRAS_FACTOR[f.segments[0].airline] * (f.minutes > 6 * 60 ? 1.6 : 1)
  const r = (n: number) => Math.round(n * m)
  return { regular: r(20), plus: r(42), cabin: r(20), checked: r(35) }
}

/** Preço por pessoa de cada tarifa, somando ida e volta. */
export function farePerPerson(legs: Flight[], fare: FareId) {
  return legs.reduce((sum, f) => {
    const x = legExtras(f)
    return sum + f.price + (fare === 'regular' ? x.regular : fare === 'plus' ? x.plus : 0)
  }, 0)
}

/** Bebê no colo: 10% da tarifa Basic de cada voo. */
export const infantFee = (legs: Flight[]) => legs.reduce((s, f) => s + Math.round(f.price * 0.1), 0)

/** Até 1 mala de mão e 3 despachadas por pessoa em cada voo (contando a que a tarifa já inclui). */
export const MAX_BAGS = { cabin: 1, checked: 3 }
export function maxExtra(fare: FareId, kind: keyof BagCount) {
  const inc = FARES.find((f) => f.id === fare)!.includes[kind] ? 1 : 0
  return MAX_BAGS[kind] - inc
}

/** Preço das malas extras: bags[passageiro][voo]. */
export function bagsTotal(legs: Flight[], bags: BagCount[][]) {
  return bags.reduce(
    (sum, perLeg) =>
      sum +
      perLeg.reduce((s, b, i) => {
        const x = legExtras(legs[i])
        return s + b.cabin * x.cabin + b.checked * x.checked
      }, 0),
    0,
  )
}
