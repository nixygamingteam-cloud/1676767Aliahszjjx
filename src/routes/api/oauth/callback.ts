import { createFileRoute } from '@tanstack/react-router'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import { writeSession } from '../../../lib/session'

export const Route = createFileRoute('/api/oauth/callback')({
  server: { handlers: { GET: async ({ request }) => {
    const url = new URL(request.url)
    const code = url.searchParams.get('code'), state = url.searchParams.get('state')
    const verifier = getCookie('oauth_verifier'), expected = getCookie('oauth_state'), back = getCookie('oauth_return') ?? '/'
    for (const n of ['oauth_verifier', 'oauth_state', 'oauth_nonce', 'oauth_return']) setCookie(n, '', { path: '/', maxAge: 0 })
    const fail = new Response(null, { status: 302, headers: { Location: '/?error=auth_failed' } })
    if (!code || !state || !verifier || state !== expected) return fail
    const r = await fetch(`${process.env.WHOP_API_ORIGIN}/oauth/token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: process.env.APP_ID!, code, code_verifier: verifier, redirect_uri: `${url.origin}/api/oauth/callback` }),
    })
    if (!r.ok) { console.error('[oauth] token exchange failed', r.status); return fail }
    writeSession((await r.json()) as { access_token: string; refresh_token: string; expires_in: number })
    return new Response(null, { status: 302, headers: { Location: back } })
  } } },
})
