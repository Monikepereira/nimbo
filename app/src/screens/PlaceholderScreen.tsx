/** Tela provisória das abas que ainda vão ser construídas. */
export function PlaceholderScreen({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="m-0 text-h1 font-bold text-navy-700">{title}</h1>
      <p className="m-0 text-ink-muted">{text}</p>
    </section>
  )
}
