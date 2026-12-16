import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import '../styles/plans.css'
import { loc } from '../lib/content'
import { dayKey } from '../lib/engine'
import { clearResumePrefix, getExercises, getQuicks, setState, useStore } from '../lib/store'
import { GOALS, FOCUS, MAX_PLANS, PLAN_WEEKS, label, kindTitle, planKey, planSession, planShape, planTitle, type PlanKind, type UserPlan } from '../lib/plans'
import { CATALOG, DOW, DOW_ORDER, PROGRESSION, dayMinutes, dowLabel, moveName, type PlanDay, type PlanItem } from '../lib/planbuilder'
import { dailyFor, dailyIndex } from '../lib/daily'
import { moveScheduleDay, removeScheduleDay, saveSchedule, scheduleOf, scheduleOfPlan, setScheduleTime, toggleDaily } from '../lib/schedule'
import { softTap } from '../lib/haptic'
import { BackBtn, Empty, Sheet, useNav } from './ui'
import { IconClock, IconDumbbell, IconPlay, IconRepeat } from './icons'

const Dots = () => <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>

export const plansOf = (plans: UserPlan[], kind: PlanKind) => plans.filter((p) => p.kind === kind).sort((a, b) => b.lastAt - a.lastAt || b.createdAt - a.createdAt)
const nextSession = (p: UserPlan) => Math.min(p.done + 1, planShape(p).total)
const finished = (p: UserPlan) => p.done >= planShape(p).total
const planName = (p: UserPlan) => p.name ?? `${label(GOALS, p.goal)} · ${label(FOCUS, p.focus)}`
const fmtSets = (i: PlanItem) => (i.reps > 0 ? `${i.sets} × ${i.reps}` : `${i.sets} × ${i.seconds}s`)
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const removeResume = (id: string) => clearResumePrefix(`plan:${id}:`)

export const resetPlan = (id: string) => { removeResume(id); setState((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, done: 0, lastAt: Date.now() } : p)) })) }
export const deletePlan = (id: string) => { removeResume(id); setState((s) => ({ plans: s.plans.filter((p) => p.id !== id), schedule: (s.schedule ?? []).filter((d) => d.planId !== id) })) }

function Back() { const nav = useNav(); return <div className="topbar"><BackBtn onClick={nav.back} /></div> }

/** Does this person get to create another plan? Free accounts get one, Plus gets three. */
export function useCanCreate() {
  const s = useStore()
  const limit = s.isPremium ? MAX_PLANS : 1
  return { ok: s.plans.length < limit, limit, premiumFull: s.isPremium && s.plans.length >= MAX_PLANS }
}

/** Gym Workout / Home Workout buttons: straight to the plan if there is one, otherwise straight into the builder. */
export function startPlanFlow(nav: ReturnType<typeof useNav>, plans: UserPlan[], kind: PlanKind) {
  const mine = plansOf(plans, kind)[0]
  nav.go(mine ? { n: 'plan', id: mine.id } : { n: 'wizard', id: kind })
}

/** Fixed liquid-glass Start bar. Rendered in the body so scrolling and transforms never move it. */
export function LgStart({ label: text, onClick }: { label: string; onClick: () => void }) {
  const [ok, setOk] = useState(false)
  useEffect(() => setOk(true), [])
  return ok ? createPortal(<div className="startbar"><button className="btn lgstart" onClick={onClick}><IconPlay />{text}</button></div>, document.body) : null
}

/** A glowing button that brings people back into a plan they already built. */
function PlanButton({ p, onOpen, onMenu }: { p: UserPlan; onOpen: () => void; onMenu: () => void }) {
  const sh = planShape(p)
  const pct = Math.round((p.done / sh.total) * 100)
  const s = useStore()
  const rs = s.resume[planKey(p.id, nextSession(p))]
  return (
    <div className="planbtn glow">
      <button className="planbtn-main" onClick={onOpen}>
        <span className="caps">{kindTitle(p.kind)}</span>
        <b>{planName(p)}</b>
        <span className="muted">{finished(p) ? 'Plan complete' : rs ? `Continue session ${nextSession(p)}, move ${rs.item + 1} of ${rs.total}` : `Session ${nextSession(p)} of ${sh.total}`}</span>
        <div className="bar"><i style={{ width: `${Math.max(3, pct)}%` }} /></div>
      </button>
      <button className="dots" aria-label="Plan options" onClick={onMenu}><Dots /></button>
    </div>
  )
}

