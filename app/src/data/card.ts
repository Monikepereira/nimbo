/**
 * Pagamento de mentira (Figma telas 40 a 44). Nunca aceita nem guarda cartão real:
 * só os números de teste públicos passam; o número fica só na tela e some ao sair.
 */
export type Brand = 'visa' | 'mastercard' | 'amex' | null

export const BRAND_NAME: Record<Exclude<Brand, null>, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex' }

/** Números de teste públicos (os mesmos que lojas usam para testar). */
export const TEST_CARDS = ['4242424242424242', '4000056655665556', '5555555555554444', '2223003122003222', '378282246310005']
export const DEMO_CARD = { number: '4242 4242 4242 4242', expiry: '12 / 29', cvc: '123' }

export const digits = (v: string) => v.replace(/\D/g, '')

export function brandOf(v: string): Brand {
  const d = digits(v)
  if (/^4/.test(d)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'mastercard'
  if (/^3[47]/.test(d)) return 'amex'
  return null
}

/** Grupos de 4 (Amex: 4 6 5). */
export function maskCard(v: string) {
  const d = digits(v).slice(0, brandOf(v) === 'amex' ? 15 : 16)
  if (brandOf(d) === 'amex') return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ')
  return d.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function luhn(v: string) {
  const d = digits(v)
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2 === 1) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return d.length > 0 && sum % 10 === 0
}

export function cardError(v: string) {
  const d = digits(v)
  if (!d) return 'Enter the card number'
  const b = brandOf(d)
  if (!b) return 'Use a Visa, Mastercard or Amex test card'
  if (d.length !== (b === 'amex' ? 15 : 16) || !luhn(d)) return 'Check the card number'
  if (!TEST_CARDS.includes(d)) return 'Only test cards work here. Use the test card button above'
  return null
}

export function maskExpiry(v: string) {
  const d = digits(v).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d
}

/** "MM / YY": mês real, não vencido, até 20 anos para frente. */
export function expiryError(v: string, today: Date) {
  const m = v.match(/^(\d{2}) \/ (\d{2})$/)
  if (!v) return 'Enter the expiry date'
  if (!m) return 'Use the format MM / YY'
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return 'Enter a month from 01 to 12'
  const now = today.getFullYear() * 12 + today.getMonth()
  const exp = year * 12 + month - 1
  if (exp < now) return 'This card has expired'
  if (exp > now + 20 * 12) return 'Check the expiry year'
  return null
}

export function cvcError(v: string, brand: Brand) {
  const n = brand === 'amex' ? 4 : 3
  if (!v) return 'Enter the security code'
  return new RegExp(`^\\d{${n}}$`).test(v) ? null : `Enter the ${n} digits on the ${brand === 'amex' ? 'front' : 'back'} of the card`
}

/** Código da reserva: 6 letras e números, sem os que confundem (0/O, 1/I). */
export function bookingRef(random = Math.random) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(random() * chars.length)]).join('')
}
