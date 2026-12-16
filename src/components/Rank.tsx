import { useEffect, useRef, useState } from 'react'
import { getRankStats } from '../lib/api'
import { DEFAULT_OWNED, ranks } from '../lib/ranks'
import { useStore } from '../lib/store'
import { Particles } from './Particles'
import { PageHeader } from './Header'
import { LevelIcon } from './icons'

export function Rank() {
  const s = useStore()
  const R = ranks(s.remote.settings, s.xpConfig.thresholds)
  const th = s.xpConfig.thresholds
  const [idx, setIdx] = useState(s.level)
  const [owned, setOwned] = useState<number[]>(DEFAULT_OWNED)
  const rail = useRef<HTMLDivElement>(null)
  const settle = useRef(0)
  useEffect(() => {
    const root = document.documentElement; const prev = [root.style.overflow, root.style.touchAction, document.body.style.overflow]
    root.dataset.rankpage = '1'; root.style.overflow = 'hidden'; root.style.touchAction = 'pan-x'; document.body.style.overflow = 'hidden'; window.scrollTo({ top: 0 })
    return () => { delete root.dataset.rankpage; root.style.overflow = prev[0]; root.style.touchAction = prev[1]; document.body.style.overflow = prev[2] }
  }, [])
  useEffect(() => { void getRankStats().then((r) => { if (r) setOwned(r) }).catch(() => undefined) }, [])
  useEffect(() => {
    const el = rail.current; if (!el) return
    const w = el.clientWidth * 0.6
    el.scrollLeft = s.level * w
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // a finished workout can change the rank while this page is open: follow it right away
  const lastLevel = useRef(s.level)
  useEffect(() => {
    if (lastLevel.current === s.level) return
    lastLevel.current = s.level; setIdx(s.level)
    const el = rail.current; if (el) el.scrollTo({ left: s.level * el.clientWidth * 0.6, behavior: 'smooth' })
  }, [s.level])
  const onScroll = () => {
    const el = rail.current; if (!el) return
    const w = el.clientWidth * 0.6
    const i = Math.max(0, Math.min(R.length - 1, Math.round(el.scrollLeft / w)))
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(() => setIdx(i), 0)
    if (i !== idx) setIdx(i)
  }
  const r = R[idx]
  const need = th[idx] ?? 0
  const pct = idx <= s.level ? 100 : Math.max(2, Math.min(99, Math.round((s.xp / Math.max(1, need)) * 100)))
  const isMine = idx === s.level
  return (
    <>
      <PageHeader title="Ranking" glass />
      <div className="rank rank-fixed" style={{ ['--rc1' as string]: r.bg[0], ['--rc2' as string]: r.bg[1], ['--rk' as string]: r.color }}>
        {R.map((x) => <div key={x.i} className="rank-bg" data-on={x.i === idx ? '1' : undefined} style={{ background: `radial-gradient(90% 55% at 50% 22%, ${x.color}33, transparent 70%), linear-gradient(180deg, ${x.bg[0]}, ${x.bg[1]} 78%)` }}>{x.i === idx && <Particles color={x.color} kind={x.particle} count={x.particle === 'flame' ? 7 : 9} seed={x.i + 3} />}</div>)}
        <div className="rank-body">
          <div className="rank-top" key={idx}>
            <h1 className="rank-name">{r.name}</h1>
            <span className="owned" style={{ color: r.color, borderColor: `${r.color}55` }}>🏅 Owned by {owned[idx] ?? 0}%</span>
          </div>
          {isMine && <span className="you-tag" style={{ color: r.color, borderColor: `${r.color}66`, background: `${r.color}1f` }}>You are here</span>}
          <div className="rank-rail" ref={rail} onScroll={onScroll} role="listbox" aria-label="Ranks">
            <span className="rpad" />
            {R.map((x) => (
              <button key={x.i} role="option" aria-selected={x.i === idx} className="rank-art" data-on={x.i === idx ? '1' : undefined} data-locked={x.i > s.level ? '1' : undefined} onClick={() => { const el = rail.current; if (el) el.scrollTo({ left: x.i * el.clientWidth * 0.6, behavior: 'smooth' }) }} style={{ ['--rk' as string]: x.color }}>
                <span className="rank-glow" /><LevelIcon level={x.i} size={150} />
              </button>
            ))}
            <span className="rpad" />
          </div>
          <div className="rank-info" key={`i${idx}`}>
            <p className="rank-desc">{r.desc}</p>
            <ul className="rank-perks">{r.perks.map((p) => <li key={p} style={{ color: r.color }}><i style={{ background: r.color }} />{p}</li>)}</ul>
            <div className="rank-prog" style={{ ['--p' as string]: `${pct}%` }}><i /><span>{idx <= s.level ? (isMine ? `Current rank · ${s.xp} XP${th[s.level + 1] ? ` · ${th[s.level + 1] - s.xp} to next` : ''}` : 'Unlocked') : `${s.xp} / ${need} XP · ${pct}%`}</span></div>
          </div>
          <div className="rank-dots">{R.map((x) => <i key={x.i} data-on={x.i === idx ? '1' : undefined} style={x.i === idx ? { background: r.color } : undefined} />)}</div>
        </div>
      </div>
    </>
  )
}
