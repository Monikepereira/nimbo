/**
 * Símbolo + nome "nimbo" (Figtree 700, minúsculas), como no design system.
 * O SVG do app tem o quadro recortado rente ao desenho (viewBox 10 14 100 100),
 * para o símbolo ficar maior e alinhado ao meio com o nome.
 */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="./nimbo-mark.svg" alt="" width={size} height={size} className="relative top-[4px] block" />
      <span className="text-[26px] leading-none font-bold tracking-tight text-navy-700">nimbo</span>
    </span>
  )
}
