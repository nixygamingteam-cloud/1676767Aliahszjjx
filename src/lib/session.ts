import { getCookie, setCookie } from '@tanstack/react-start/server'
import { PLAN_YEARLY, PREMIUM_PRODUCT_ID, PRO_TEST_EMAILS } from './config'
import { PROGRAMS } from './content'

const COOKIE = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const
type Token = { access_token: string; refresh_token: string; expires_in: number }

export function writeSession(token: Token) {
  setCookie('wa', token.access_token, { ...COOKIE, maxAge: token.expires_in })
  setCookie('wr', token.refresh_token, { ...COOKIE, maxAge: 60 * 60 * 24 * 30 })
}
export function clearSession() { for (const n of ['wa', 'wr']) setCookie(n, '', { ...COOKIE, maxAge: 0 }) }

type UserInfo = { sub: string; name?: string; preferred_username?: string; picture?: string; email?: string }

export async function refreshAccessToken(): Promise<string | null> {
  const rt = getCookie('wr')
  if (!rt) return null
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/oauth/token`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: process.env.APP_ID!, refresh_token: rt }),
  })
  if (!r.ok) return null
  const t = (await r.json()) as Token
  writeSession(t)
  return t.access_token
}
async function userinfo(at: string): Promise<UserInfo | null> {
  const r = await fetch(`${process.env.WHOP_API_ORIGIN}/oauth/userinfo`, { headers: { Authorization: `Bearer ${at}`, 'x-whop-inject-key': 'none' } })
  return r.ok ? ((await r.json()) as UserInfo) : null
}
export async function currentUser(): Promise<UserInfo | null> {
  let at = getCookie('wa')
  if (!at) at = (await refreshAccessToken()) ?? undefined
  if (!at) return null
  const p = await userinfo(at)
  if (p) return p
  const again = await refreshAccessToken()
  return again ? userinfo(again) : null
}
async function accessLevel(userId: string, resourceId: string) {
  try {
    const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/users/${userId}/access/${resourceId}`)
    if (!r.ok) return { has_access: false, access_level: 'no_access' }
    return (await r.json()) as { has_access: boolean; access_level: string }
  } catch { return { has_access: false, access_level: 'no_access' } }
}
async function sha256(text: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
export async function adminToken() { return sha256(`pb-admin|${process.env.ADMIN_PASSWORD ?? ''}|${process.env.ADMIN_COOKIE_SECRET ?? ''}`) }
export async function passwordAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false
  const c = getCookie('ap')
  return !!c && c === (await adminToken())
}
/** True when the person's active Pro membership is on the yearly plan. */
async function onYearlyPlan(userId: string) {
  try {
    const r = await fetch(`${process.env.WHOP_API_ORIGIN}/api/v1/memberships?product_ids[]=${PREMIUM_PRODUCT_ID}&user_ids[]=${encodeURIComponent(userId)}&statuses[]=active&statuses[]=trialing&first=20`)
    return r.ok && (await r.text()).includes(PLAN_YEARLY)
  } catch { return false }
}
export async function authState() {
  const user = await currentUser()
  const pa = await passwordAdmin()
  if (!user) return { signedIn: false as const, isPremium: false, isAdmin: pa, owned: [] as string[], id: '', name: '', email: '' }
  const { readSite } = await import('./db.server')
  const courses = [...PROGRAMS.filter((p) => p.course).map((p) => p.course!.productId), ...(await readSite().catch(() => ({ custom: [] as { productId: string }[] }))).custom.map((c) => c.productId)]
  const [prod, ...own] = await Promise.all([accessLevel(user.sub, PREMIUM_PRODUCT_ID), ...courses.map((c) => accessLevel(user.sub, c))])
  const tester = !!user.email && PRO_TEST_EMAILS.includes(user.email.toLowerCase())
  const isPremium = prod.has_access || tester
  // The yearly Pro plan includes every VIP course.
  const yearly = tester || (prod.has_access && (await onYearlyPlan(user.sub)))
  const owned = yearly ? courses : courses.filter((_, i) => own[i].has_access)
  return { signedIn: true as const, isPremium, owned, isAdmin: pa, id: user.sub, name: user.name ?? user.preferred_username ?? '', email: user.email ?? '' }
}

export async function requireAdmin() {
  if (!(await passwordAdmin())) throw new Error('forbidden')
  return true
}
export async function requireUser() {
  const u = await currentUser()
  if (!u) throw new Error('unauthorized')
  return u
}
