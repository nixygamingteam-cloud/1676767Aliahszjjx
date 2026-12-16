import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'

/** Day / night pill switch with a little sky inside. */
export function DayNightSwitch({ dark, onToggle, large, header }: { dark: boolean; onToggle: () => void; large?: boolean; header?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={dark ? 'Night mode. Switch to day mode' : 'Day mode. Switch to night mode'} className={`dn ${large ? 'lg' : ''} ${header ? 'hd' : ''}`} data-dark={dark ? '1' : undefined} onClick={onToggle}>
      <span className="dn-sky day" />
      <span className="dn-sky night" />
      <i className="dn-star s1" /><i className="dn-star s2" /><i className="dn-star s3" />
      <svg className="dn-clouds" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden><path d="M0 30V20c4-8 12-8 15-3 3-9 14-10 18-2 5-6 14-5 17 2 4-7 15-6 18 1 5-5 13-3 16 3 3-3 10-2 16 4v5z" /></svg>
      <b className="dn-knob"><u /><u /><u /></b>
    </button>
  )
}

/** Open 270 degree progress ring with round caps. */
export function ArcRing({ pct, size = 96, label }: { pct: number; size?: number; label?: ReactNode }) {
  const r = 40, c = 2 * Math.PI * r, arc = c * 0.75, p = Math.max(0, Math.min(100, pct))
  return (
    <div className="arcring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="48" className="disc" />
        <circle cx="50" cy="50" r={r} className="trk" strokeDasharray={`${arc} ${c}`} transform="rotate(135 50 50)" />
        <circle cx="50" cy="50" r={r} className="val" strokeDasharray={`${Math.max(0.01, (arc * p) / 100)} ${c}`} transform="rotate(135 50 50)" />
      </svg>
      <span className="num">{label ?? `${Math.round(p)}%`}</span>
    </div>
  )
}

/** A dark disc with water that rises to the given percentage. */
export function WaterDial({ pct, caption }: { pct: number; caption?: string }) {
  const id = useId().replace(/:/g, '')
  const y = 100 - Math.max(4, Math.min(100, pct))
  return (
    <div className="water">
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs><clipPath id={id}><circle cx="50" cy="50" r="49" /></clipPath></defs>
        <circle cx="50" cy="50" r="49" fill="#050505" />
        <g clipPath={`url(#${id})`}>
          <g style={{ transform: `translateY(${y}%)`, transition: 'transform 1.2s cubic-bezier(.22,1,.36,1)' }}>
            <path className="w1" d="M-100 0c12-6 25-6 37 0s25 6 37 0 25-6 37 0 25 6 37 0 25-6 37 0 25 6 37 0 25-6 37 0V120h-260z" />
            <path className="w2" d="M-100 4c12-6 25-6 37 0s25 6 37 0 25-6 37 0 25 6 37 0 25-6 37 0 25 6 37 0 25-6 37 0V120h-260z" />
          </g>
        </g>
      </svg>
      <span className="serif">{Math.round(pct)}</span>
      {caption && <small>{caption}</small>}
    </div>
  )
}

/** Horizontal ruler picker with a floating bubble. */
export function Ruler({ min, max, step = 1, value, onChange, unit }: { min: number; max: number; step?: number; value: number; onChange: (v: number) => void; unit?: string }) {
  const W = 12
  const ref = useRef<HTMLDivElement>(null)
  const n = Math.round((max - min) / step) + 1
  useEffect(() => { if (ref.current) ref.current.scrollLeft = ((value - min) / step) * W }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const on = () => {
    const el = ref.current; if (!el) return
    const i = Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / W)))
    const v = Math.round((min + i * step) * 100) / 100
    if (v !== value) { onChange(v); navigator.vibrate?.(4) }
    el.style.setProperty('--sl', String(el.scrollLeft))
  }
  return (
    <div className="ruler" role="slider" aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-label={unit ? `Value in ${unit}` : 'Value'}>
      <div className="bubble num">{value}{unit && <small>{unit}</small>}</div>
      <div className="stem" />
      <div className="rail" ref={ref} onScroll={on}>
        <span className="pad" />
        {Array.from({ length: n }, (_, i) => <i key={i} style={{ width: W }} className={i % 10 === 0 ? 'x' : i % 5 === 0 ? 'm' : ''} />)}
        <span className="pad" />
      </div>
    </div>
  )
}

