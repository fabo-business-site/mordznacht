/**
 * Airtable HTTP-Client.
 *
 * - Verwendet fetch statt das airtable npm-Package → edge-kompatibel wo
 *   möglich, weniger Dependencies, vollständige Kontrolle über Retry/Timing
 * - Exponentielles Backoff bei 429 (Rate Limit) und 5xx
 * - Saubere Fehler-Objekte mit Status-Code für Callsites
 * - Alle Methoden nehmen TabellenIDs (nicht Namen) entgegen
 *
 * Referenziert aus server-seitigem Code (API-Routes, Server Components,
 * Server Actions). NICHT in Client-Components importieren — der Token darf
 * das Browser-Bundle nicht erreichen.
 */

const BASE_URL = 'https://api.airtable.com/v0'

function env(name: string): string {
  const v = process.env[name]
  if (!v) {
    throw new Error(`[airtable] Umgebungsvariable ${name} fehlt.`)
  }
  return v
}

export class AirtableError extends Error {
  status: number
  body: unknown
  constructor(status: number, body: unknown, message: string) {
    super(message)
    this.name = 'AirtableError'
    this.status = status
    this.body = body
  }
}

type RequestInitExt = RequestInit & { retries?: number }

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Interner HTTP-Client mit Retry + exponentiellem Backoff.
 * Versucht maximal 4× bei 429/503, danach wirft er AirtableError.
 */
async function request<T>(
  method: string,
  path: string,
  init: RequestInitExt = {},
): Promise<T> {
  const apiKey = env('AIRTABLE_API_KEY')
  const maxRetries = init.retries ?? 3
  let attempt = 0
  let lastError: unknown

  while (attempt <= maxRetries) {
    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        ...init,
        method,
        headers: {
          ...(init.headers ?? {}),
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      })

      if (res.status === 429 || res.status >= 500) {
        attempt++
        const retryAfter = Number(res.headers.get('Retry-After'))
        const wait = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 250 * Math.pow(2, attempt)
        lastError = new AirtableError(res.status, null, `HTTP ${res.status}`)
        if (attempt > maxRetries) break
        await sleep(wait)
        continue
      }

      const text = await res.text()
      const body = text ? JSON.parse(text) : null

      if (!res.ok) {
        throw new AirtableError(
          res.status,
          body,
          `Airtable ${method} ${path} → ${res.status}: ${
            typeof body === 'object' && body && 'error' in body
              ? JSON.stringify(body.error)
              : text
          }`,
        )
      }
      return body as T
    } catch (error) {
      if (error instanceof AirtableError) throw error
      attempt++
      lastError = error
      if (attempt > maxRetries) break
      await sleep(250 * Math.pow(2, attempt))
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('[airtable] Request fehlgeschlagen')
}

// --- Record-Typ ---

export type AirtableRecord<F = Record<string, unknown>> = {
  id: string
  createdTime: string
  fields: F
}

type ListResponse<F> = {
  records: AirtableRecord<F>[]
  offset?: string
}

export type ListOptions = {
  /** Airtable-Formel, z.B. '{Email} = "max@example.com"' */
  filterByFormula?: string
  /** Feld-Namen die zurückkommen sollen — reduziert Payload */
  fields?: string[]
  /** Sortierung, z.B. [{field: "Datum", direction: "asc"}] */
  sort?: { field: string; direction?: 'asc' | 'desc' }[]
  /** Maximal zurückzugebende Records */
  maxRecords?: number
  /** Seitengrösse, default 100 */
  pageSize?: number
  /** Benannte View aus Airtable */
  view?: string
}

function buildQuery(opts: ListOptions = {}): string {
  const params = new URLSearchParams()
  if (opts.filterByFormula)
    params.set('filterByFormula', opts.filterByFormula)
  if (opts.maxRecords !== undefined)
    params.set('maxRecords', String(opts.maxRecords))
  if (opts.pageSize !== undefined)
    params.set('pageSize', String(opts.pageSize))
  if (opts.view) params.set('view', opts.view)
  if (opts.fields) {
    for (const f of opts.fields) params.append('fields[]', f)
  }
  if (opts.sort) {
    opts.sort.forEach((s, i) => {
      params.set(`sort[${i}][field]`, s.field)
      if (s.direction) params.set(`sort[${i}][direction]`, s.direction)
    })
  }
  const q = params.toString()
  return q ? `?${q}` : ''
}

