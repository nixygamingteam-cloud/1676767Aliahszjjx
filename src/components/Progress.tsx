import { useMemo, useState } from 'react'
import { dayKey } from '../lib/engine'
import * as PLANS from '../lib/plans'
import { planShape, planTitle, type UserPlan } from '../lib/plans'
import { profileAnswers } from '../lib/profile'
import { ranks } from '../lib/ranks'
import '../styles/workout.css'
import { setState, useStore, type WorkoutLog } from '../lib/store'
import { PageHeader } from './Header'
import { IconCalendar, IconClock, IconFlame, IconTarget, LevelIcon } from './icons'
import { Counter, Segmented } from './widgets'
import { useNav } from './ui'

/** Weeks start on Monday everywhere in the app. */
const startOfWeek = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const key = (d: Date) => dayKey(d)
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en', o)

function streaks(dates: string[], today: string) {
  const set = new Set(dates); const sorted = [...set].sort()
  let best = 0, run = 0, prev: Date | null = null
  for (const k of sorted) { const d = new Date(k + 'T00:00:00'); run = prev && Math.round((d.getTime() - prev.getTime()) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d }
  let cur = 0; let d = new Date(today + 'T00:00:00'); if (!set.has(key(d))) d = addDays(d, -1)
  while (set.has(key(d))) { cur++; d = addDays(d, -1) }
  return { cur, best }
}
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type Row = { label: string; value: string }
/** The plan builder's own answer rows when it exports them, else a plain readout of the plan. */
function planRows(p: UserPlan): Row[] {
  const f = (PLANS as unknown as { planAnswerRows?: (p: UserPlan) => Row[] }).planAnswerRows
  if (typeof f === 'function') return f(p)
  const sh = planShape(p)
  return [
    { label: 'Goal', value: PLANS.label(PLANS.GOALS, p.goal) }, { label: 'Equipment', value: PLANS.label(PLANS.EQUIP, p.equip) },
    { label: 'Focus', value: PLANS.label(PLANS.FOCUS, p.focus) }, { label: 'Days a week', value: String(sh.perWeek) },
    { label: 'Session length', value: `${sh.minutes} min` }, { label: 'Level', value: p.exp === undefined ? 'Auto' : ['Beginner', 'Intermediate', 'Advanced'][p.exp] ?? 'Auto' },
    { label: 'Limitations', value: p.limited ? 'Yes, gentler plan' : 'None' },
  ]
}
const sum = (l: WorkoutLog[]) => l.reduce((a, w) => a + w.minutes, 0)
const Bars = ({ items, label }: { items: { label: string; v: number; hint: string }[]; label: string }) => {
  const max = Math.max(10, ...items.map((b) => b.v))
  return <div className="pg-bars" role="img" aria-label={`${label}: ${items.map((b) => `${b.hint} ${b.v} minutes`).join(', ')}`}>{items.map((b, i) => <div key={i} title={`${b.hint}: ${b.v} min`}><em>{b.v ? b.v : ''}</em><i style={{ height: `${Math.max(4, (b.v / max) * 100)}%`, animationDelay: `${i * 40}ms`, opacity: b.v ? 1 : 0.35 }} /><span>{b.label}</span></div>)}</div>
}

export function Progress() {
  const s = useStore(); const nav = useNav()
  const [range, setRange] = useState<'week' | 'month'>('week')
  const [off, setOff] = useState(0)
  const metric = s.units === 'metric'
  const today = key(new Date())
  const logs = s.workouts
  const { cur: streak, best } = useMemo(() => streaks(logs.map((w) => w.date), today), [logs, today])
  const byDate = (a: string, b: string) => logs.filter((w) => w.date >= a && w.date <= b)
  const planned = s.plans.filter((p) => p.done < planShape(p).total).reduce((n, p) => n + planShape(p).perWeek, 0)

  // ---- week
  const ws = addDays(startOfWeek(new Date()), off * 7); const we = addDays(ws, 6)
  const wLogs = byDate(key(ws), key(we))
  const wDays = Array.from({ length: 7 }, (_, i) => addDays(ws, i))
  const wDone = new Set(wLogs.map((w) => w.date)).size
  const elapsed = wDays.filter((d) => key(d) <= today).length
  // ---- month
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + off)
  const ms = new Date(base.getFullYear(), base.getMonth(), 1); const me = new Date(base.getFullYear(), base.getMonth() + 1, 0)
  const mLogs = byDate(key(ms), key(me))
  const pms = new Date(ms.getFullYear(), ms.getMonth() - 1, 1); const pme = new Date(ms.getFullYear(), ms.getMonth(), 0)
  const pLogs = byDate(key(pms), key(pme))
  const days = me.getDate(); const mDays = Array.from({ length: days }, (_, i) => new Date(ms.getFullYear(), ms.getMonth(), i + 1))
  const mElapsed = mDays.filter((d) => key(d) <= today).length
  const weeksIn: { start: Date; list: WorkoutLog[] }[] = []
  for (let w = startOfWeek(ms); w <= me; w = addDays(w, 7)) weeksIn.push({ start: w, list: byDate(key(w < ms ? ms : w), key(addDays(w, 6) > me ? me : addDays(w, 6))) })
  const touchedWeeks = weeksIn.filter((w) => key(w.start) <= today)
  const consistency = touchedWeeks.length ? Math.round((touchedWeeks.filter((w) => w.list.length > 0).length / touchedWeeks.length) * 100) : 0
  const cmp: string[] = []
  if (pLogs.length) { const dn = mLogs.length - pLogs.length; cmp.push(dn === 0 ? 'The same number of sessions as last month' : `${Math.abs(dn)} ${dn > 0 ? 'more' : 'fewer'} session${Math.abs(dn) === 1 ? '' : 's'} than last month`); const pm = sum(pLogs), cm = sum(mLogs); if (pm > 0) { const pc = Math.round(((cm - pm) / pm) * 100); cmp.push(pc === 0 ? 'Training time unchanged' : `Training time ${pc > 0 ? 'increased' : 'decreased'} by ${Math.abs(pc)}%`) } }

  const cur = range === 'week' ? wLogs : mLogs
  const types = new Map<string, number>(); cur.forEach((w) => { if (w.type) types.set(w.type, (types.get(w.type) ?? 0) + 1) })
  const untyped = cur.filter((w) => !w.type).length
  const history = [...logs].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).slice(0, 25)
  const last = s.weights[s.weights.length - 1]?.kg ?? s.weightKg
  const [wv, setWv] = useState(String(metric ? Math.round(last * 10) / 10 : Math.round(last * 2.2046)))
  const list = s.isPremium ? s.weights : s.weights.slice(-5)
  const lo = Math.min(...list.map((x) => x.kg)) - 1, hi = Math.max(...list.map((x) => x.kg)) + 1
  const pts = list.map((w, k) => `${list.length > 1 ? (k / (list.length - 1)) * 280 : 140},${60 - ((w.kg - lo) / (hi - lo)) * 50}`).join(' ')

  const R = ranks(s.remote.settings, s.xpConfig.thresholds)
  const th = s.xpConfig.thresholds
  const floor = th[s.level] ?? 0, ceil = th[s.level + 1]
  const xpPct = ceil ? Math.max(2, Math.min(100, Math.round(((s.xp - floor) / (ceil - floor)) * 100))) : 100
  const answers = profileAnswers(s)
  const toggleDay = (p: UserPlan, d: number) => {
    const cur = p.weekdays ?? []
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort((a, b) => a - b)
    if (!next.length) return
    setState((st) => ({ plans: st.plans.map((x) => (x.id === p.id ? { ...x, weekdays: next } : x)) }))
  }
  const Sec = ({ title, right }: { title: string; right?: React.ReactNode }) => <div className="pgx-sec"><h3>{title}</h3>{right}</div>
  const mini = (icon: React.ReactNode, l: string, v: React.ReactNode) => <div className="glass pgx-stat"><i style={{ color: 'var(--accent)', display: 'grid' }}>{icon}</i><b className="num">{v}</b><span>{l}</span></div>

  return (
    <>
      <PageHeader title="Progress" />
      <div className="screen"><div className="col stagger pgx">
        {!s.signedIn && <div className="glass card" style={{ fontSize: 13 }}>You're using Pulad Body as a guest, so your progress is only saved on this device and isn't synchronized.</div>}

        <Sec title="Overview" />
        <Segmented label="Range" value={range} onChange={(r) => { setRange(r); setOff(0) }} options={[{ k: 'week', label: 'Weekly' }, { k: 'month', label: 'Monthly' }]} />
        <div className="row between"><button className="icon-btn sm" aria-label="Previous" onClick={() => setOff(off - 1)}>‹</button>
          <b style={{ fontSize: 14 }}>{range === 'week' ? `${fmt(ws, { month: 'short', day: 'numeric' })} – ${fmt(we, { month: 'short', day: 'numeric' })}${off === 0 ? ' · This week' : ''}` : `${fmt(ms, { month: 'long', year: 'numeric' })}${off === 0 ? ' · This month' : ''}`}</b>
          <button className="icon-btn sm" aria-label="Next" disabled={off >= 0} onClick={() => setOff(off + 1)}>›</button></div>

        {!logs.length && <div className="glass card col" style={{ gap: 8, textAlign: 'center', alignItems: 'center' }}><b>Your progress story starts with your first session.</b><span className="muted" style={{ fontSize: 14 }}>Finish a workout and it will show up here.</span><button className="btn primary" onClick={() => nav.tab('home')}>Start a workout</button></div>}

        {range === 'week' ? <>
          <div className="pgx-grid">
            {mini(<IconTarget />, 'Completed', <Counter key={`w${off}c${wLogs.length}`} value={wLogs.length} />)}
            {mini(<IconClock />, 'Minutes', <Counter key={`w${off}m${sum(wLogs)}`} value={sum(wLogs)} />)}
            {mini(<IconFlame />, 'Streak', <Counter key={`s${streak}`} value={streak} />)}
            {mini(<IconCalendar />, 'Train days', wDone)}
            {mini(<IconCalendar />, 'Rest days', Math.max(0, elapsed - wDone))}
            {mini(<IconTarget />, 'Of plan', planned ? `${Math.min(100, Math.round((wLogs.length / planned) * 100))}%` : '—')}
          </div>
          <div className="glass pgx-card">
            <div className="row between"><span className="caps">Minutes per day</span><span className="muted" style={{ fontSize: 12 }}>Best streak {best}</span></div>
            <Bars label="Weekly activity" items={wDays.map((d) => ({ label: fmt(d, { weekday: 'narrow' }), v: sum(wLogs.filter((w) => w.date === key(d))), hint: fmt(d, { weekday: 'long' }) }))} />
          </div>
        </> : <>
          <div className="pgx-grid">
            {mini(<IconTarget />, 'Completed', <Counter key={`m${off}c${mLogs.length}`} value={mLogs.length} />)}
            {mini(<IconClock />, 'Minutes', <Counter key={`m${off}m${sum(mLogs)}`} value={sum(mLogs)} />)}
            {mini(<IconFlame />, 'Best streak', best)}
            {mini(<IconCalendar />, 'Active days', new Set(mLogs.map((w) => w.date)).size)}
            {mini(<IconCalendar />, 'Per week', mElapsed ? (mLogs.length / (mElapsed / 7)).toFixed(1) : '—')}
            {mini(<IconTarget />, 'Weeks hit', touchedWeeks.length ? `${consistency}%` : '—')}
          </div>
          <div className="glass pgx-card">
            <span className="caps">Weekly breakdown (minutes)</span>
            <Bars label="Monthly breakdown" items={weeksIn.map((w) => ({ label: fmt(w.start < ms ? ms : w.start, { month: 'short', day: 'numeric' }), v: sum(w.list), hint: `Week of ${fmt(w.start, { month: 'long', day: 'numeric' })}` }))} />
          </div>
          <div className="glass pgx-card">
            <span className="caps">Activity calendar</span>
            <div className="cal-m" role="img" aria-label={`Days with a workout in ${fmt(ms, { month: 'long' })}`}>{Array.from({ length: (ms.getDay() + 6) % 7 }, (_, i) => <i key={`p${i}`} className="blank" />)}{mDays.map((d) => { const n = mLogs.filter((w) => w.date === key(d)).length; return <i key={d.getDate()} className={n ? 'on' : key(d) === today ? 'today' : ''} title={`${fmt(d, { month: 'short', day: 'numeric' })}: ${n} session${n === 1 ? '' : 's'}`}>{d.getDate()}</i> })}</div>
            {cmp.length > 0 && <div className="col" style={{ gap: 2, fontSize: 13 }}>{cmp.map((c) => <span key={c}>{c}</span>)}</div>}
          </div>
        </>}
        {(types.size > 0 || untyped > 0) && <div className="glass pgx-card"><span className="caps">By workout type</span>
          {[...types].map(([t, n]) => <div key={t} className="row between" style={{ fontSize: 14 }}><span>{t}</span><b>{n}</b></div>)}
          {untyped > 0 && <div className="row between muted" style={{ fontSize: 13 }}><span>Earlier records</span><b>{untyped}</b></div>}</div>}

        <Sec title="XP and rank" />
        <div className="glass pgx-card">
          <div className="row" style={{ gap: 12 }}>
            <LevelIcon level={s.level} size={46} />
            <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 18 }}>{R[Math.min(s.level, R.length - 1)].name}</b><div className="muted" style={{ fontSize: 12 }}>{s.xp} XP{ceil ? ` · ${ceil - s.xp} to ${R[s.level + 1]?.name ?? 'next rank'}` : ' · top rank'}</div></div>
            <button className="btn sm" onClick={() => nav.tab('rank')}>Ranks</button>
          </div>
          <div className="bar" role="progressbar" aria-valuenow={xpPct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${xpPct}%` }} /></div>
          <div className="row between" style={{ fontSize: 12 }}><span>{s.streak} day streak</span><span className="muted">{s.workouts.length} workouts · {sum(s.workouts)} min total</span></div>
        </div>

        <Sec title="Weight log" right={<span className="muted" style={{ fontSize: 12 }}>{s.weights.length ? `Latest ${metric ? s.weights[s.weights.length - 1].kg : Math.round(s.weights[s.weights.length - 1].kg * 2.2046)} ${metric ? 'kg' : 'lb'}` : 'Not logged yet'}</span>} />
        <div className="glass pgx-card">
          {list.length > 1 && <svg viewBox="0 0 280 66" width="100%" role="img" aria-label="Weight chart"><polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" /></svg>}
          <div className="row" style={{ gap: 8 }}>
            <input className="input sm" inputMode="decimal" value={wv} onChange={(e) => setWv(e.target.value)} aria-label="Weight" style={{ flex: 1 }} />
            <button className="btn sm primary" disabled={!Number(wv)} onClick={() => { const n = Number(wv); setState({ weights: [...s.weights, { date: dayKey(), kg: Math.round((metric ? n : n / 2.2046) * 10) / 10 }] }) }}>Log {metric ? 'kg' : 'lb'}</button>
          </div>
        </div>

        {answers.length > 0 && <>
          <Sec title="Your answers" />
          <div className="glass pgx-card"><dl className="pgx-rows">{answers.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl></div>
        </>}

        {s.plans.length > 0 && <>
          <Sec title="Your plans" />
          {s.plans.map((p) => { const t = planShape(p).total; const days = p.weekdays ?? []; return (
            <div key={p.id} className="glass pgx-card">
              <div className="row between"><b style={{ fontSize: 15 }}>{planTitle(p)}</b><b className="num" style={{ fontSize: 13 }}>{Math.min(p.done, t)}/{t}</b></div>
              <div className="bar"><i style={{ width: `${Math.max(3, Math.min(100, (p.done / t) * 100))}%` }} /></div>
              {p.done >= t && <span style={{ fontSize: 12, color: 'var(--c-success)' }}>Plan complete</span>}
              <dl className="pgx-rows">{planRows(p).map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>
              <div className="row between"><span className="caps">Schedule</span><span className="muted" style={{ fontSize: 12 }}>{days.length ? `${days.length} days a week · tap to edit` : 'Pick your days'}</span></div>
              <div className="pgx-days" role="group" aria-label="Training days">{DAY_ORDER.map((d) => <button key={d} className={`pgx-day ${new Date().getDay() === d ? 'today' : ''}`} aria-pressed={days.includes(d)} onClick={() => toggleDay(p, d)}>{DAY_SHORT[d]}</button>)}</div>
            </div>) })}
        </>}

        {history.length > 0 && <>
          <Sec title="Workout history" />
          <div className="glass pgx-card">
            {history.map((w) => <div key={w.id} className="row between" style={{ gap: 10, padding: '6px 0', borderBottom: '1px solid var(--line, rgba(255,255,255,.1))' }}><div style={{ minWidth: 0 }}><b style={{ fontSize: 14 }}>{w.title}</b><div className="muted" style={{ fontSize: 12 }}>{fmt(new Date(w.date + 'T00:00:00'), { month: 'short', day: 'numeric' })} · {w.type ?? 'Workout'} · {w.minutes} min{w.sets ? ` · ${w.sets} sets` : ''}</div></div><span style={{ fontSize: 12, color: 'var(--amber, #ffb23f)', fontWeight: 700 }}>+{w.xp} XP</span></div>)}
          </div>
        </>}
      </div></div>
    </>
  )
}
