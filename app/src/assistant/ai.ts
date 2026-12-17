/**
 * Ligação com o Nimbo Assistant de verdade (Gemini), pelo servidor na Cloudflare.
 * A chave do Gemini fica só no servidor. Se ele não responder, o app usa a versão por regras.
 */
export const ASSISTANT_URL = 'https://nimbo-assistant.monikepereira.workers.dev'
/** O servidor aceita até 12 falas por conversa. */
export const MAX_TURNS = 12

export type Turn = { role: 'user' | 'assistant'; text: string }
/** month: mês da viagem que a pessoa disse (1 a 12), ou null. */
export type AiReply = { reply: string; destinationIds: string[]; followUps: string[]; month: number | null }

/** from: cidade de partida (ex.: "Lisbon, Portugal"), para a IA não sugerir a própria cidade. */
export async function askAssistant(messages: Turn[], from: string | null = null, timeoutMs = 20000): Promise<AiReply | null> {
  try {
    const res = await fetch(`${ASSISTANT_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, from }),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<AiReply>
    if (typeof data.reply !== 'string' || !Array.isArray(data.destinationIds) || !Array.isArray(data.followUps)) return null
    const travelMonth = typeof data.month === 'number' && data.month >= 1 && data.month <= 12 ? data.month : null
    return { reply: data.reply, destinationIds: data.destinationIds, followUps: data.followUps, month: travelMonth }
  } catch {
    return null
  }
}