function baseId(): string {
  return env('AIRTABLE_BASE_ID')
}

// --- Öffentliche Operationen ---

/**
 * Liste alle Records einer Tabelle (paginiert durch alle Seiten).
 */
export async function listAll<F>(
  tableId: string,
  opts: ListOptions = {},
): Promise<AirtableRecord<F>[]> {
  const results: AirtableRecord<F>[] = []
  let offset: string | undefined
  do {
    const qs = buildQuery({ ...opts })
    const path = `/${baseId()}/${tableId}${qs}${
      offset ? `${qs ? '&' : '?'}offset=${offset}` : ''
    }`
    const data = await request<ListResponse<F>>('GET', path)
    results.push(...data.records)
    offset = data.offset
    if (opts.maxRecords && results.length >= opts.maxRecords) break
  } while (offset)
  return opts.maxRecords ? results.slice(0, opts.maxRecords) : results
}

/**
 * Holt EINEN Record per Formel. Gibt null zurück wenn nichts gefunden.
 */
export async function findOne<F>(
  tableId: string,
  filterByFormula: string,
  fields?: string[],
): Promise<AirtableRecord<F> | null> {
  const records = await listAll<F>(tableId, {
    filterByFormula,
    maxRecords: 1,
    fields,
  })
  return records[0] ?? null
}

/**
 * Holt einen Record per Airtable-Record-ID.
 */
export async function getById<F>(
  tableId: string,
  recordId: string,
): Promise<AirtableRecord<F> | null> {
  try {
    const data = await request<AirtableRecord<F>>(
      'GET',
      `/${baseId()}/${tableId}/${recordId}`,
    )
    return data
  } catch (error) {
    if (error instanceof AirtableError && error.status === 404) return null
    throw error
  }
}

/**
 * Legt einen neuen Record an.
 */
export async function createOne<F>(
  tableId: string,
  fields: Partial<F>,
): Promise<AirtableRecord<F>> {
  const data = await request<AirtableRecord<F>>(
    'POST',
    `/${baseId()}/${tableId}`,
    { body: JSON.stringify({ fields }) },
  )
  return data
}

/**
 * Legt mehrere Records an (bis zu 10 pro Aufruf). Airtable-Limit.
 */
export async function createMany<F>(
  tableId: string,
  records: Partial<F>[],
): Promise<AirtableRecord<F>[]> {
  const results: AirtableRecord<F>[] = []
  for (let i = 0; i < records.length; i += 10) {
    const batch = records.slice(i, i + 10)
    const data = await request<{ records: AirtableRecord<F>[] }>(
      'POST',
      `/${baseId()}/${tableId}`,
      { body: JSON.stringify({ records: batch.map((fields) => ({ fields })) }) },
    )
    results.push(...data.records)
  }
  return results
}

/**
 * Aktualisiert einzelne Felder eines Records (PATCH — andere Felder bleiben).
 */
export async function updateOne<F>(
  tableId: string,
  recordId: string,
  fields: Partial<F>,
): Promise<AirtableRecord<F>> {
  const data = await request<AirtableRecord<F>>(
    'PATCH',
    `/${baseId()}/${tableId}/${recordId}`,
    { body: JSON.stringify({ fields }) },
  )
  return data
}

/**
 * Löscht einen Record.
 */
export async function deleteOne(
  tableId: string,
  recordId: string,
): Promise<{ deleted: boolean; id: string }> {
  return request('DELETE', `/${baseId()}/${tableId}/${recordId}`)
}

/**
 * Erzeugt eine sichere Filterformel: Feldgleichheit mit escaptem String.
 * Beispiel: eq('Email', 'max@example.com') → '{Email} = "max@example.com"'
 */
export function eq(field: string, value: string): string {
  const escaped = value.replace(/"/g, '\\"')
  return `{${field}} = "${escaped}"`
}
