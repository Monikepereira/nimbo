import type { IsoDate } from './dates'

/** Figma telas 31 a 38: Your details. Regras de checagem, todas no navegador. */
export type PassengerType = 'adult' | 'child' | 'infant'
export type Traveller = { first: string; last: string; dob: string }
export type Contact = { email: string; country: string; phone: string }
export const EMPTY_TRAVELLER: Traveller = { first: '', last: '', dob: '' }

/** Códigos de telefone dos países com aeroporto no app (lista em ordem pelo nome). */
export const DIAL: Record<string, string> = {
  AE: '971', AL: '355', AT: '43', AU: '61', BA: '387', BE: '32', BG: '359', BR: '55', CA: '1', CH: '41', CY: '357',
  CZ: '420', DE: '49', DK: '45', EE: '372', ES: '34', FI: '358', FO: '298', FR: '33', GB: '44', GG: '44', GI: '350',
  GR: '30', HK: '852', HR: '385', HU: '36', IE: '353', IM: '44', IN: '91', IS: '354', IT: '39', JE: '44', JP: '81',
  KR: '82', LT: '370', LU: '352', LV: '371', MD: '373', ME: '382', MK: '389', MT: '356', NL: '31', NO: '47',
  NZ: '64', PL: '48', PT: '351', RO: '40', RS: '381', SE: '46', SG: '65', SI: '386', SK: '421', TH: '66',
  TR: '90', US: '1', XK: '383',
}

const NAME = /^[\p{L}][\p{L}\p{M}' .-]*$/u

export function nameError(value: string, which: 'first' | 'last') {
  const v = value.trim()
  if (!v) return `Enter the ${which} name`
  if (!NAME.test(v)) return 'Use letters only, as shown on the passport'
  return null
}

/** "07 / 09 / 1984" → "1984-09-07", ou null se não é uma data de verdade. */
export function parseDob(value: string): IsoDate | null {
  const m = value.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/)
  if (!m) return null
  const [, d, mo, y] = m.map(Number)
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null
  return `${m[3]}-${m[2]}-${m[1]}`
}

/** Digitação da data: só números, e as barras entram sozinhas. */
export function maskDob(raw: string) {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join(' / ')
}

export const ageOn = (dob: IsoDate, day: IsoDate) => {
  const [y, m, d] = dob.split('-').map(Number)
  const [Y, M, D] = day.split('-').map(Number)
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0)
}

/** Idade no dia da ida (bebê: menos de 2 anos até o último voo), como na busca: 16+, 2 a 15, menos de 2. */
export function dobError(value: string, type: PassengerType, firstFlight: IsoDate, lastFlight: IsoDate, today: IsoDate) {
  if (!value) return 'Enter the date of birth'
  const dob = parseDob(value)
  if (!dob) return 'Enter a real date, like 07 / 09 / 1984'
  if (dob > today) return 'The date of birth cannot be in the future'
  const age = ageOn(dob, firstFlight)
  if (age > 110) return 'Check the year of birth'
  if (type === 'adult' && age < 16) return 'Adults must be 16 or older on the day of the flight'
  if (type === 'child' && (age < 2 || age > 15)) return 'Children must be 2 to 15 years old on the day of the flight'
  if (type === 'infant' && ageOn(dob, lastFlight) >= 2) return 'Infants must be under 2 on every flight'
  return null
}

export const emailError = (v: string) =>
  !v.trim() ? 'Enter an email address' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Enter an email address like name@example.com'

export function phoneError(v: string) {
  const digits = v.replace(/[\s()-]/g, '')
  if (!digits) return 'Enter a phone number'
  if (!/^\d+$/.test(digits)) return 'Use numbers only'
  if (digits.length < 6 || digits.length > 14) return 'Enter a phone number with 6 to 14 digits'
  return null
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "07 / 09 / 1984" → "07 Sep 1984" (resumo do passageiro, como no Figma). */
export function dobLabel(value: string) {
  const iso = parseDob(value)
  if (!iso) return value
  const [y, m, d] = iso.split('-')
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`
}