/** Segmented control with a sliding dark thumb. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { k: T; label: ReactNode; badge?: string }[]; value: T | ''; onChange: (k: T) => void; label: string }) {
  const i = options.findIndex((o) => o.k === value)
  return (
    <div className="seg" role="radiogroup" aria-label={label} style={{ ['--n' as string]: options.length, ['--i' as string]: Math.max(0, i) }}>
      {i >= 0 && <span className="seg-thumb" />}
      {options.map((o) => <button key={o.k} type="button" role="radio" aria-checked={o.k === value} onClick={() => onChange(o.k)}>{o.label}{o.badge && <em className="seg-badge">{o.badge}</em>}</button>)}
    </div>
  )
}

/** Twelve rays, one for each of the last twelve days. Lit rays are days you trained. */
export function RayWheel({ lit, title }: { lit: boolean[]; title: string }) {
  return (
    <div className="rays">
      <svg viewBox="-110 -110 220 220" aria-hidden>
        {lit.map((on, i) => {
          const a = (i / lit.length) * Math.PI * 2 - Math.PI / 2
          const x1 = Math.cos(a) * 52, y1 = Math.sin(a) * 52, x2 = Math.cos(a) * 98, y2 = Math.sin(a) * 98
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={on ? 'on' : ''} style={{ transitionDelay: `${i * 45}ms` }} />
        })}
        <circle r="22" className="hub" />
        <path d="M0-11 9 0 0 11-9 0z" className="gem" />
      </svg>
      <span className="caps">{title}</span>
    </div>
  )
}

/** Where you are, and the goal ahead. */
export function GoalPath({ pct, goal, hint }: { pct: number; goal: string; hint: string }) {
  const t = Math.max(0.04, Math.min(0.96, pct / 100))
  return (
    <div className="goal" style={{ ['--x' as string]: `${12 + t * 66}%`, ['--y' as string]: `${86 - t * 62}%` }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><line x1="12" y1="86" x2="78" y2="24" /></svg>
      <span className="g-dot" /><span className="g-label">{goal}</span>
      <span className="g-orb" /><span className="g-hint">{hint}</span>
    </div>
  )
}

/** MIN / SEC readout with a glowing orb. */
export function TimerPill({ ms, small }: { ms: number; small?: boolean }) {
  const s = Math.floor(ms / 1000)
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    <div className={`timer${small ? ' sm' : ''}`} aria-label={`Elapsed ${Math.floor(s / 60)} minutes ${s % 60} seconds`}>
      <div><span className="num">{two(Math.floor(s / 60))}</span><small>MIN.</small></div>
      <i className="orb" />
      <div><span className="num">{two(s % 60)}</span><small>SEC.</small></div>
    </div>
  )
}

export function LoadingPill({ text = 'Loading' }: { text?: string }) {
  return <div className="loadpill" role="status"><i className="spin" /><b>{text}<span className="dots"><u>.</u><u>.</u><u>.</u></span></b></div>
}

/** Energy capsule for quick workouts. */
export function EnergyCapsule({ value }: { value: number }) {
  const v = Math.max(8, Math.min(100, value))
  const hue = Math.round(8 + (v / 100) * 100)
  return (
    <div className="energy" style={{ ['--v' as string]: `${v}%`, ['--h' as string]: hue }}>
      <div className="scale"><span>0</span><span>50</span><span>100</span></div>
      <div className="cap"><i /></div>
    </div>
  )
}

export function DotsPager({ count, index }: { count: number; index: number }) {
  return <div className="dots-pager" aria-hidden>{Array.from({ length: count }, (_, i) => <i key={i} className={i === index ? 'on' : ''} />)}</div>
}

/** Vertical ruler in the style of the reference. The value stays empty until the person picks one. */
export function VRuler({ min, max, step = 1, value, start, onChange, format, unit, label }: { min: number; max: number; step?: number; value: number | null; start: number; onChange: (v: number) => void; format?: (v: number) => string; unit?: string; label: string }) {
  const H = 24
  const ref = useRef<HTMLDivElement>(null)
  const touched = useRef(false)
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null)
  const n = Math.round((max - min) / step) + 1
  const idxOf = (v: number) => Math.round((max - v) / step)
  const read = () => {
    const el = ref.current; if (!el) return
    const i = Math.max(0, Math.min(n - 1, Math.round(el.scrollTop / H)))
    const v = Math.round((max - i * step) * 100) / 100
    if (v !== value) { onChange(v); navigator.vibrate?.(4) }
  }
  useEffect(() => { if (ref.current) ref.current.scrollTop = idxOf(value ?? start) * H }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const fmt = format ?? ((v: number) => String(v))
  const cur = value === null ? -1 : idxOf(value)
  return (
    <div className="vr" data-set={value !== null ? '1' : undefined}>
      <div className="vr-wrap">
        <div className="vr-glow" />
        <div className="vr-rail" ref={ref} role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value ?? undefined}
          onScroll={() => { if (touched.current) read() }}
          onWheel={() => { touched.current = true }}
          onTouchStart={() => { touched.current = true }}
          onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { touched.current = true; e.preventDefault(); const el = ref.current!; el.scrollTop += (e.key === 'ArrowUp' ? -1 : 1) * H } }}
          onPointerDown={(e) => { touched.current = true; if (e.pointerType === 'mouse') { drag.current = { y: e.clientY, top: ref.current!.scrollTop, moved: false }; ref.current!.setPointerCapture(e.pointerId); ref.current!.style.scrollSnapType = 'none' } }}
          onPointerMove={(e) => { const d = drag.current; if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) > 3) d.moved = true; ref.current!.scrollTop = d.top - dy }}
          onPointerUp={() => { const el = ref.current!; el.style.scrollSnapType = ''; if (drag.current) { el.scrollTo({ top: Math.round(el.scrollTop / H) * H, behavior: 'smooth' }) } drag.current = null; read() }}>
          <span className="pad" />
          {Array.from({ length: n }, (_, i) => { const v = max - i * step; const big = Math.round(v / step) % 5 === 0; return <div key={i} className={`vt ${big ? 'five' : ''} ${i === cur ? 'on' : ''}`} style={{ height: H }}>{big && <span>{fmt(v)}</span>}<i /></div> })}
          <span className="pad" />
        </div>
        <div className="vr-knob" aria-hidden><svg width="14" height="22" viewBox="0 0 14 22" fill="currentColor"><path d="M7 2 12 9H2zM7 20 2 13h10z" /></svg></div>
      </div>
      <div className="vr-val"><span className="num">{value === null ? '—' : fmt(value)}</span><small>{value === null ? 'Scroll or tap to choose' : unit}</small></div>
    </div>
  )
}

