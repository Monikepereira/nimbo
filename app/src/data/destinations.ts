import { addDays, type IsoDate } from './dates'
import { placeById, type Place } from './places'
import { lowestFare } from './prices'

/**
 * Carrossel "Off the beaten path" da busca: 5 lugares pouco turísticos, escolhidos
 * pela Monike (16/12/2026). Lista e fotos fixas; o preço é calculado pelo app a
 * partir da cidade de origem. Fotos do Unsplash (licença grátis), créditos em About Nimbo.
 */
export type Destination = {
  /** Código do aeroporto (o mesmo id do campo To). */
  id: string
  city: string
  country: string
  image: string
  /** Descrição da foto (o cartão é um botão; o nome do lugar já vai no texto). */
  photo: string
  credit: { name: string; url: string }
}

export const DESTINATIONS: Destination[] = [
  {
    id: 'SVJ',
    city: 'Svolvær',
    country: 'Norway',
    image: './destinations/svolvaer.webp',
    photo: 'Northern lights over the sea',
    credit: { name: 'Max Stoiber', url: 'https://unsplash.com/photos/ejEdpGYGgrA' },
  },
  {
    id: 'SBZ',
    city: 'Sibiu',
    country: 'Romania',
    image: './destinations/sibiu.webp',
    photo: 'Sibiu old town lit up at night',
    credit: { name: 'Suzanne Rushton', url: 'https://unsplash.com/photos/DBQKsTuBfyg' },
  },
  {
    id: 'PXO',
    city: 'Porto Santo',
    country: 'Portugal',
    image: './destinations/porto-santo.webp',
    photo: 'Long golden beach and blue sea seen from a hill',
    credit: { name: 'Daniele Franchi', url: 'https://unsplash.com/photos/mbKgSUWuuVQ' },
  },
  {
    id: 'PDL',
    city: 'Ponta Delgada',
    country: 'Azores, Portugal',
    image: './destinations/ponta-delgada.webp',
    photo: 'Green crater lake surrounded by forest',
    credit: { name: 'Nathan Marko Markarian', url: 'https://unsplash.com/photos/18vRlqDUPIs' },
  },
  {
    id: 'OHD',
    city: 'Ohrid',
    country: 'North Macedonia',
    image: './destinations/ohrid.webp',
    photo: 'Church on a cliff above Lake Ohrid',
    credit: { name: 'Adventure Albania', url: 'https://unsplash.com/photos/WUYC7hbia6Y' },
  },
]

/** Janela do "from": menor preço só ida por adulto entre 1 semana e 2 meses à frente. */
const FROM_DAY = 7
const TO_DAY = 60

/** Menor preço e o dia dele (o calendário abre nesse mês, para a pessoa achar o preço prometido). */
export function cheapestFare(from: Place, to: Place, today: IsoDate): { fare: number; date: IsoDate } {
  let best = { fare: Infinity, date: today }
  for (let d = FROM_DAY; d <= TO_DAY; d++) {
    const date = addDays(today, d)
    const fare = lowestFare(from, to, date, today)
    if (fare < best.fare) best = { fare, date }
  }
  return best
}

/** Os lugares do carrossel com o preço a partir da origem (sem o lugar de onde a pessoa sai). */
export function destinationsFrom(fromId: string | null, today: IsoDate) {
  const from = placeById(fromId) ?? placeById('DUB')!
  return DESTINATIONS.filter((d) => !from.codes.includes(d.id)).map((d) => ({
    ...d,
    ...cheapestFare(from, placeById(d.id)!, today),
  }))
}