function UpsellSheet({ onClose }: { onClose: () => void }) {
  const nav = useNav(); const can = useCanCreate()
  return (
    <Sheet label="More plans" onClose={onClose}>
      <h3>{can.premiumFull ? "You're at 3 plans" : 'More plans come with Pro'}</h3>
      <p className="muted" style={{ margin: 0 }}>{can.premiumFull ? 'Delete or reset one of your plans to make room for a new one.' : 'Free accounts keep one plan. Pro lets you run three at the same time.'}</p>
      {!can.premiumFull && <button className="btn primary block" onClick={() => { onClose(); nav.go({ n: 'upgrade' }) }}>See Pro</button>}
    </Sheet>
  )
}
export { UpsellSheet }

function PlanMenu({ p, onClose }: { p: UserPlan; onClose: () => void }) {
  const nav = useNav()
  const [confirm, setConfirm] = useState<'' | 'reset' | 'delete'>('')
  if (confirm) return (
    <Sheet label="Are you sure?" onClose={onClose}>
      <h3>{confirm === 'reset' ? 'Reset this plan?' : 'Delete this plan?'}</h3>
      <p className="muted" style={{ margin: 0 }}>{confirm === 'reset' ? 'Your progress in this plan goes back to the start. This cannot be undone.' : 'The plan and all of its progress will be removed. This cannot be undone.'}</p>
      <button className="btn red block" onClick={() => { if (confirm === 'reset') resetPlan(p.id); else deletePlan(p.id); onClose() }}>{confirm === 'reset' ? 'Yes, reset it' : 'Yes, delete it'}</button>
      <button className="btn block" onClick={() => setConfirm('')}>No, keep it</button>
    </Sheet>
  )
  return (
    <Sheet label="Plan options" onClose={onClose}>
      <h3>{planTitle(p)}</h3>
      <button className="btn block" onClick={() => { onClose(); nav.go({ n: 'plan', id: p.id }) }}>Details</button>
      <button className="btn block" onClick={() => setConfirm('reset')}>Reset progress</button>
      <button className="btn red block" onClick={() => setConfirm('delete')}>Delete plan</button>
    </Sheet>
  )
}

export function PlanHub({ kind }: { kind: PlanKind }) {
  const s = useStore(); const nav = useNav()
  const [menu, setMenu] = useState<UserPlan | null>(null)
  const [upsell, setUpsell] = useState(false)
  const list = plansOf(s.plans, kind)
  const can = useCanCreate()
  return (
    <div className="screen"><Back /><div className="col stagger">
      <div><span className="caps">Your plans</span><h1 style={{ fontSize: 30 }}>{kindTitle(kind)}</h1></div>
      {list.map((p) => <PlanButton key={p.id} p={p} onOpen={() => nav.go({ n: 'plan', id: p.id })} onMenu={() => setMenu(p)} />)}
      {!list.length && <Empty title="No plan yet" text="Answer a few questions and we'll build one for you." action="Build my plan" onAction={() => nav.go({ n: 'wizard', id: kind })} />}
      {list.length > 0 && <button className="btn block" onClick={() => (can.ok ? nav.go({ n: 'wizard', id: kind }) : setUpsell(true))}>+ New plan</button>}
      <span className="muted" style={{ fontSize: 13 }}>{s.plans.length} of {can.limit} plans used{s.isPremium ? '' : '. Pro unlocks up to 3.'}</span>
      {menu && <PlanMenu p={menu} onClose={() => setMenu(null)} />}
      {upsell && <UpsellSheet onClose={() => setUpsell(false)} />}
    </div></div>
  )
}

