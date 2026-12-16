import { useEffect, useRef, useState } from 'react'
import '../styles/onboarding.css'
import { loginUrl, type LoginMethod } from '../lib/auth'
import { setState, useStore } from '../lib/store'

const NAMES: Record<LoginMethod, string> = { google: 'Google', email: 'email' }
const GoogleLogo = ({ s = 22 }: { s?: number }) => <svg aria-hidden width={s} height={s} viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
const MailIcon = ({ s = 22 }: { s?: number }) => <svg aria-hidden width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>

/**
 * Sign-in screen. Never collects passwords: both methods hand off to Whop OAuth.
 * `before` runs right before the redirect (the onboarding uses it to persist the onboarded flag).
 * `onGuest` is called for "Continue as guest". `onBack` shows a back circle when given.
 */
export function Login({ onGuest, before, onBack, to = '/' }: { onGuest: () => void; before?: () => void; onBack?: () => void; to?: string }) {
  const s = useStore()
  const site = s.remote.settings
  const [busy, setBusy] = useState<LoginMethod | null>(null)
  const [slow, setSlow] = useState(false)
  const timers = useRef<number[]>([])
  const started = useRef(false)
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = [] }
  useEffect(() => {
    const show = (e: PageTransitionEvent) => { if (e.persisted) { started.current = false; clear(); setBusy(null) } }
    window.addEventListener('pageshow', show)
    return () => { window.removeEventListener('pageshow', show); clear() }
  }, [])
  const start = (m: LoginMethod) => {
    if (started.current) return
    started.current = true; setSlow(false); setBusy(m)
    before?.()
    timers.current.push(window.setTimeout(() => { location.href = loginUrl(to, m) }, 500))
    timers.current.push(window.setTimeout(() => { setSlow(true) }, 9000))
  }
  const cancel = () => { started.current = false; clear(); setBusy(null); setSlow(false) }
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
  return (
    <div className="lg2" role="main">
      <i className="lg2-c a" /><i className="lg2-c b" /><i className="lg2-c c" />
      {onBack && <button className="lg2-round back" onClick={onBack} aria-label="Back"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button>}
      <button className="lg2-round theme" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setState({ theme: dark ? 'light' : 'dark' })}>
        {dark
          ? <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          : <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" /></svg>}
      </button>
      <div className="lg2-inner">
        <div className="lg2-logo"><img src={site.logoUrl || '/icon.png'} alt="" /></div>
        <h1 className="lg2-h">One Last Step! 👀</h1>
        <p className="lg2-sub">SIGN IN SO YOUR PLAN FOLLOWS YOU</p>
        <div className="lg2-field"><MailIcon s={20} /><span>Email</span></div>
        <p className="lg2-note">We'll email you a sign-in code through Whop</p>
        <button className="lg2-go" onClick={() => start('email')}><span>Continue with email</span><i aria-hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></i></button>
        <div className="lg2-or"><i /><span>OR CONTINUE WITH</span><i /></div>
        <div className="lg2-icons">
          <button className="lg2-sq" onClick={() => start('google')} aria-label="Continue with Google"><GoogleLogo /></button>
          <button className="lg2-sq" onClick={() => start('email')} aria-label="Continue with email"><MailIcon /></button>
        </div>
        <button className="lg2-guest" onClick={onGuest}>Continue as guest</button>
        <p className="lg2-tag">PLAY . COMPETE . GROW TOGETHER</p>
      </div>
      {busy && (
        <div className="lg2-load" role="status" aria-live="polite">
          <div className="lg2-spin"><i /><i /><i />{busy === 'google' ? <GoogleLogo s={34} /> : <MailIcon s={32} />}</div>
          <h2>Connecting to {NAMES[busy]}...</h2>
          <p>{slow ? 'This is taking a while.' : 'One moment, almost there.'}</p>
          {slow && <button className="lg2-guest" style={{ maxWidth: 220 }} onClick={cancel}>Cancel</button>}
        </div>
      )}
    </div>
  )
}