/** Counts up to a number when it appears. */
export function Counter({ value, dur = 800, decimals = 0 }: { value: number; dur?: number; decimals?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf = 0; const t0 = performance.now()
    const step = (t: number) => { const k = Math.min(1, (t - t0) / dur); setN(value * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [value, dur])
  return <>{n.toFixed(decimals)}</>
}

/** Animated check ring for finished actions. */
export function SuccessMark({ size = 84 }: { size?: number }) {
  return (
    <svg className="success-mark" width={size} height={size} viewBox="0 0 52 52" aria-hidden>
      <circle className="sm-ring" cx="26" cy="26" r="23" fill="none" strokeWidth="3" />
      <path className="sm-tick" d="m15 27 8 8 15-17" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Pull down at the top of a page to refresh. */
export function PullRefresh({ onRefresh }: { onRefresh: () => Promise<unknown> }) {
  const [pull, setPull] = useState(0); const [busy, setBusy] = useState(false)
  const start = useRef<number | null>(null); const cur = useRef(0)
  useEffect(() => {
    const ts = (e: TouchEvent) => { start.current = window.scrollY <= 0 && !document.querySelector('.sheet-back, .reel') ? e.touches[0].clientY : null; cur.current = 0 }
    const tm = (e: TouchEvent) => { if (start.current === null || window.scrollY > 0) return; const d = e.touches[0].clientY - start.current; if (d <= 0) { setPull(0); return } cur.current = Math.min(110, d * 0.45); setPull(cur.current) }
    const te = async () => {
      const v = cur.current; start.current = null; cur.current = 0
      if (v >= 64) { setBusy(true); setPull(56); try { await onRefresh() } catch { /* offline */ } await new Promise((r) => setTimeout(r, 450)); setBusy(false) }
      setPull(0)
    }
    window.addEventListener('touchstart', ts, { passive: true }); window.addEventListener('touchmove', tm, { passive: true }); window.addEventListener('touchend', te)
    return () => { window.removeEventListener('touchstart', ts); window.removeEventListener('touchmove', tm); window.removeEventListener('touchend', te) }
  }, [onRefresh])
  return <div className={`ptr ${busy ? 'busy' : ''}`} aria-hidden={!pull && !busy} style={{ transform: `translate(-50%, ${pull - 44}px)`, opacity: Math.min(1, pull / 50), transition: pull === 0 || busy ? 'transform .35s cubic-bezier(.22,1,.36,1), opacity .3s' : 'none' }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" style={{ transform: busy ? undefined : `rotate(${pull * 4}deg)` }}><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v5h-5" /></svg></div>
}

/** Full-screen soft loader with a smooth ring; the sentence fades in underneath, then it continues by itself. */
export function GuideLoader({ text, onDone, ms = 3000 }: { text: string; onDone: () => void; ms?: number }) {
  const done = useRef(onDone); done.current = onDone
  const logo = useStore().remote.settings.logoUrl
  useEffect(() => { const t = window.setTimeout(() => done.current(), ms); return () => window.clearTimeout(t) }, [ms])
  return createPortal(
    <div className="gl-back" role="status" aria-live="polite" onClick={() => done.current()}>
      <div className="bp bp-sm" aria-hidden>
        <i className="bp-pulse" /><i className="bp-pulse b" />
        <svg viewBox="0 0 200 200"><circle className="bp-track" cx="100" cy="100" r="88" /><circle className="bp-val" cx="100" cy="100" r="88" /></svg>
        <i className="bp-orbit"><b /></i><i className="bp-orbit r2"><b /></i>
        <img src={logo || '/icon.png'} alt="" width={84} height={84} />
      </div>
      <p className="gl-text">{text}</p>
    </div>, document.body)
}
