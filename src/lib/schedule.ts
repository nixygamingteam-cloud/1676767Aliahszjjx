import { dayKey } from './engine'
import { DOW_ORDER } from './planbuilder'
import type { ScheduleDay, UserPlan } from './plans'
import { getStateSnapshot, setState, type State } from './store'

const TIMES: Record<string, string> = { morning: '07:00', afternoon: '13:00', evening: '18:30', night: '21:00' }
export const timeFor = (prefTime: string) => TIMES[prefTime] ?? '18:00'
const byWeek = (a: ScheduleDay, b: ScheduleDay) => DOW_ORDER.indexOf(a.dow) - DOW_ORDER.indexOf(b.dow) || a.time.localeCompare(b.time)

/** Weekly schedule of one plan, built from its chosen training days. Pure. */
export function buildSchedule(plan: UserPlan, prefTime = ''): ScheduleDay[] {
  const tpl = plan.tpl ?? []
  const days = [...(plan.weekdays?.length ? plan.weekdays : [1, 3, 5])].sort((a, b) => DOW_ORDER.indexOf(a) - DOW_ORDER.indexOf(b))
  return days.map((dow, i) => ({
    id: `${plan.id}:${dow}`, planId: plan.id, kind: plan.kind, dow, session: tpl.length ? i % tpl.length : i,
    title: tpl.length ? tpl[i % tpl.length].name : `Session ${i + 1}`, time: timeFor(prefTime),
  }))
}

/** All schedule days sorted Monday first. Progress renders this. */
export const scheduleOf = (s: Pick<State, 'schedule'>): ScheduleDay[] => [...(s.schedule ?? [])].sort(byWeek)
export const scheduleOfPlan = (s: Pick<State, 'schedule'>, planId: string) => scheduleOf(s).filter((d) => d.planId === planId)

const syncWeekdays = (plans: UserPlan[], schedule: ScheduleDay[]) => plans.map((p) => { const d = schedule.filter((x) => x.planId === p.id).map((x) => x.dow); return d.length ? { ...p, weekdays: [...new Set(d)].sort() } : p })

/** Creates (or replaces) the schedule for a plan and stores it in state. */
export function saveSchedule(plan: UserPlan, prefTime = '') {
  const fresh = buildSchedule(plan, prefTime)
  setState((s) => { const schedule = [...(s.schedule ?? []).filter((d) => d.planId !== plan.id), ...fresh]; return { schedule, plans: syncWeekdays(s.plans, schedule) } })
  return fresh
}
/** Moves one scheduled session to another weekday (days stay unique per plan). */
export function moveScheduleDay(id: string, dow: number) {
  setState((s) => {
    const cur = (s.schedule ?? []).find((d) => d.id === id)
    if (!cur || (s.schedule ?? []).some((d) => d.planId === cur.planId && d.dow === dow && d.id !== id)) return {}
    const schedule = (s.schedule ?? []).map((d) => (d.id === id ? { ...d, dow, id: `${d.planId}:${dow}` } : d))
    return { schedule, plans: syncWeekdays(s.plans, schedule) }
  })
}
export function setScheduleTime(id: string, time: string) { setState((s) => ({ schedule: (s.schedule ?? []).map((d) => (d.id === id ? { ...d, time } : d)) })) }
export function removeScheduleDay(id: string) {
  setState((s) => { const schedule = (s.schedule ?? []).filter((d) => d.id !== id); return { schedule, plans: syncWeekdays(s.plans, schedule) } })
}

// ---- daily tasks ----
export const dailyTicks = (s: Pick<State, 'dailyDone'>, day = dayKey()) => s.dailyDone?.[day] ?? []
export function toggleDaily(i: number, day = dayKey()) {
  setState((s) => {
    const cur = s.dailyDone?.[day] ?? []
    const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]
    const keep = Object.fromEntries(Object.entries(s.dailyDone ?? {}).sort(([a], [b]) => a.localeCompare(b)).slice(-60))
    return { dailyDone: { ...keep, [day]: next } }
  })
  return !(getStateSnapshot().dailyDone?.[day] ?? []).includes(i) ? false : true
}
