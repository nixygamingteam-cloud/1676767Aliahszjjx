import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import '../styles/plans.css'
import { GOALS, kindTitle, label, planKey, planShape, type FocusKey, type GoalKey, type PlanKind, type UserPlan } from '../lib/plans'
import { dayKey } from '../lib/engine'
import { setState, useStore } from '../lib/store'
import { DOW, DOW_ORDER, buildPlan, defaultDays, profileFrom, screensFor, withDefaults, type Ans, type AnsVal, type Q, type Screen } from '../lib/planbuilder'
import { saveSchedule } from '../lib/schedule'
import { PlanEditor, SavedBox, LgStart, UpsellSheet, plansOf, useCanCreate } from './Plans'
import { IconArrow, IconCheck, IconPlay } from './icons'
import { BackBtn, useNav } from './ui'

const GOAL_MAP: Record<string, GoalKey> = { muscle: 'muscle', fitness: 'fitness', strength: 'strength', endurance: 'endurance', mobility: 'mobility', maintain: 'fitness' }

/** Entry page of the Home and Gym journeys. */
export function JourneyHome({ kind }: { kind: PlanKind }) {
  const s = useStore(); const nav = useNav(); const can = useCanCreate()
  const mine = plansOf(s.plans, kind)
  const cur = mine[0]
  const sh = cur ? planShape(cur) : null
  const next = cur ? Math.min(cur.done + 1, sh!.total) : 0
  const rs = cur ? s.resume[planKey(cur.id, next)] : undefined
  const week = (() => { const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d }) })()
  const goalName = s.fitGoal ? label(GOALS, GOAL_MAP[s.fitGoal] ?? 'fitness') : 'Not set yet'
  return (
    <div className="screen"><div className="col stagger" style={{ gap: 14 }}>
      <div className="topbar" style={{ margin: 0 }}><BackBtn onClick={nav.back} /></div>
      <div><h1 style={{ fontSize: 30 }}>{kindTitle(kind)}</h1><p className="muted" style={{ margin: '6px 0 0' }}>{kind === 'home' ? 'Your space. Your pace. Your progress.' : 'Train with purpose. Build strength step by step.'}</p></div>
      <div className="glass card col" style={{ gap: 10 }}>
        <div className="row between"><span className="muted">Main goal</span><b>{goalName}</b></div>
        <div className="row between"><span className="muted">Training level</span><b>{s.experience >= 0 ? ['Beginner', 'Intermediate', 'Advanced'][s.experience] : 'Not set yet'}</b></div>
        <div className="row between"><span className="muted">Days a week</span><b>{cur?.days ?? s.daysPerWeek}</b></div>
        <div className="row between"><span className="muted">Preferred place</span><b>{({ home: 'Home', gym: 'Gym', both: 'Both', unsure: 'Not sure yet' } as Record<string, string>)[s.place] ?? 'Not set yet'}</b></div>
      </div>
      {cur && sh ? (
        <div className="glass card col" style={{ gap: 8 }}>
          <span className="caps">Active plan</span>
          <div className="row" style={{ gap: 4, justifyContent: 'space-between' }} aria-label="This week">{week.map((d) => { const k = dayKey(d); const sched = (cur.weekdays ?? []).includes(d.getDay()); const done = s.workouts.some((w) => w.date === k && (w.type === (kind === 'gym' ? 'Gym Workout' : 'Home Workout'))); const isToday = k === dayKey(); const state = done ? 'Completed' : !sched ? 'Rest Day' : isToday ? (rs ? 'In Progress' : 'Available') : k < dayKey() ? 'Missed' : 'Not Started'; return <div key={k} className="col" style={{ alignItems: 'center', gap: 2, flex: 1, fontSize: 10 }} title={state}><b>{d.toLocaleDateString('en', { weekday: 'narrow' })}</b><span className="wk-play" style={{ width: 28, height: 28, background: done ? 'var(--c-success)' : isToday && sched ? 'var(--c-accent)' : undefined, color: done || (isToday && sched) ? 'var(--c-on-accent)' : undefined }}>{done ? <IconCheck /> : sched ? '•' : ''}</span><span className="muted" style={{ textAlign: 'center', lineHeight: 1.1 }}>{state}</span></div> })}</div>
          <b>{cur.programId ? cur.programId.replace(/_V\d+$/, '').replace(/_/g, ' ') : kindTitle(kind)}</b>
          <div className="row between"><span className="muted">{cur.done >= sh.total ? 'Plan complete' : rs ? `Session ${next}, move ${rs.item + 1} of ${rs.total}` : `Session ${next} of ${sh.total}`}</span><b className="num">{Math.round((cur.done / sh.total) * 100)}%</b></div>
          <div className="bar"><i style={{ width: `${Math.max(3, (cur.done / sh.total) * 100)}%` }} /></div>
        </div>
      ) : (
        <p className="muted" style={{ margin: 0 }}>No plan yet? No problem. Let's find your starting point.</p>
      )}
      <div className="col" style={{ gap: 10 }}>
        {cur ? <button className="btn primary block" onClick={() => nav.go({ n: 'hub', id: kind })}><IconPlay />Continue My Plan</button> : <button className="btn primary block" onClick={() => nav.go({ n: 'wizard', id: kind })}>Build My Plan</button>}
        {cur && <button className="btn block" onClick={() => (can.ok ? nav.go({ n: 'wizard', id: kind }) : nav.openUpgrade())}>Build a New Plan</button>}
        <button className="btn block" onClick={() => nav.tab('programs')}>Explore Workouts</button>
      </div>
    </div></div>
  )
}

