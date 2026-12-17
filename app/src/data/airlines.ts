/** As 5 companhias fictícias (notas/companhias-ficticias.md, aprovadas 12/12). */
export type AirlineId = 'brisk' | 'pipit' | 'orla' | 'solenne' | 'tidewing'
export type Airline = {
  id: AirlineId
  name: string
  color: string
  /** Faz voos longos (fora da Europa)? */
  longHaul: boolean
  /** Quanto mais cara que a mais barata do dia (1 = a mais barata). */
  priceFactor: number
}

export const AIRLINES: Record<AirlineId, Airline> = {
  brisk: { id: 'brisk', name: 'Brisk Air', color: '#A3125F', longHaul: false, priceFactor: 1 },
  pipit: { id: 'pipit', name: 'Pipit Air', color: '#5B2BB5', longHaul: false, priceFactor: 1.06 },
  tidewing: { id: 'tidewing', name: 'Tidewing', color: '#8A4B08', longHaul: false, priceFactor: 1.18 },
  orla: { id: 'orla', name: 'Orla Air', color: '#0B6E78', longHaul: true, priceFactor: 1.22 },
  solenne: { id: 'solenne', name: 'Solenne', color: '#7A1F3D', longHaul: true, priceFactor: 1.55 },
}
