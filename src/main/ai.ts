import type { AiExtractResult, FieldDef } from '../shared/types'
import { readConfig } from './vault'

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'

function buildPrompt(text: string, fields: FieldDef[]): string {
  const fieldList = fields.map((f) => `- ${f.key} (${f.label})`).join('\n')
  // Trim very long PDFs to keep the request reasonable.
  const clipped = text.length > 60000 ? text.slice(0, 60000) : text
  return (
    'You extract structured data from a document.\n' +
    'Return ONLY a JSON object that maps each field key to the value you find ' +
    'in the document. Use an empty string "" when a field is not present. ' +
    'Do not add keys that are not listed. Do not include any commentary, ' +
    'markdown, or code fences.\n\n' +
    `Fields to fill:\n${fieldList}\n\n` +
    `Document text:\n"""\n${clipped}\n"""`
  )
}

/** Pull a JSON object out of a model reply, tolerating stray prose/fences. */
function parseJsonObject(raw: string, fields: FieldDef[]): Record<string, string> {
  let s = raw.trim()
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) s = fence[1].trim()
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start !== -1 && end !== -1 && end > start) s = s.slice(start, end + 1)

  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(s)
  } catch {
    throw new Error('AI_BAD_JSON')
  }

  const out: Record<string, string> = {}
  for (const f of fields) {
    const v = parsed[f.key]
    out[f.key] = v == null ? '' : String(v)
  }
  return out
}

async function extractViaAnthropic(
  text: string,
  fields: FieldDef[],
  model: string,
  apiKey: string
): Promise<Record<string, string>> {
  if (!apiKey) throw new Error('AI_NO_KEY')
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: buildPrompt(text, fields) }]
    })
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    if (res.status === 401) throw new Error('AI_BAD_KEY')
    throw new Error(`AI_HTTP_${res.status}:${body.slice(0, 300)}`)
  }
  const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> }
  const textOut = (data.content ?? [])
    .filter((b) => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text as string)
    .join('\n')
  return parseJsonObject(textOut, fields)
}

async function extractViaOllama(
  text: string,
  fields: FieldDef[],
  url: string,
  model: string
): Promise<Record<string, string>> {
  const res = await fetch(`${url.replace(/\/$/, '')}/api/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      prompt: buildPrompt(text, fields),
      stream: false,
      format: 'json'
    })
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`AI_LOCAL_HTTP_${res.status}:${body.slice(0, 300)}`)
  }
  const data = (await res.json()) as { response?: string }
  return parseJsonObject(data.response ?? '', fields)
}

export async function aiExtract(text: string, fields: FieldDef[]): Promise<AiExtractResult> {
  const config = await readConfig()
  const ai = config.ai
  if (ai.provider === 'off') throw new Error('AI_OFF')
  if (!text.trim()) throw new Error('AI_EMPTY_TEXT')

  let values: Record<string, string>
  if (ai.provider === 'api') {
    values = await extractViaAnthropic(text, fields, ai.model, ai.apiKey)
  } else {
    values = await extractViaOllama(text, fields, ai.localUrl, ai.localModel)
  }
  return { values }
}
