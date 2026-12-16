import { createServerFn } from '@tanstack/react-start'
import type { Remote } from './remote'
import type { Live, OrderRow } from './learn'

export const getSite = createServerFn({ method: 'GET' }).handler(async (): Promise<Remote> => {
  const { readSite } = await import('./db.server')
  return readSite()
})

export const adminPatch = createServerFn({ method: 'POST' }).validator((d: { patch: Record<string, any> }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session')
  const { patchSite } = await import('./db.server')
  await requireAdmin()
  await patchSite(data.patch)
  return { ok: true }
})

export const adminUsers = createServerFn({ method: 'GET' }).handler(async () => {
  const { requireAdmin } = await import('./session')
  const { users } = await import('./db.server')
  await requireAdmin()
  const docs = await users().orderBy('updated_at', 'desc').limit(500).list()
  const rows = docs.map((d) => ({ id: d.id, ...d.data.summary }))
  let premium: number | null = null
  try {
    const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/memberships?product_ids[]=${(await import('./config')).PREMIUM_PRODUCT_ID}&statuses[]=active&statuses[]=trialing&first=1&include_total_count=true`)
    if (r.ok) premium = ((await r.json()) as { page_info?: { total_count?: number } }).page_info?.total_count ?? null
  } catch { /* leave unknown */ }
  const week = Date.now() - 7 * 864e5
  const today = new Date().toISOString().slice(0, 10)
  return { rows, premium, total: rows.length, active7: rows.filter((r) => r.updatedAt > week).length, workoutsToday: rows.filter((r) => r.lastActive === today).length }
})

export const createUpload = createServerFn({ method: 'POST' }).validator((d: { filename: string }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session')
  await requireAdmin()
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/files`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ filename: data.filename, visibility: 'public' }) })
  if (!r.ok) throw new Error(`Could not start upload (${r.status})`)
  const f = (await r.json()) as { id: string; upload_url?: string; upload_headers?: Record<string, string> }
  return { id: f.id, uploadUrl: f.upload_url ?? '', headers: f.upload_headers ?? {} }
})

