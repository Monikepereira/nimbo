import airportsData from './airports.json'

export type Airport = (typeof airportsData)[number]
export const AIRPORTS: Airport[] = airportsData

/** Um lugar de busca: um aeroporto ou uma cidade inteira ("London (All airports)"). */
export type Place = {
  id: string
  label: string
  city: string
  country: string
  countryName: string
  codes: string[]
  allAirports: boolean
  airportName?: string
  lat: number
  lon: number
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })
export const countryName = (code: string) => regionNames.of(code) ?? code

function airportPlace(a: Airport): Place {
  return {
    id: a.code,
    label: `${a.city} (${a.code})`,
    city: a.city,
    country: a.country,
    countryName: countryName(a.country),
    codes: [a.code],
    allAirports: false,
    airportName: a.name,
    lat: a.lat,
    lon: a.lon,
  }
}

function buildPlaces() {
  const byCity = new Map<string, Airport[]>()
  for (const a of AIRPORTS) {
    const key = `${a.city}|${a.country}`
    byCity.set(key, [...(byCity.get(key) ?? []), a])
  }
  const cities: Place[] = []
  for (const [key, list] of byCity) {
    if (list.length < 2) continue
    const [city, country] = key.split('|')
    cities.push({
      id: `city:${key}`,
      label: `${city} (All airports)`,
      city,
      country,
      countryName: countryName(country),
      codes: list.map((a) => a.code),
      allAirports: true,
      lat: list.reduce((s, a) => s + a.lat, 0) / list.length,
      lon: list.reduce((s, a) => s + a.lon, 0) / list.length,
    })
  }
  return [...cities, ...AIRPORTS.map(airportPlace)]
}

export const PLACES: Place[] = buildPlaces()
const BY_ID = new Map(PLACES.map((p) => [p.id, p]))
export const placeById = (id: string | null | undefined) => (id ? BY_ID.get(id) : undefined)

/** Tira acentos e deixa minúsculo: "Málaga" acha com "malaga". */
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const SIZE_RANK: Record<string, number> = { large: 0, medium: 1 }

/**
 * Busca por cidade, código, nome do aeroporto ou país.
 * A cidade inteira vem antes dos aeroportos dela, e os aeroportos grandes primeiro.
 */
export function searchPlaces(query: string, limit = 8): Place[] {
  const q = norm(query)
  if (!q) return []
  const scored: { p: Place; score: number }[] = []
  for (const p of PLACES) {
    const city = norm(p.city)
    let score = -1
    if (p.codes.length === 1 && norm(p.codes[0]) === q) score = 0
    else if (city === q) score = 1
    else if (city.startsWith(q)) score = 2
    else if (city.split(/[\s-]/).some((w) => w.startsWith(q))) score = 3
    else if (p.airportName && norm(p.airportName).includes(q)) score = 4
    else if (norm(p.countryName).startsWith(q)) score = 5
    if (score < 0) continue
    const airport = AIRPORTS.find((a) => a.code === p.codes[0])
    const tie = p.allAirports ? -1 : SIZE_RANK[airport?.size ?? 'medium']
    scored.push({ p, score: score * 10 + tie })
  }
  scored.sort((x, y) => x.score - y.score || x.p.label.localeCompare(y.p.label))
  return scored.slice(0, limit).map((s) => s.p)
}

/** Distância em km entre dois lugares (círculo máximo). */
export function distanceKm(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Dois lugares são o mesmo se dividem algum aeroporto (Dublin e Dublin, London e LHR). */
export const samePlace = (a: Place, b: Place) => a.codes.some((c) => b.codes.includes(c))
