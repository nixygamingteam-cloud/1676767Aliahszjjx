import { createPortal } from 'react-dom'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Lang } from '../lib/content'
import { LEVELS } from '../lib/engine'
import { tr } from '../lib/i18n'
import { loginUrl, type LoginMethod } from '../lib/auth'
import { isVideoUrl } from '../lib/remote'
import { IconSpark, LevelIcon } from './icons'

export type Route = { n: string; id?: string; day?: number; from?: string }
export type Nav = { go: (r: Route) => void; back: () => void; tab: (n: string) => void; route: Route; openLevel: () => void; openUpgrade: () => void }
export const NavCtx = createContext<Nav>(null as unknown as Nav)
export const useNav = () => useContext(NavCtx)
export const LangCtx = createContext<Lang>('en')
export const useT = () => { const lang = useContext(LangCtx); return { lang, t: (k: string) => tr(lang, k) } }

export function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  const { t } = useT()
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [onClose])
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet glass" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div className="col" style={{ gap: 20 }}>{children}
          <button className="btn block" onClick={onClose}>{t('close')}</button></div>
      </div>
    </div>,
    document.body,
  )
}

export function BackBtn({ onClick }: { onClick: () => void }) {
  const { t } = useT()
  // The slot keeps the layout space; the button itself is fixed top-left and never moves with scrolling.
  return <span className="backslot"><button className="icon-btn backbtn" onClick={onClick} aria-label={t('back')}><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button></span>
}

export function LevelPill({ level }: { level: number }) {
  const { openLevel } = useNav()
  return <button className="levelpill" onClick={openLevel} aria-label={`Level ${LEVELS[level]}`}><LevelIcon level={level} size={22} /><span className="lp-t">{LEVELS[level]}</span></button>
}

export function Empty({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) {
  return <div className="glass card col" style={{ textAlign: 'center', alignItems: 'center' }}><h3>{title}</h3><p className="muted" style={{ margin: 0 }}>{text}</p><button className="btn primary" onClick={onAction}>{action}</button></div>
}

export function LockBadge() { return <span className="plus-pill" aria-label="Part of Plus"><IconSpark />Pro</span> }

/** Image, GIF or looping video background. */
/** Shows the poster first, loads the video only when near the screen, plays while visible and pauses off-screen. */
export function LazyVideo({ url, poster, className }: { url: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const v = ref.current; if (!v || typeof IntersectionObserver === 'undefined') { setNear(true); return }
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.isIntersecting) { setNear(true); void ref.current?.play().catch(() => undefined) } else ref.current?.pause()
      }
    }, { rootMargin: '200px 0px', threshold: 0.01 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  if (failed && poster) return <img className={className} src={poster} alt="" />
  return <video ref={ref} className={className} src={near ? url : undefined} poster={poster || undefined} muted loop playsInline autoPlay={near} preload={near ? 'auto' : 'none'} onError={() => setFailed(true)} />
}

export function Media({ url, className }: { url: string; className?: string }) {
  return isVideoUrl(url) ? <LazyVideo url={url} className={className} /> : <img className={className} src={url} alt="" loading="lazy" />
}

export function Thumb({ url, poster, label }: { url?: string; poster?: string; label: string }) {
  return <div className="thumb" aria-hidden>{url ? <LazyVideo url={url} poster={poster} /> : poster ? <img src={poster} alt="" loading="lazy" /> : label}</div>
}

export const fmtTime = (ms: number) => {
  const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor((ms % 1000) / 10)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`
}

export function AuthButtons({ to = '/', note, before }: { to?: string; note?: string; before?: () => void }) {
  const go = (m: LoginMethod) => { before?.(); location.href = loginUrl(to, m) }
  return (
    <div className="col" style={{ gap: 10 }}>
      <button className="btn block authbtn" onClick={() => go('google')}><svg aria-hidden width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>Continue with Google</button>
      <button className="btn block authbtn" onClick={() => go('email')}><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>Continue with Gmail / email</button>
      {note && <span className="muted" style={{ fontSize: 13 }}>{note}</span>}
    </div>
  )
}
