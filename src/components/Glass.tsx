import { useState } from 'react'
import { ARTICLES, SKIN_TYPES, routineFor, type SkinStep } from '../lib/skin'
import { dayKey } from '../lib/engine'
import { setState, useStore } from '../lib/store'
import { IconCheck, IconChevron } from './icons'
import { BackBtn, useNav } from './ui'
import { SkinLabView } from './Vip'
import { mergedPrograms } from '../lib/remote'

const MSG_DONE = ['Done! Your skin routine is officially handled.', 'All done. Your future self says thank you.']
const MSG_PART = ['Slow and steady. Your skin does not need a 12-step marathon.', 'One step closer to a happy skin day.']

function Checklist({ title, steps, part, date }: { title: string; steps: SkinStep[]; part: 'm' | 'e'; date: string }) {
  const s = useStore()
  const done = s.skinChecks[date]?.[part] ?? []
  const pct = Math.round((done.length / steps.length) * 100)
  const toggle = (id: string) => setState((st) => {
    const day = st.skinChecks[date] ?? { m: [], e: [] }
    const cur = day[part]
    return { skinChecks: { ...st.skinChecks, [date]: { ...day, [part]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } } }
  })
  return (
    <div className="glass card col" style={{ gap: 10 }}>
      <div className="row between"><b style={{ fontSize: 18 }}>{title}</b><span className="num">{pct}%</span></div>
      <div className="bar" role="progressbar" aria-valuenow={pct}><i style={{ width: `${Math.max(3, pct)}%` }} /></div>
      {steps.map((st) => { const on = done.includes(st.id); return (
        <button key={st.id} className="wk-row" style={{ textAlign: 'start', width: '100%' }} aria-pressed={on} onClick={() => toggle(st.id)}>
          <span className="adm-th" style={{ width: 48, fontSize: 22 }}>{st.emoji}</span>
          <span style={{ flex: 1, minWidth: 0 }}><b>{st.title}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{st.note}</span></span>
          <span className="wk-play" style={{ background: on ? 'var(--c-success)' : undefined, color: on ? '#fff' : undefined }} aria-label={on ? 'Done' : 'Not done'}>{on ? <IconCheck /> : null}</span>
        </button>) })}
      <span className="muted" style={{ fontSize: 13 }}>{pct === 100 ? MSG_DONE[date.length % 2] : MSG_PART[date.length % 2]}</span>
    </div>
  )
}

export function GlassSkin() {
  const s = useStore(); const nav = useNav()
  const [changing, setChanging] = useState(false)
  const today = dayKey()
  const r = routineFor(s.skinType)
  const hist = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - (6 - k)); const key = dayKey(d); const c = s.skinChecks[key]; const total = r.morning.length + r.evening.length; return { key, label: d.toLocaleDateString('en', { weekday: 'narrow' }), pct: c ? Math.round(((c.m.length + c.e.length) / total) * 100) : 0 } })
  const hour = new Date().getHours()
  if (!s.skinType || changing) return (
    <div className="screen"><div className="col stagger" style={{ gap: 12 }}>
      <div className="topbar" style={{ margin: 0 }}><BackBtn onClick={() => (changing ? setChanging(false) : nav.back())} /></div>
      <h1 style={{ fontSize: 28 }}>How would you describe your skin?</h1>
      <p className="muted" style={{ margin: 0 }}>Let's understand your skin. This is a rough guide, not a diagnosis.</p>
      {SKIN_TYPES.map((t) => <button key={t.k} className="opt ob-opt" aria-pressed={s.skinType === t.k} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2, height: 'auto', padding: '12px 16px' }} onClick={() => { setState({ skinType: t.k, profileUpdatedAt: Date.now() }); setChanging(false) }}><b>{t.label}</b><span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>{t.hint}</span></button>)}
    </div></div>
  )
  return (
    <div className="screen"><div className="col stagger" style={{ gap: 14 }}>
      <div className="topbar" style={{ margin: 0 }}><BackBtn onClick={nav.back} /></div>
      <div><h1 style={{ fontSize: 30 }}>Glass Skin</h1><p className="muted" style={{ margin: '6px 0 0' }}>Simple routines. Better skincare habits. A little glow, one day at a time.</p></div>
      <div className="row between"><span className="muted">{hour < 12 ? 'Good morning! Your skin has entered the chat.' : "Let's give your skin a little attention today."}</span><button className="chip" onClick={() => setChanging(true)}>{SKIN_TYPES.find((t) => t.k === s.skinType)?.label} · Change</button></div>
      {!s.signedIn && <div className="glass card" style={{ fontSize: 13 }}>You're using Pulad Body as a guest, so this checklist is only saved on this device. Sign in to keep it safe.</div>}
      <Checklist title="Morning routine" steps={r.morning} part="m" date={today} />
      <Checklist title="Evening routine" steps={r.evening} part="e" date={today} />
      <div className="glass card col" style={{ gap: 8 }}>
        <span className="caps">Last 7 days</span>
        <div className="pg-bars" style={{ height: 70 }}>{hist.map((h) => <div key={h.key}><i style={{ height: `${Math.max(6, h.pct)}%` }} /><span>{h.label}</span></div>)}</div>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>{r.safety} Draft routine ({r.id}), not yet reviewed by a dermatologist.</p>
      <h3>Skin type lab</h3>
      <SkinLabView media={mergedPrograms(s.remote).find((x) => x.id === 'K3')?.skinMedia ?? {}} />
      <h3>Skincare guide</h3>
      <div className="col" style={{ gap: 8 }}>{ARTICLES.map((a) => <button key={a.id} className="wk-row" style={{ textAlign: 'start', width: '100%' }} onClick={() => nav.go({ n: 'glassarticle', id: a.id })}><span style={{ flex: 1 }}><b>{a.title}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{a.mins} min read</span></span><IconChevron /></button>)}</div>
    </div></div>
  )
}

export function GlassArticle({ id }: { id: string }) {
  const nav = useNav()
  const a = ARTICLES.find((x) => x.id === id)
  if (!a) return <div className="screen"><div className="topbar"><BackBtn onClick={nav.back} /></div><p className="muted">That article isn't available.</p></div>
  return (
    <div className="screen"><div className="col stagger" style={{ gap: 12 }}>
      <div className="topbar" style={{ margin: 0 }}><BackBtn onClick={nav.back} /></div>
      <span className="caps">{a.mins} min read</span><h1 style={{ fontSize: 28 }}>{a.title}</h1>
      <p style={{ fontSize: 17, margin: 0 }}>{a.intro}</p>
      {a.body.map((p, i) => <p key={i} className="muted" style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>{p}</p>)}
      {a.note && <div className="glass card" style={{ fontSize: 14 }}>{a.note}</div>}
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Educational content, not medical advice. Draft, not yet reviewed by a dermatologist.</p>
    </div></div>
  )
}
