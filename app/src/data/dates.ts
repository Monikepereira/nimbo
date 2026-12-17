/** Datas como texto "AAAA-MM-DD", sempre no dia local (sem fuso). */
export type IsoDate = string

const pad = (n: number) => String(n).padStart(2, '0')
export const toIso = (d: Date): IsoDate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromIso = (s: IsoDate) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const todayIso = () => toIso(new Date())
export const addDays = (s: IsoDate, n: number) => {
  const d = fromIso(s)
  d.setDate(d.getDate() + n)
  return toIso(d)
}
export const daysBetween = (a: IsoDate, b: IsoDate) => Math.round((fromIso(b).getTime() - fromIso(a).getTime()) / 86_400_000)

/** Dá para reservar até 330 dias à frente (como as companhias de verdade). */
export const BOOKING_WINDOW_DAYS = 330

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', opts)
const weekday = fmt({ weekday: 'short' })
const month = fmt({ month: 'short' })
const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const monthTitle = (year: number, monthIndex: number) =>
  fmt({ month: 'long', year: 'numeric' }).format(new Date(year, monthIndex, 1))

/** "Fri 13 Nov" */
export const shortDate = (s: IsoDate) => {
  const d = fromIso(s)
  return `${weekday.format(d)} ${d.getDate()} ${month.format(d)}`
}
/** "Friday 13 November 2026" (para leitor de tela) */
export const spokenDate = (s: IsoDate) => longDay.format(fromIso(s))

/** "Fri 13 – Sun 15 Nov", ou "Fri 30 Oct – Sun 1 Nov" se o mês muda. */
export function rangeLabel(a: IsoDate, b: IsoDate) {
  const da = fromIso(a)
  const db = fromIso(b)
  const sameMonth = da.getMonth() === db.getMonth() && da.getFullYear() === db.getFullYear()
  const left = sameMonth ? `${weekday.format(da)} ${da.getDate()}` : shortDate(a)
  return `${left} – ${shortDate(b)}`
}

/** Semanas do mês começando na segunda (null = espaço vazio). */
export function monthGrid(year: number, monthIndex: number): (IsoDate | null)[] {
  const first = new Date(year, monthIndex, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const cells: (IsoDate | null)[] = Array(lead).fill(null)
  for (let d = 1; d <= days; d++) cells.push(toIso(new Date(year, monthIndex, d)))
  return cells
}
