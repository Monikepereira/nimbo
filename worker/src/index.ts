import { checkRequest, geminiBody, parseGemini, type ChatRequest } from './logic.ts'

export interface Env {
  GEMINI_API_KEY?: string
  GEMINI_MODEL: string
  ALLOWED_ORIGINS: string
}

/**
 * Nimbo Assistant: recebe a conversa do app, pergunta ao Gemini e devolve a resposta.
 * Se o Gemini falhar ou o limite do dia acabar, responde 503 e o app usa a versão por regras.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    const cors: Record<string, string> = allowed.includes(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
      : {}
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors } })

    const { pathname } = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (pathname === '/health') return json({ ok: true, ready: !!env.GEMINI_API_KEY, model: env.GEMINI_MODEL })
    if (pathname !== '/chat' || request.method !== 'POST') return json({ error: 'Not found' }, 404)
    if (!allowed.includes(origin)) return json({ error: 'Not allowed' }, 403)
    if (!env.GEMINI_API_KEY) return json({ error: 'unavailable' }, 503)

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return json({ error: 'Invalid request' }, 400)
    }
    const problem = checkRequest(body)
    if (problem) return json({ error: problem }, 400)

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`
    let res: Response
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify(geminiBody(body as ChatRequest)),
      })
    } catch {
      return json({ error: 'unavailable' }, 503)
    }
    if (res.status === 429) return json({ error: 'limit' }, 503)
    if (!res.ok) return json({ error: 'unavailable' }, 503)

    const reply = parseGemini(await res.json())
    return reply ? json(reply) : json({ error: 'unavailable' }, 503)
  },
}