// ---------------------------------------------------------------------------
// Saved plan box: fixed 1:1, compressed details, three fixed buttons.
// ---------------------------------------------------------------------------
export function SavedBox({ plan, onHome, onEdit, onSchedule }: { plan: UserPlan; onHome: () => void; onEdit: () => void; onSchedule: () => void }) {
  const tpl = plan.tpl ?? []
  const sh = planShape(plan)
  const first = tpl[0]
  const mainOf = (d: PlanDay) => d.items.filter((i) => i.kind === 'main')
  const sample = first ? mainOf(first).slice(0, 4).map((i) => `${moveName(i.exId)} ${fmtSets(i)}`).join(', ') : ''
  const mins = tpl.length ? Math.round(tpl.reduce((a, d) => a + dayMinutes(d), 0) / tpl.length) : sh.minutes
  return (
    <div className="sb-box glassy">
      <div className="sb-body">
        <h2>{planName(plan)}</h2>
        <p className="muted">{kindTitle(plan.kind)}{plan.split ? ` · ${plan.split}` : ''}</p>
        <p><span className="k">Days:</span> {dowLabel(plan.weekdays ?? [])} · about {mins} min each</p>
        <p><span className="k">Goal:</span> {label(GOALS, plan.goal)} · <span className="k">Level:</span> {['Beginner', 'Intermediate', 'Advanced'][plan.exp ?? 0]}</p>
        {tpl.length > 0 && <p><span className="k">Week:</span> {tpl.map((d, i) => `${i + 1}. ${d.name} (${mainOf(d).length} moves)`).join(' · ')}</p>}
        {sample && <p><span className="k">Day 1:</span> warm-up {first.items.filter((i) => i.kind === 'warm').length}, main {mainOf(first).length}, cool-down {first.items.filter((i) => i.kind === 'cool').length}. {sample}.</p>}
        <p><span className="k">{PLAN_WEEKS} weeks:</span> base, more reps, deload in week 4, more sets, peak in week 8.</p>
        {(plan.notes ?? []).slice(0, 3).map((n) => <p key={n} className="sb-note">• {n}</p>)}
      </div>
      <div className="sb-btns">
        <button className="btn" onClick={onHome}>Back to home</button>
        <button className="btn" onClick={onEdit}>Edit plan</button>
        <button className="btn primary" onClick={onSchedule}>Schedule</button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Plan editor: change sets, reps, rest, remove or add moves. Save or Reset to the generated plan.
// ---------------------------------------------------------------------------
const SECTIONS: { k: PlanItem['kind']; t: string }[] = [{ k: 'warm', t: 'Warm-up' }, { k: 'main', t: 'Main work' }, { k: 'cool', t: 'Cool-down' }]
const ALL_MOVES = [...CATALOG.values()].sort((a, b) => a.name.en.localeCompare(b.name.en))

function Stepper({ label: l, value, unit, onChange, min, max, step }: { label: string; value: number; unit?: string; onChange: (n: number) => void; min: number; max: number; step: number }) {
  return (
    <div className="pe-step">{l}
      <div>
        <button aria-label={`Less ${l}`} onClick={() => onChange(Math.max(min, value - step))}>−</button>
        <span>{value}{unit}</span>
        <button aria-label={`More ${l}`} onClick={() => onChange(Math.min(max, value + step))}>+</button>
      </div>
    </div>
  )
}

export function PlanEditor({ plan, onClose }: { plan: UserPlan; onClose: () => void }) {
  const [draft, setDraft] = useState<PlanDay[]>(() => clone(plan.tpl ?? []))
  const [di, setDi] = useState(0)
  const day = draft[Math.min(di, Math.max(0, draft.length - 1))]
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [onClose])
  if (!day) return null
  const patchDay = (fn: (items: PlanItem[]) => PlanItem[]) => setDraft((d) => d.map((x, i) => (i === di ? { ...x, items: fn(x.items) } : x)))
  const upd = (k: number, patch: Partial<PlanItem>) => patchDay((items) => items.map((it, j) => (j === k ? { ...it, ...patch } : it)))
  const del = (k: number) => patchDay((items) => (items[k].kind === 'main' && items.filter((i) => i.kind === 'main').length <= 1 ? items : items.filter((_, j) => j !== k)))
  const add = (id: string) => {
    const ex = CATALOG.get(id)
    if (!ex) return
    const it: PlanItem = { exId: id, sets: ex.defaults.sets, reps: ex.type === 'R' ? ex.defaults.reps : 0, seconds: ex.type === 'T' ? ex.defaults.seconds : 0, rest: ex.defaults.rest, kind: 'main' }
    patchDay((items) => { const at = items.map((i) => i.kind).lastIndexOf('main'); return [...items.slice(0, at + 1), it, ...items.slice(at + 1)] })
  }
  const save = () => { setState((s) => ({ plans: s.plans.map((p) => (p.id === plan.id ? { ...p, tpl: draft } : p)) })); onClose() }
  const reset = () => { const o = clone(plan.tpl0 ?? plan.tpl ?? []); setDraft(o); setState((s) => ({ plans: s.plans.map((p) => (p.id === plan.id ? { ...p, tpl: o } : p)) })) }
  return createPortal(
    <div className="pe-back" onClick={onClose}>
      <div className="pe" role="dialog" aria-modal="true" aria-label="Edit plan" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><b style={{ fontSize: 18 }}>Edit plan</b><span className="muted num" style={{ fontSize: 12 }}>~{dayMinutes(day)} min</span></div>
        <div className="pe-tabs">{draft.map((_d, i) => <button key={i} aria-pressed={i === di} onClick={() => setDi(i)}>{`Day ${i + 1}`}</button>)}</div>
        <div className="pe-list">
          <b style={{ fontSize: 15 }}>{day.name}</b>
          {SECTIONS.map((sec) => (
            <div key={sec.k} className="col" style={{ gap: 8 }}>
              <span className="pe-sech">{sec.t}</span>
              {day.items.map((it, k) => it.kind !== sec.k ? null : (
                <div key={`${it.exId}-${k}`} className="pe-row glassy">
                  <div className="pe-row-h"><span>{moveName(it.exId)}</span><button className="pe-x" aria-label={`Remove ${moveName(it.exId)}`} onClick={() => del(k)}>×</button></div>
                  <div className="pe-steps">
                    <Stepper label="Sets" value={it.sets} min={1} max={8} step={1} onChange={(n) => upd(k, { sets: n })} />
                    {it.reps > 0 ? <Stepper label="Reps" value={it.reps} min={1} max={50} step={1} onChange={(n) => upd(k, { reps: n })} /> : <Stepper label="Time" unit="s" value={it.seconds} min={5} max={1800} step={5} onChange={(n) => upd(k, { seconds: n })} />}
                    <Stepper label="Rest" unit="s" value={it.rest} min={0} max={300} step={5} onChange={(n) => upd(k, { rest: n })} />
                  </div>
                </div>))}
            </div>))}
          <select className="pe-add" aria-label="Add a move" value="" onChange={(e) => { if (e.target.value) add(e.target.value) }}>
            <option value="">+ Add a move to main work</option>
            {ALL_MOVES.filter((m) => m.category !== 'W' && m.category !== 'M').map((m) => <option key={m.id} value={m.id}>{m.name.en}</option>)}
          </select>
        </div>
        <div className="pe-foot">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={reset}>Reset</button>
          <button className="btn primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>, document.body)
}

// ---------------------------------------------------------------------------
// Schedule: orderly weekly schedule, stored in state (s.schedule). Days are editable.
// ---------------------------------------------------------------------------
/** Editable weekly schedule. Pass a planId for one plan, or nothing for every plan. Progress can render this directly. */
export function ScheduleEditor({ planId }: { planId?: string }) {
  const s = useStore()
  const list = planId ? scheduleOfPlan(s, planId) : scheduleOf(s)
  if (!list.length) return <p className="muted" style={{ margin: 0 }}>No schedule yet. Open a plan and tap Schedule.</p>
  return (
    <div className="sb">
      {list.map((d) => {
        const taken = new Set(list.filter((x) => x.planId === d.planId && x.id !== d.id).map((x) => x.dow))
        const plan = s.plans.find((p) => p.id === d.planId)
        return (
          <div key={d.id} className="sb-row glassy">
            <div className="sb-row-h"><span>{d.title}{!planId && plan ? <small className="muted"> · {kindTitle(plan.kind)}</small> : null}</span>
              <span className="row" style={{ gap: 6 }}>
                <input className="sb-time" type="time" aria-label={`Time for ${d.title}`} value={d.time} onChange={(e) => setScheduleTime(d.id, e.target.value || d.time)} />
                {list.filter((x) => x.planId === d.planId).length > 1 && <button className="pe-x" aria-label={`Remove ${d.title}`} onClick={() => removeScheduleDay(d.id)}>×</button>}
              </span></div>
            <div className="sb-dows" role="group" aria-label={`Day for ${d.title}`}>
              {DOW_ORDER.map((dow) => <button key={dow} aria-pressed={d.dow === dow} disabled={taken.has(dow)} style={taken.has(dow) ? { opacity: 0.35 } : undefined} onClick={() => moveScheduleDay(d.id, dow)}>{DOW[dow].slice(0, 2)}</button>)}
            </div>
          </div>)
      })}
    </div>
  )
}

export function ScheduleSheet({ plan, onClose }: { plan: UserPlan; onClose: () => void }) {
  const nav = useNav(); const s = useStore()
  useEffect(() => { if (!scheduleOfPlan(s, plan.id).length) saveSchedule(plan, s.prefTime) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet label="Schedule" onClose={onClose}>
      <h3>Your schedule</h3>
      <p className="muted" style={{ margin: 0 }}>Built from your training days. Tap a day to move a session. It also shows up in Progress.</p>
      <ScheduleEditor planId={plan.id} />
      <button className="btn primary block" onClick={() => { onClose(); nav.tab('progress') }}>See it in Progress</button>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Plan page
// ---------------------------------------------------------------------------
export function PlanDetail({ id }: { id: string }) {
  const s = useStore(); const nav = useNav()
  const p = s.plans.find((x) => x.id === id)
  const [menu, setMenu] = useState(false)
  const [edit, setEdit] = useState(false)
  const [open, setOpen] = useState(-1)
  if (!p) return <div className="screen"><Back /><Empty title="Plan not found" text="It may have been deleted." action="Go home" onAction={() => nav.tab('home')} /></div>
  const sh = planShape(p)
  const exs = getExercises(s)
  const n = nextSession(p)
  const sess = planSession(p, n, s.level, exs)
  const rs = s.resume[planKey(p.id, n)]
  const pct = Math.round((p.done / sh.total) * 100)
  const tpl = p.tpl ?? []
  const go = () => (finished(p) ? resetPlan(p.id) : nav.go({ n: 'planrun', id: p.id, day: n }))
  const name = (exId: string) => { const e = exs.get(exId); return e ? loc(e.name, 'en') : moveName(exId) }
  const sections = SECTIONS.map((sec) => ({ ...sec, items: sess.items.filter((i) => i.kind === sec.k) }))
  return (
    <div className="screen nobar pd"><div className="col" style={{ gap: 14 }}>
      <Back />
      <div className="col" style={{ gap: 6 }}>
        <span className="caps">{kindTitle(p.kind)}{p.split ? ` · ${p.split}` : ''}</span>
        <h1>{planName(p)}</h1>
        <div className="pd-chips">
          <span className="pd-chip glassy"><IconClock />{sess.minutes} min</span>
          <span className="pd-chip glassy"><IconDumbbell />{sess.items.filter((i) => i.kind === 'main').length} main moves</span>
          <span className="pd-chip glassy"><IconRepeat />{sh.perWeek}× a week</span>
        </div>
      </div>
      <div className="pd-sec glassy">
        <div className="row between"><span>{finished(p) ? 'Plan complete' : rs ? `Session ${n}, move ${rs.item + 1} of ${rs.total}` : `Session ${n} of ${sh.total}`}</span><b className="num">{pct}%</b></div>
        <div className="bar"><i style={{ width: `${Math.max(3, pct)}%` }} /></div>
        <span className="muted" style={{ fontSize: 12 }}>{sess.phase} · {sess.title}</span>
      </div>
      <div className="pd-two">
        <button className="btn" onClick={() => setEdit(true)} disabled={!tpl.length}>Edit plan</button>
        <button className="btn" onClick={() => { if (!scheduleOfPlan(s, p.id).length) saveSchedule(p, s.prefTime); nav.tab('progress') }} disabled={!tpl.length}>Schedule</button>
        <button className="btn" onClick={() => setMenu(true)}>Options</button>
      </div>
      {sections.map((sec) => sec.items.length > 0 && (
        <div key={sec.k} className="pd-sec glassy">
          <span className="caps">{sec.t} · {sec.items.length} {sec.items.length === 1 ? 'move' : 'moves'}</span>
          {sec.items.map((it, k) => { const note = (it as PlanItem).note; return (
            <div key={k} className="pd-line"><b>{name(it.exId)}{note ? <small>{note}</small> : null}</b><em>{fmtSets(it as PlanItem)}{it.rest > 5 ? ` · rest ${it.rest}s` : ''}</em></div>) })}
        </div>))}
      {tpl.length > 1 && (
        <div className="col" style={{ gap: 8 }}>
          <span className="caps">Your week</span>
          {tpl.map((d, i) => (
            <button key={i} className="pd-day glassy" aria-pressed={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <b>Day {i + 1}. {d.name}</b><em style={{ fontStyle: 'normal', opacity: 0.75, fontSize: 13 }}>{d.items.filter((x) => x.kind === 'main').length} moves · ~{dayMinutes(d)} min</em>
            </button>))}
          {open >= 0 && tpl[open] && <div className="pd-sec glassy">{tpl[open].items.filter((x) => x.kind === 'main').map((it, k) => <div key={k} className="pd-line"><b>{moveName(it.exId)}</b><em>{fmtSets(it)}</em></div>)}</div>}
        </div>)}
      {(p.notes?.length ?? 0) > 0 && (
        <div className="pd-sec glassy"><span className="caps">Made for you</span>{p.notes!.map((t) => <p key={t} style={{ margin: 0, fontSize: 13 }}>{t}</p>)}
          {p.doctor && <p style={{ margin: 0, fontSize: 12 }} className="muted">This plan is general fitness guidance, not medical advice. Check with a doctor if anything feels wrong.</p>}</div>)}
      {tpl.length > 0 && <div className="pd-sec glassy"><span className="caps">{PLAN_WEEKS} week progression</span>{PROGRESSION.map((t) => <p key={t} style={{ margin: 0, fontSize: 13 }}>{t}</p>)}</div>}
      <LgStart label={finished(p) ? 'Start this plan again' : rs ? `Continue · move ${rs.item + 1} of ${rs.total}` : 'Start workout'} onClick={go} />
      {menu && <PlanMenu p={p} onClose={() => setMenu(false)} />}
      {edit && <PlanEditor plan={p} onClose={() => setEdit(false)} />}
    </div></div>
  )
}

// ---------------------------------------------------------------------------
// Today: both plans in one 1:1 box, then 3 small daily tasks that change every day.
// ---------------------------------------------------------------------------
const COLORS = ['#2fd07a', '#ffb23f', '#7b6cff', '#ff6b8b', '#4cc9f0', '#ffffff']
function Burst() {
  const parts = useMemo(() => Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + (i % 2 ? 0.18 : 0); const d = 32 + ((i * 7) % 28); return { x: Math.cos(a) * d, y: Math.sin(a) * d - 6, r: (i * 53) % 360, c: COLORS[i % COLORS.length], dot: i % 3 === 0 } }), [])
  return <>{parts.map((q, i) => <i key={i} aria-hidden className={`cf${q.dot ? ' dot' : ''}`} style={{ '--x': `${q.x}px`, '--y': `${q.y}px`, '--r': `${q.r}deg`, '--c': q.c } as CSSProperties} />)}</>
}
function Check({ on, onToggle, text }: { on: boolean; onToggle: () => void; text: string }) {
  const [fx, setFx] = useState(0)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  return (
    <button className="ck" role="checkbox" aria-checked={on} aria-label={text} onClick={() => { if (!on) { softTap(); setFx((v) => v + 1); window.clearTimeout(t.current); t.current = window.setTimeout(() => setFx(0), 900) } onToggle() }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7" /></svg>
      {fx > 0 && <Burst key={fx} />}
    </button>
  )
}

export function TodayPlans({ initial: _initial }: { initial?: string }) {
  const s = useStore(); const nav = useNav()
  const key = dayKey()
  const ticks = s.dailyDone?.[key] ?? []
  const tasks = dailyFor()
  const quicks = getQuicks(s)
  const quick = quicks.length ? quicks[dailyIndex() % quicks.length] : undefined
  const exs = getExercises(s)
  const panel = (kind: PlanKind) => {
    const p = plansOf(s.plans, kind)[0]
    if (!p) return (
      <div className="tp-plan glassy">
        <span className="caps">{kindTitle(kind)}</span>
        <div className="tp-empty">No workout plan created yet</div>
        <button className="btn sm" onClick={() => nav.go({ n: 'wizard', id: kind })}>Create plan</button>
      </div>)
    const n = nextSession(p)
    const sess = planSession(p, n, s.level, exs)
    return (
      <div className="tp-plan glassy">
        <span className="caps">{kindTitle(kind)}</span>
        <div><b>{planName(p)}</b><br /><small>{finished(p) ? 'Plan complete. Start again?' : `Session ${n} · ~${sess.minutes} min · ${sess.items.filter((i) => i.kind === 'main').length} main moves`}</small></div>
        <button className="btn sm primary" onClick={() => { if (finished(p)) resetPlan(p.id); nav.go({ n: 'planrun', id: p.id, day: finished(p) ? 1 : n }) }}><IconPlay />Start</button>
      </div>)
  }
  return (
    <div className="screen nobar tp"><div className="col" style={{ gap: 14 }}>
      <Back />
      <div><span className="caps">Today</span><h1 style={{ fontSize: 30, margin: '2px 0 0' }}>Today's plan</h1></div>
      <div className="tp-box glassy">{panel('gym')}{panel('home')}</div>
      <div className="tp-prog"><span className="caps">Today's little wins</span><b className="num" style={{ fontSize: 13 }}>{ticks.filter((i) => i < 3).length} of 3 done</b></div>
      <div className="tp-tasks">
        {tasks.map((t, i) => { const on = ticks.includes(i); return (
          <div key={i} className={`tp-task glassy${on ? ' done' : ''}`}><span>{t}</span><Check on={on} text={t} onToggle={() => toggleDaily(i, key)} /></div>) })}
        {quick && <div className="tp-task glassy"><span>Feeling energetic? Try the {loc(quick.title, 'en')} quick workout, {quick.minutes} minutes.</span><button className="btn sm" onClick={() => nav.go({ n: 'preview', id: quick.id })}>Start</button></div>}
      </div>
      <div className="tp-foot">
        <button className="btn" onClick={nav.back}>Back</button>
        <button className="btn" onClick={() => nav.tab('home')}>Back to home</button>
      </div>
    </div></div>
  )
}

