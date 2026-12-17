/**
 * Moedas para mostrar os preços (Figma: dá para trocar a moeda).
 * Câmbio fixo e aproximado (dez/2026): o app não usa internet para isso.
 */
export const CURRENCIES = [
  // As mais usadas primeiro; depois em ordem alfabética do nome.
  { code: 'EUR', name: 'Euro', rate: 1 },
  { code: 'GBP', name: 'British pound', rate: 0.85 },
  { code: 'USD', name: 'US dollar', rate: 1.08 },
  { code: 'AUD', name: 'Australian dollar', rate: 1.65 },
  { code: 'BRL', name: 'Brazilian real', rate: 5.9 },
  { code: 'CAD', name: 'Canadian dollar', rate: 1.5 },
  { code: 'CZK', name: 'Czech koruna', rate: 25 },
  { code: 'DKK', name: 'Danish krone', rate: 7.46 },
  { code: 'HKD', name: 'Hong Kong dollar', rate: 8.4 },
  { code: 'HUF', name: 'Hungarian forint', rate: 400 },
  { code: 'ISK', name: 'Icelandic króna', rate: 150 },
  { code: 'INR', name: 'Indian rupee', rate: 92 },
  { code: 'JPY', name: 'Japanese yen', rate: 165 },
  { code: 'NOK', name: 'Norwegian krone', rate: 11.6 },
  { code: 'PLN', name: 'Polish złoty', rate: 4.25 },
  { code: 'RON', name: 'Romanian leu', rate: 5 },
  { code: 'SGD', name: 'Singapore dollar', rate: 1.45 },
  { code: 'KRW', name: 'South Korean won', rate: 1500 },
  { code: 'SEK', name: 'Swedish krona', rate: 11.2 },
  { code: 'CHF', name: 'Swiss franc', rate: 0.94 },
  { code: 'THB', name: 'Thai baht', rate: 37 },
  { code: 'TRY', name: 'Turkish lira', rate: 42 },
  { code: 'AED', name: 'UAE dirham', rate: 3.97 },
] as const

export type CurrencyCode = (typeof CURRENCIES)[number]['code']

export function formatPrice(eur: number, currency: CurrencyCode) {
  const { rate } = CURRENCIES.find((c) => c.code === currency)!
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: 0 }).format(
    Math.round(eur * rate),
  )
}

/**
 * Versão curta para o calendário: "€95", "¥143k".
 * Moeda com símbolo de 3 letras (AED, CHF, RON) mostra só o número, para caber no dia;
 * a moeda aparece embaixo do calendário e o leitor de tela ouve o preço completo.
 */
export function formatPriceShort(eur: number, currency: CurrencyCode) {
  const { rate } = CURRENCIES.find((c) => c.code === currency)!
  const value = Math.round(eur * rate)
  const parts = new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    // Símbolo curto ("Ft", "kr", "¥") para caber no quadradinho do dia.
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: value >= 1000 && value < 10000 ? 1 : 0,
    notation: value >= 1000 ? 'compact' : 'standard',
  }).formatToParts(value)
  const symbol = parts.find((p) => p.type === 'currency')?.value ?? ''
  return parts
    .filter((p) => p.type !== 'literal' && (symbol.length < 3 || p.type !== 'currency'))
    .map((p) => p.value)
    .join('')
}
