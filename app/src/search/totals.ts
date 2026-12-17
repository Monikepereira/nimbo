import { farePerPerson, infantFee, legExtras, type BagCount } from '../data/fares'
import { seatMap, seatSteps } from '../data/seats'
import { chosenLegs, seatHolders, type SearchState } from './SearchContext'

/** Malas extras de cada passageiro em cada voo. */
export const bagsPerPerson = (s: SearchState): BagCount[][] =>
  seatHolders(s).map((_, p) => s.bagsCustom[p] ?? chosenLegs(s).map(() => s.bagsSame))

/** Soma da reserva: tarifa + malas + assentos (em euros), com as partes para o resumo do preço. */
export function bookingTotals(s: SearchState) {
  const legs = chosenLegs(s)
  const people = seatHolders(s)
  const flights = farePerPerson(legs, s.fare) * people.length
  const infants = infantFee(legs) * s.infants
  let cabin = 0, checked = 0, cabinCount = 0, checkedCount = 0
  bagsPerPerson(s).forEach((perLeg) =>
    perLeg.forEach((b, i) => {
      if (!legs[i]) return
      const x = legExtras(legs[i])
      cabin += b.cabin * x.cabin
      checked += b.checked * x.checked
      cabinCount += b.cabin
      checkedCount += b.checked
    }),
  )
  let seats = 0, seatCount = 0
  seatSteps(legs).forEach((step, i) => {
    const choice = s.seats[i]
    if (!choice || choice.mode !== 'choose') return
    const map = seatMap(step.flight, step.segIndex).flat()
    Object.values(choice.picks).forEach((id) => {
      seats += map.find((x) => x.id === id)?.price ?? 0
      seatCount++
    })
  })
  const fare = flights + infants
  const bags = cabin + checked
  return {
    flights, infants, fare, cabin, checked, cabinCount, checkedCount, bags, seats, seatCount,
    total: fare + bags + seats,
  }
}