export const fileStatus = createServerFn({ method: 'GET' }).validator((d: { id: string }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session')
  await requireAdmin()
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/files/${encodeURIComponent(data.id)}`)
  if (!r.ok) throw new Error('File lookup failed')
  const f = (await r.json()) as { upload_status: string; url: string | null }
  return { status: f.upload_status, url: f.url }
})

export const pullState = createServerFn({ method: 'GET' }).handler(async () => {
  const { requireUser } = await import('./session')
  const { users } = await import('./db.server')
  const u = await requireUser()
  const d = await users().get(u.sub)
  return d ? { state: d.data.state, updatedAt: d.data.summary.updatedAt } : null
})

export const pushState = createServerFn({ method: 'POST' }).validator((d: { state: Record<string, any> }) => d).handler(async ({ data }) => {
  const { requireUser } = await import('./session')
  const { users } = await import('./db.server')
  const u = await requireUser()
  const s = data.state as { name?: string; email?: string; level?: number; xp?: number; streak?: number; workouts?: { date: string }[]; lastActiveDate?: string; updatedAt?: number }
  const doc = { state: data.state, summary: { name: String(s.name ?? ''), email: String(u.email ?? s.email ?? ''), level: Number(s.level ?? 0), xp: Number(s.xp ?? 0), streak: Number(s.streak ?? 0), workouts: s.workouts?.length ?? 0, lastActive: String(s.lastActiveDate ?? ''), updatedAt: Number(s.updatedAt ?? Date.now()) } }
  const c = users()
  if (await c.get(u.sub)) await c.set(u.sub, doc)
  else await c.insert(doc, { id: u.sub })
  return { ok: true }
})

async function whopPost(path: string, body: unknown, method = 'POST') {
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1${path}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`Whop ${path} failed (${r.status}): ${(await r.text()).slice(0, 200)}`)
  return (await r.json()) as { id: string }
}

/** Creates a real Whop product with a one-time price, then lists it in the app. */
export const adminCreateCourse = createServerFn({ method: 'POST' }).validator((d: { title: string; blurb: string; price: number; days: number; tagline: string; art: [string, string] }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session')
  const { patchSite, readSite } = await import('./db.server')
  const { COMPANY_ID } = await import('./config')
  await requireAdmin()
  if (!data.title.trim() || !(data.price >= 1) || !(data.days >= 1 && data.days <= 365)) throw new Error('Enter a title, a price of at least $1 and 1 to 365 days.')
  const product = await whopPost('/products', { account_id: COMPANY_ID, title: data.title.trim().slice(0, 80), description: data.blurb.slice(0, 1500), tax_category: 'prerecorded' })
  const plan = await whopPost('/variants', { account_id: COMPANY_ID, product_id: product.id, billing_type: 'one_time', initial_price: data.price, currency: 'usd', release_method: 'buy_now', visibility: 'visible', title: 'Full course' })
  const course = { id: `X${Date.now().toString(36)}`, title: data.title.trim(), blurb: data.blurb, price: data.price, days: data.days, tagline: data.tagline || `${data.days} days`, productId: product.id, planId: plan.id, art: data.art, start: 'Start' }
  const cur = await readSite()
  await patchSite({ custom: [...cur.custom, course] })
  return course
})

export const adminDeleteCourse = createServerFn({ method: 'POST' }).validator((d: { id: string }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session')
  const { patchSite, readSite } = await import('./db.server')
  await requireAdmin()
  const cur = await readSite()
  const c = cur.custom.find((x) => x.id === data.id)
  await patchSite({ custom: cur.custom.filter((x) => x.id !== data.id) })
  if (c) { try { await whopPost(`/products/${c.productId}`, { visibility: 'hidden' }, 'PATCH') } catch { /* product stays; it is already unlisted in the app */ } }
  return { ok: true }
})

/** Share of players at or above each rank, from stored player summaries. Returns null when there is no data yet. */
export const getRankStats = createServerFn({ method: 'GET' }).handler(async (): Promise<number[] | null> => {
  try {
    const { users } = await import('./db.server')
    const docs = await users().orderBy('updated_at', 'desc').limit(1000).list()
    const levels = docs.map((d) => Number(d.data.summary?.level ?? 0))
    if (levels.length < 20) return null
    return [0, 1, 2, 3, 4, 5].map((r) => Math.max(1, Math.round((levels.filter((l) => l >= r).length / levels.length) * 100)))
  } catch { return null }
})

export const adminLogin = createServerFn({ method: 'POST' }).validator((d: { password: string }) => d).handler(async ({ data }) => {
  const { setCookie } = await import('@tanstack/react-start/server')
  const { adminToken } = await import('./session')
  const real = process.env.ADMIN_PASSWORD ?? ''
  const a = String(data.password ?? ''); let diff = a.length ^ real.length
  for (let i = 0; i < Math.max(a.length, real.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (real.charCodeAt(i) || 0)
  if (!real || diff !== 0) { await new Promise((r) => setTimeout(r, 700)); return { ok: false as const } }
  setCookie('ap', await adminToken(), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
  return { ok: true as const }
})
export const adminLogout = createServerFn({ method: 'POST' }).handler(async () => {
  const { setCookie } = await import('@tanstack/react-start/server')
  setCookie('ap', '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 })
  return { ok: true }
})

// ---------------- My Needs shop ----------------
const num = (v: unknown): number => { const n = Number(typeof v === 'object' && v !== null ? (v as { amount?: unknown }).amount : v); return Number.isFinite(n) ? n : 0 }
const cur = (v: unknown, d = 'usd'): string => (typeof v === 'object' && v !== null && typeof (v as { currency?: unknown }).currency === 'string' ? (v as { currency: string }).currency : d)

/** Real price and availability, read from Whop on the server. The client never supplies prices. */
export const planLive = createServerFn({ method: 'POST' }).validator((d: { ids: string[] }) => d).handler(async ({ data }) => {
  const out: Record<string, Live> = {}
  await Promise.all(data.ids.filter((x) => /^plan_\w+$/.test(x)).slice(0, 40).map(async (id) => {
    try {
      const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/variants/${id}`)
      if (!r.ok) { out[id] = { ok: false, amount: 0, currency: 'usd', inStock: false }; return }
      const p = (await r.json()) as Record<string, unknown>
      const unlimited = p.unlimited_stock !== false
      const stock = typeof p.stock === 'number' ? p.stock : null
      const hidden = p.visibility === 'archived'
      out[id] = { ok: true, amount: num(p.initial_price), currency: cur(p.initial_price), inStock: !hidden && (unlimited || (stock ?? 0) > 0) }
    } catch { out[id] = { ok: false, amount: 0, currency: 'usd', inStock: false } }
  }))
  return out
})