const FOCUS_MAP: Record<string, FocusKey> = { chest: 'upper', back: 'upper', shoulders: 'upper', arms: 'upper', legs: 'lower', glutes: 'lower', core: 'core', full: 'full' }
const SLIDER_DEF: Record<string, number> = { sessionLen: 45, intensity: 6 }
const EFFORT = ['Very easy', 'Easy', 'Light', 'Steady', 'Moderate', 'Solid', 'Hard', 'Very hard', 'Brutal', 'All out']

function Field({ q, v, set, daysHint }: { q: Q; v: AnsVal | undefined; set: (v: AnsVal) => void; daysHint: number }) {
  if (q.type === 'slider') {
    const min = q.min ?? 0, max = q.max ?? 10, n = Number(v ?? min)
    const unit = q.unit === 'min' ? ' min' : ''
    return (
      <div className="pb-field glassy">
        <div className="row between"><span className="pb-lab">{q.label}</span><b className="num pb-val">{n}{unit}{q.id === 'intensity' ? ` · ${EFFORT[n - 1] ?? ''}` : ''}</b></div>
        <input className="pb-range" type="range" min={min} max={max} step={q.step ?? 1} value={n} aria-label={q.label} style={{ '--p': `${((n - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => set(Number(e.target.value))} />
      </div>
    )
  }
  if (q.type === 'two') {
    const o = q.options ?? []; const idx = o.findIndex((x) => x.k === v)
    return (
      <div className="pb-field glassy">
        <span className="pb-lab">{q.label}</span>
        <div className="pb-seg" role="group" aria-label={q.label}>
          <i className="pb-thumb" style={{ transform: `translateX(${Math.max(0, idx) * 100}%)`, opacity: idx < 0 ? 0 : 1 }} />
          {o.map((x) => <button key={x.k} aria-pressed={v === x.k} onClick={() => set(x.k)}>{x.t}</button>)}
        </div>
      </div>
    )
  }
  if (q.type === 'days') {
    const cur = (Array.isArray(v) ? v : []).map(Number)
    const toggle = (d: number) => set(cur.includes(d) ? cur.filter((x) => x !== d) : cur.length >= 6 ? cur : [...cur, d])
    return (
      <div className="pb-field glassy">
        <div className="row between"><span className="pb-lab">{q.label}</span><span className="pb-lab num">{cur.length} picked · aim for {daysHint}</span></div>
        <div className="pb-days" role="group" aria-label={q.label}>{DOW_ORDER.map((d) => <button key={d} aria-pressed={cur.includes(d)} aria-label={DOW[d]} onClick={() => toggle(d)}>{DOW[d].slice(0, 2)}</button>)}</div>
      </div>
    )
  }
  const o = q.options ?? []
  const multi = q.type === 'multi'
  const cur = multi ? (Array.isArray(v) ? v.map(String) : []) : []
  const click = (k: string, exclusive?: boolean) => {
    if (!multi) { set(k); return }
    if (exclusive) { set([k]); return }
    const base = cur.filter((x) => !o.find((p) => p.k === x)?.exclusive)
    set(base.includes(k) ? base.filter((x) => x !== k) : [...base, k])
  }
  return (
    <div className={`pb-opts${o.length >= 5 ? ' two' : ''}`} role={multi ? 'group' : 'radiogroup'} aria-label={q.label}>
      {o.map((x) => <button key={x.k} className="pb-opt" aria-pressed={multi ? cur.includes(x.k) : v === x.k} onClick={() => click(x.k, x.exclusive)}>{x.t}{x.hint ? <small>{x.hint}</small> : null}</button>)}
    </div>
  )
}

/** Plan builder: 13 questions across 11 screens, live "Your plan" sheet, save or edit, saved box. Route 'wizard'. */
export function Coach({ kind }: { kind: PlanKind }) {
  const s = useStore(); const nav = useNav(); const can = useCanCreate()
  const profile = useMemo(() => profileFrom(s), [s.fitGoal, s.gender, s.age, s.heightCm, s.weightKg, s.experience, s.level, s.daysPerWeek]) // eslint-disable-line react-hooks/exhaustive-deps
  const draft0 = s.planDraft?.[kind]
  const [ans, setAns] = useState<Ans>(() => draft0?.ans ?? {})
  const [step, setStep] = useState(() => Math.max(0, draft0?.step ?? 0))
  const [anim, setAnim] = useState('in-next')
  const [saved, setSaved] = useState<UserPlan | null>(null)
  const [edit, setEdit] = useState(false); const [upsell, setUpsell] = useState(false)
  const [flash, setFlash] = useState(false)
  const busy = useRef(false); const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }

  const screens = screensFor(kind, ans, profile)
  const total = screens.length
  const cur = Math.min(step, total)
  const screen: Screen | undefined = screens[cur]
  const built = useMemo(() => buildPlan(kind, profile, ans), [kind, profile, ans])

  const val = (q: Q): AnsVal | undefined => ans[q.id] ?? (q.type === 'slider' ? SLIDER_DEF[q.id] ?? q.min : q.type === 'days' ? defaultDays(profile.daysPerWeek) : undefined)
  const setQ = (q: Q, v: AnsVal) => setAns((a) => { const n: Ans = { ...a, [q.id]: v }; if (q.id === 'focus' && a.focus !== v) delete n.sub; return n })
  const ready = (sc: Screen) => sc.qs.every((q) => {
    const v = val(q)
    if (q.type === 'slider') return true
    if (q.type === 'days') return Array.isArray(v) && v.length >= 2 && v.length <= 6
    if (q.type === 'multi') return Array.isArray(v) && v.length > 0
    return v !== undefined && v !== ''
  })

  const go = (to: number, dir: 'next' | 'prev') => {
    if (busy.current) return
    busy.current = true
    setAnim(dir === 'next' ? 'out-next' : 'out-prev')
    later(() => { setStep(to); setAnim(dir === 'next' ? 'in-next' : 'in-prev'); busy.current = false }, 170)
  }
  const next = () => {
    if (!screen || !ready(screen)) return
    const a2: Ans = { ...ans }
    screen.qs.forEach((q) => { const v = val(q); if (v !== undefined) a2[q.id] = v })
    setAns(a2)
    setState((st) => ({ planDraft: { ...(st.planDraft ?? {}), [kind]: { ans: a2, step: cur + 1 } } }), true)
    setFlash(true); later(() => setFlash(false), 1300)
    go(cur + 1, 'next')
  }
  const back = () => { if (saved) { nav.tab('home'); return } if (cur === 0) nav.back(); else go(cur - 1, 'prev') }

  const save = () => {
    if (!can.ok) { setUpsell(true); return }
    const full = withDefaults(kind, ans, profile)
    const owned = Array.isArray(full.owned) ? full.owned.map(String) : []
    const now = Date.now()
    const p: UserPlan = {
      id: `up_${now.toString(36)}`, kind, goal: built.goal, equip: kind === 'gym' || owned.some((o) => o !== 'none') ? 'equip' : 'none', focus: FOCUS_MAP[String(full.focus)] ?? 'full',
      createdAt: now, done: 0, lastAt: now, programId: built.libId, programVersion: '2', exp: built.level, days: built.days, mins: built.mins, limited: built.limited, weekdays: built.weekdays,
      libId: built.libId, name: built.name, split: built.split, answers: full, tpl: built.tpl, tpl0: JSON.parse(JSON.stringify(built.tpl)) as UserPlan['tpl'], notes: built.notes, doctor: built.doctor, reasons: built.reasons,
      bucketLabel: `${built.buckets.height}, ${built.buckets.weight}`,
    }
    setState((st) => ({ plans: [...st.plans, p], planDraft: Object.fromEntries(Object.entries(st.planDraft ?? {}).filter(([k]) => k !== kind)) }))
    setSaved(p)
  }

  // ---- saved: compressed box + start bar ----
  if (saved) {
    const sp = s.plans.find((x) => x.id === saved.id) ?? saved
    return (
      <div className="screen nobar pd"><div className="col" style={{ gap: 14 }}>
        <div className="topbar"><BackBtn onClick={back} /></div>
        <div><span className="caps">{kindTitle(kind)}</span><h1 style={{ fontSize: 28, margin: '2px 0 0' }}>Your plan is saved</h1></div>
        <SavedBox plan={sp} onHome={() => nav.tab('home')} onEdit={() => setEdit(true)} onSchedule={() => { saveSchedule(sp, s.prefTime); nav.tab('progress') }} />
        <LgStart label="Start workout" onClick={() => nav.go({ n: 'planrun', id: sp.id, day: Math.min(sp.done + 1, planShape(sp).total) })} />
        {edit && <PlanEditor plan={sp} onClose={() => setEdit(false)} />}
      </div></div>
    )
  }

  const confirm = cur >= total
  const rows = (built.tpl[0]?.items ?? []).filter((i) => i.kind === 'main').slice(0, 4)
  const solid = confirm ? rows.length : Math.min(rows.length, Math.round((cur / total) * rows.length))
  const noteFor = (): string => {
    const n = built.notes
    const pick = screen?.health ? [...n].reverse().find((t) => /^(Because of|Please|Get written|Effort)/.test(t)) : n.find((t) => /^Because you want/.test(t))
    return pick ?? n[0] ?? 'Answer a few questions and this plan adapts to you, live.'
  }
  const last = cur === total - 1

  return (
    <div className="screen nobar pb">
      <div className="topbar"><BackBtn onClick={back} /></div>
      <div className="pb-prog">
        <div className="pb-bar" aria-hidden><i style={{ width: `${Math.max(4, ((confirm ? total : cur + 1) / total) * 100)}%` }} /></div>
        <span className="pb-step num" aria-live="polite">Step {Math.min(cur + 1, total)}/{total}</span>
      </div>
      <div className="pb-stage">
        <div key={cur} className={`pb-card ${anim}`}>
          {confirm ? (
            <div className="pb-confirm">
              <h1 className="pb-h big">Save your workout plan or edit it?</h1>
              <div className="pb-field glassy" style={{ minHeight: 0, gap: 6 }}>
                <b style={{ fontSize: 17 }}>{built.name}</b>
                <span className="muted" style={{ fontSize: 13 }}>{kindTitle(kind)} · {built.days} days a week · about {built.minutes} min</span>
                <span className="muted" style={{ fontSize: 12 }}>{built.split}</span>
              </div>
              <div className="pb-two">
                <button className="btn primary" onClick={save}><IconCheck />Save</button>
                <button className="btn" onClick={() => go(total - 1, 'prev')}>Edit</button>
              </div>
            </div>
          ) : screen && (
            <>
              <h1 className={`pb-h${screen.id === 'intro' ? ' big' : ''}`}>{screen.title}</h1>
              <p className="pb-sub">{screen.sub}</p>
              {screen.qs.map((q) => <Field key={q.id} q={q} v={val(q)} set={(v) => setQ(q, v)} daysHint={profile.daysPerWeek} />)}
            </>
          )}
        </div>
      </div>
      {!confirm && screen && (
        <div className="pb-cta">
          <button className="btn primary block" disabled={!ready(screen)} onClick={next}>{last ? 'Finish' : 'Continue'}<IconArrow /></button>
        </div>
      )}
      <div className={`pb-saved${flash ? ' on' : ''}`} aria-live="polite" style={{ alignSelf: 'center' }}><IconCheck />Answer saved</div>
      <div className="pb-sheet" aria-label="Your plan">
        <div className="pb-sheet-h"><b>Your plan</b><span className="num">{built.days} days · ~{built.minutes} min</span></div>
        <div className="pb-bubble">{noteFor()}</div>
        <div className="pb-rows">
          {rows.map((r, i) => i < solid
            ? <div key={`${r.exId}-${i}`} className="pb-row"><i /><b>{moveLabel(r.exId)}</b><em>{r.reps > 0 ? `${r.sets} × ${r.reps}` : `${r.sets} × ${r.seconds}s`}</em></div>
            : <div key={`p${i}`} className="pb-row pend"><i /><b>{moveLabel(r.exId)}</b><em>pending</em></div>)}
        </div>
      </div>
      {upsell && <UpsellSheet onClose={() => setUpsell(false)} />}
    </div>
  )
}

import { moveName } from '../lib/planbuilder'
const moveLabel = (id: string) => moveName(id)
