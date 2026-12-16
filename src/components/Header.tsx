import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'
import { IconFlame, IconUp, IconUser, Monogram } from './icons'
import { useNav } from './ui'

const DURATION = 650 // ms for a full morph
const COLLAPSE_AT = 64 // scrollY that collapses the header
const EXPAND_AT = 20 // scrollY that expands it again (hysteresis)
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Home header. One progress value t (0 = full header, 1 = single glass circle) is animated toward its target with rAF,
 * so a direction change continues from the current state. Streak and the PRO capsule travel into the circle at the left.
 */
export function HomeHeader() {
  const s = useStore(); const nav = useNav()
  const root = useRef<HTMLElement>(null)
  const logo = useRef<HTMLButtonElement>(null)
  const streak = useRef<HTMLSpanElement>(null)
  const cap = useRef<HTMLSpanElement>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [rip, setRip] = useState(0)
  const m = useRef({ t: 0, target: 0, guard: false, raf: 0, last: 0, geo: { sx: 0, sy: 0, cx: 0, cy: 0 }, scrollRaf: 0, guardTimer: 0, reduce: false })
  const colRef = useRef(false)

  useEffect(() => {
    const st = m.current; const el = root.current!
    st.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paint = () => {
      const t = st.t
      el.style.setProperty('--m', String(smooth(clamp(t * 1.15))))
      el.style.setProperty('--ms', String(smooth(clamp(t / 0.8))))
      el.style.setProperty('--mc', String(smooth(clamp((t - 0.2) / 0.8))))
    }
    const measure = () => {
      if (st.t > 0.001 || !logo.current) return
      const c = logo.current.getBoundingClientRect(); const cx = c.left + c.width / 2, cy = c.top + c.height / 2
      const d = (n: HTMLElement | null) => { if (!n) return [0, 0]; const r = n.getBoundingClientRect(); return [cx - (r.left + r.width / 2), cy - (r.top + r.height / 2)] }
      const [sx, sy] = d(streak.current); const [px, py] = d(cap.current)
      st.geo = { sx, sy, cx: px, cy: py }
      el.style.setProperty('--dxs', `${sx}px`); el.style.setProperty('--dys', `${sy}px`)
      el.style.setProperty('--dxc', `${px}px`); el.style.setProperty('--dyc', `${py}px`)
    }
    const tick = (now: number) => {
      const dt = Math.min(48, now - st.last); st.last = now
      const dir = st.target > st.t ? 1 : -1
      st.t = clamp(st.t + (dir * dt) / DURATION)
      if ((dir > 0 && st.t >= st.target) || (dir < 0 && st.t <= st.target)) st.t = st.target
      paint()
      if (st.t !== st.target) st.raf = requestAnimationFrame(tick); else { st.raf = 0; if (st.t === 0) measure() }
    }
    const setTarget = (v: 0 | 1) => {
      if (st.target === v && (st.raf || st.t === v)) return
      st.target = v; colRef.current = v === 1; setCollapsed(v === 1)
      if (st.reduce) { st.t = v; paint(); if (v === 0) measure(); return }
      if (!st.raf) { st.last = performance.now(); st.raf = requestAnimationFrame(tick) }
    }
    const endGuard = () => { st.guard = false; window.clearTimeout(st.guardTimer) }
    const onScroll = () => {
      if (st.scrollRaf) return
      st.scrollRaf = requestAnimationFrame(() => {
        st.scrollRaf = 0
        const y = Math.max(0, window.scrollY)
        if (st.guard) { if (y <= 1) { endGuard(); setTarget(0) } return }
        if (st.target === 0 && y > COLLAPSE_AT) setTarget(1)
        else if (st.target === 1 && y < EXPAND_AT) setTarget(0)
      })
    }
    ;(el as unknown as { __backToTop: () => void }).__backToTop = () => {
      st.guard = true; window.clearTimeout(st.guardTimer)
      st.guardTimer = window.setTimeout(() => { endGuard(); if (window.scrollY <= 4) setTarget(0) }, 1600)
      window.scrollTo({ top: 0, behavior: st.reduce ? 'auto' : 'smooth' })
      if (window.scrollY <= 1) { endGuard(); setTarget(0) }
    }
    const cancel = () => { if (st.guard) endGuard() }
    measure(); paint(); onScroll()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el); if (streak.current) ro?.observe(streak.current); if (cap.current) ro?.observe(cap.current)
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', measure)
    window.addEventListener('touchstart', cancel, { passive: true }); window.addEventListener('wheel', cancel, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', measure)
      window.removeEventListener('touchstart', cancel); window.removeEventListener('wheel', cancel)
      ro?.disconnect(); cancelAnimationFrame(st.raf); cancelAnimationFrame(st.scrollRaf); window.clearTimeout(st.guardTimer)
    }
  }, [s.streak, s.isPremium])

  const onLogo = () => {
    if (colRef.current) {
      setRip((n) => n + 1)
      ;(root.current as unknown as { __backToTop?: () => void }).__backToTop?.()
    } else nav.tab('home')
  }
  return (
    <header className="hh" ref={root} data-collapsed={collapsed ? '1' : undefined}>
      <button ref={logo} className="hh-logo" aria-label={collapsed ? 'Back to top' : 'Home'} onClick={onLogo}>
        <span className="hh-glass" aria-hidden key={rip} data-rip={rip ? '1' : undefined} />
        <span className="hh-mono" aria-hidden>{s.remote.settings.homeLogo ? <img src={s.remote.settings.homeLogo} alt="" className="hh-img" /> : <Monogram size={36} />}</span>
        <span className="hh-up" aria-hidden><IconUp /></span>
      </button>
      <div className="hh-right" aria-hidden={collapsed ? true : undefined}>
        <span className="hh-streak" ref={streak} aria-label={`${s.streak} day streak`}><IconFlame />{s.streak}</span>
        <span className="hh-cap" ref={cap}>
          <button className="hh-pro" tabIndex={collapsed ? -1 : 0} onClick={() => nav.go({ n: 'upgrade' })}>{s.isPremium ? 'PRO' : 'Get PRO'}</button>
          <button className="hh-user" aria-label="Profile" tabIndex={collapsed ? -1 : 0} onClick={() => nav.tab('you')}><IconUser /></button>
        </span>
      </div>
    </header>
  )
}

/** Large title that shrinks to a small centered one while scrolling (plain opacity and transform, no blur). */
export function PageHeader({ title, right, glass }: { title: string; right?: ReactNode; glass?: boolean }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => { setSlot(document.getElementById('ph-slot')) }, [])
  return (
    <div className={`ph ${glass ? 'glass-top' : ''}`}>
      <h1 className="ph-title">{title}</h1>
      {slot && createPortal(<span className="ph-small" aria-hidden>{title}</span>, slot)}
      {right && <div className="ph-right">{right}</div>}
    </div>
  )
}