function rowOf(p: Record<string, any>): OrderRow {
  const prod = (p.product ?? {}) as { id?: string; title?: string }
  return { id: String(p.id), status: String(p.status ?? 'unknown'), amount: num(p.total ?? p.usd_total ?? p.final_amount ?? p.amount), currency: String(p.currency ?? cur(p.total, 'usd')), createdAt: String(p.created_at ?? ''), productId: String(prod.id ?? p.product_id ?? ''), productTitle: String(prod.title ?? ''), tracking: String(p.tracking_status ?? 'unknown'), user: typeof p.user === 'object' && p.user ? String((p.user as { id?: string }).id ?? '') : undefined }
}
async function payments(query: string): Promise<OrderRow[]> {
  const { COMPANY_ID } = await import('./config')
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/payments?account_id=${COMPANY_ID}&${query}`)
  if (!r.ok) throw new Error(`Payments lookup failed (${r.status})`)
  const j = (await r.json()) as { data?: Record<string, any>[] }
  return (j.data ?? []).map(rowOf)
}

/** The signed-in person's own purchases of store products. */
export const myOrders = createServerFn({ method: 'GET' }).handler(async (): Promise<OrderRow[]> => {
  const { requireUser } = await import('./session'); const { readSite } = await import('./db.server')
  const u = await requireUser(); const site = await readSite()
  const ids = new Set(Object.values(site.products).map((p) => p.productId).filter(Boolean))
  return (await payments(`user_id=${encodeURIComponent(u.sub)}&first=50`)).filter((o) => ids.has(o.productId))
})

/** Only a payment Whop reports as paid counts. Visiting the return URL proves nothing. */
export const verifyOrder = createServerFn({ method: 'POST' }).validator((d: { productId: string }) => d).handler(async ({ data }) => {
  const { requireUser } = await import('./session')
  const u = await requireUser()
  const rows = (await payments(`user_id=${encodeURIComponent(u.sub)}&product_id=${encodeURIComponent(data.productId)}&first=5`)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const latest = rows[0] ?? null
  return { verified: !!latest && latest.status === 'paid', order: latest }
})

export const adminOrders = createServerFn({ method: 'GET' }).handler(async (): Promise<OrderRow[]> => {
  const { requireAdmin } = await import('./session'); const { readSite } = await import('./db.server')
  await requireAdmin(); const site = await readSite()
  const ids = new Set(Object.values(site.products).map((p) => p.productId).filter(Boolean))
  return (await payments('first=100')).filter((o) => ids.has(o.productId))
})

/** Creates the real Whop product and one-time price behind a store product. Physical items collect a shipping address at checkout. */
export const adminCreateProduct = createServerFn({ method: 'POST' }).validator((d: { title: string; description: string; price: number; physical: boolean }) => d).handler(async ({ data }) => {
  const { requireAdmin } = await import('./session'); const { COMPANY_ID } = await import('./config')
  await requireAdmin()
  if (!data.title.trim() || !(data.price >= 1)) throw new Error('Enter a title and a price of at least 1.00.')
  const product = await whopPost('/products', { account_id: COMPANY_ID, title: data.title.trim().slice(0, 80), description: data.description.slice(0, 1500), tax_category: data.physical ? 'physical' : 'downloads', collect_shipping_address: data.physical })
  const plan = await whopPost('/variants', { account_id: COMPANY_ID, product_id: product.id, billing_type: 'one_time', initial_price: data.price, currency: 'usd', release_method: 'buy_now', visibility: 'visible', title: 'Standard' })
  return { productId: product.id, planId: plan.id }
})

/** Creates the Whop product and one-time plan for seed shop products that are not linked yet, in batches of 8 to stay under request limits. */
export const seedShopProducts = createServerFn({ method: 'POST' }).handler(async () => {
  const { requireAdmin } = await import('./session'); const { COMPANY_ID } = await import('./config')
  const { patchSite, readSite } = await import('./db.server'); const { SEED_PRODUCTS } = await import('./learn')
  await requireAdmin()
  const site = await readSite()
  const todo = SEED_PRODUCTS.filter((s) => !(site.products?.[s.id]?.planId))
  const batch = todo.slice(0, 8); let created = 0; const failed: string[] = []
  for (const s of batch) {
    try {
      const physical = s.kind === 'physical'
      const product = await whopPost('/products', { account_id: COMPANY_ID, title: s.name.slice(0, 80), description: s.description.slice(0, 1500), tax_category: physical ? 'physical' : 'downloads', collect_shipping_address: physical })
      const plan = await whopPost('/variants', { account_id: COMPANY_ID, product_id: product.id, billing_type: 'one_time', initial_price: s.price, currency: 'usd', release_method: 'buy_now', visibility: 'visible', title: 'Standard' })
      await patchSite({ products: { [s.id]: { id: s.id, productId: product.id, planId: plan.id, status: 'published', updatedAt: Date.now() } } })
      created++
    } catch { failed.push(s.name) }
  }
  return { created, failed, remaining: Math.max(0, todo.length - created - failed.length) }
})
