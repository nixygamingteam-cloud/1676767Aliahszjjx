import { createFileRoute } from '@tanstack/react-router'
import { setCookie } from '@tanstack/react-start/server'

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const rand = () => b64(crypto.getRandomValues(new Uint8Array(32)))

export const Route = createFileRoute('/api/oauth/login')({
  server: { handlers: { GET: async ({ request }) => {
    const url = new URL(request.url)
    const verifier = rand(), state = rand(), nonce = rand()
    const short = { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 } as const
    const wanted = url.searchParams.get('redirect_to') ?? '/'
    setCookie('oauth_return', /^\/(?![/\\])/.test(wanted) ? wanted : '/', short)
    setCookie('oauth_verifier', verifier, short)
    setCookie('oauth_state', state, short)
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    const params = new URLSearchParams({ response_type: 'code', client_id: process.env.APP_ID!, redirect_uri: `${url.origin}/api/oauth/callback`, scope: 'openid profile email', state, nonce, code_challenge: b64(new Uint8Array(digest)), code_challenge_method: 'S256' })
    const method = url.searchParams.get('method')
    if (method === 'google' || method === 'email') { params.set('provider', method) }
    return new Response(null, { status: 302, headers: { Location: `https://api.whop.com/oauth/authorize?${params}` } })
  } } },
})
