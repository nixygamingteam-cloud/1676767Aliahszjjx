import { SEED_EXERCISES, type Exercise } from './content'
import type { Session, SessionItem } from './engine'
import { answerRows, applyWeek, dayMinutes, weekOf, type Ans, type PlanDay } from './planbuilder'

export type PlanKind = 'gym' | 'home'
export type GoalKey = 'lose' | 'abs' | 'muscle' | 'endurance' | 'fitness' | 'strength' | 'mobility'
export type EquipKey = 'equip' | 'none'
export type FocusKey = 'full' | 'upper' | 'lower' | 'core'
export type UserPlan = { id: string; kind: PlanKind; goal: GoalKey; equip: EquipKey; focus: FocusKey; createdAt: number; done: number; lastAt: number
  programId?: string; programVersion?: string; exp?: number; days?: number; mins?: number; limited?: boolean; weekdays?: number[]
  /** Plan-builder data: library id, display name, answers given while building, current and original (for reset) week template, notes. */
  libId?: string; name?: string; split?: string; answers?: Ans; tpl?: PlanDay[]; tpl0?: PlanDay[]; notes?: string[]; doctor?: boolean; reasons?: string[]; bucketLabel?: string }
/** One trained day in the user's weekly schedule. dow: 0 = Sunday. session: index into the plan's week template. */
export type ScheduleDay = { id: string; planId: string; kind: PlanKind; dow: number; session: number; title: string; time: string }

export const MAX_FREE_PLANS = 1
export const MAX_PLANS = 3
export const PLAN_WEEKS = 8

export const GOALS: { k: GoalKey; label: string; hint: string }[] = [
  { k: 'lose', label: 'Lose weight', hint: 'Higher pace circuits that burn more.' },
  { k: 'abs', label: 'Get a six-pack', hint: 'Core-heavy sessions with cardio.' },
  { k: 'muscle', label: 'Build muscle', hint: 'Heavier sets with longer rests.' },
  { k: 'endurance', label: 'Boost stamina', hint: 'Longer rounds to build your engine.' },
  { k: 'fitness', label: 'General fitness', hint: 'A balanced mix of strength and conditioning.' },
  { k: 'strength', label: 'Improve strength', hint: 'Heavier, slower sets with full rests.' },
  { k: 'mobility', label: 'Improve mobility', hint: 'Controlled movement and stretching.' },
]
export const EQUIP: { k: EquipKey; label: string; hint: string }[] = [
  { k: 'equip', label: 'With equipment', hint: 'Dumbbells, bands, bench or a gym. Moves get harder and sets go up.' },
  { k: 'none', label: 'No equipment', hint: 'Just your body and a little floor space.' },
]
export const FOCUS: { k: FocusKey; label: string; hint: string }[] = [
  { k: 'full', label: 'Full body', hint: 'Everything, in balance.' },
  { k: 'upper', label: 'Upper body', hint: 'Chest, back, shoulders and arms.' },
  { k: 'lower', label: 'Lower body', hint: 'Legs and glutes.' },
  { k: 'core', label: 'Core and abs', hint: 'Belly, waist and lower back.' },
]
export const label = <T extends { k: string; label: string }>(l: T[], k: string) => l.find((x) => x.k === k)?.label ?? k

export const kindTitle = (k: PlanKind) => (k === 'gym' ? 'Gym Workout' : 'Home Workout')
export const planTitle = (p: UserPlan) => (p.name ? `${kindTitle(p.kind)} · ${p.name}` : `${kindTitle(p.kind)} · ${label(GOALS, p.goal)}`)

/** Answers given while building this plan, as label/value rows. Progress shows these per plan. */
export const planAnswerRows = (p: UserPlan): { label: string; value: string }[] => {
  const rows = answerRows(p.kind, p.answers)
  if (rows.length) return rows
  return [{ label: 'Goal', value: label(GOALS, p.goal) }, { label: 'Focus', value: label(FOCUS, p.focus) }, { label: 'Equipment', value: label(EQUIP, p.equip) }]
}

export function planShape(p: Pick<UserPlan, 'goal' | 'equip' | 'kind'>) {
  const q = p as Partial<UserPlan>
  const perWeek = q.days ?? (p.goal === 'muscle' ? 4 : p.goal === 'endurance' ? 3 : 4)
  const minutes = q.mins ?? (p.goal === 'endurance' ? 30 : p.goal === 'muscle' ? 40 : 30)
  return { perWeek, minutes, total: perWeek * PLAN_WEEKS }
}

const CATS: Record<FocusKey, string[][]> = {
  full: [['U', 'C'], ['L', 'F'], ['B', 'C', 'U'], ['L', 'C']],
  upper: [['U'], ['B', 'U'], ['U', 'C'], ['B', 'U']],
  lower: [['L'], ['L', 'F'], ['L'], ['L', 'C']],
  core: [['C'], ['C', 'B'], ['C', 'F'], ['C']],
}
const MAIN_SECONDS = { lose: [40, 20], abs: [40, 20], muscle: [45, 30], endurance: [50, 15], fitness: [40, 20], strength: [45, 40], mobility: [40, 10] } as const

const byId = new Map(SEED_EXERCISES.map((e) => [e.id, e]))
function bump(id: string, steps: number, ex: Map<string, Exercise>) {
  let cur = id
  for (let i = 0; i < steps; i++) { const h = ex.get(cur)?.harderId; if (!h) break; cur = h }
  return cur
}
function item(id: string, kind: SessionItem['kind'], sets: number, reps: number, seconds: number, rest: number, ex: Map<string, Exercise>): SessionItem {
  const e = ex.get(id) ?? byId.get(id)
  return { exId: id, sets, reps: e?.type === 'R' ? reps : 0, seconds: e?.type === 'T' ? seconds : 0, rest, kind }
}

/** Builds session n (1-based) of a plan. Pure: the same plan and n always give the same session. */
export function planSession(p: UserPlan, n: number, level: number, ex: Map<string, Exercise> = byId): Session {
  const sh = planShape(p)
  if (p.tpl && p.tpl.length) {
    const week = weekOf(n, sh.perWeek)
    const day = p.tpl[(n - 1) % p.tpl.length]
    const items = applyWeek(day.items, week, !!p.limited) as SessionItem[]
    return { title: `${p.name ?? planTitle(p)} · ${day.name}`, minutes: dayMinutes({ ...day, items: items as PlanDay['items'] }), phase: `Week ${week}`, items }
  }
  const week = Math.ceil(n / sh.perWeek), dayInWeek = ((n - 1) % sh.perWeek)
  const cats = CATS[p.focus][dayInWeek % 4]
  const pool = SEED_EXERCISES.filter((e) => (p.goal === 'mobility' ? ['M', 'W'].includes(e.category) : cats.includes(e.category)) && (p.goal !== 'muscle' || e.category !== 'F')).map((e) => e.id)
  const [work, rest] = MAIN_SECONDS[p.goal]
  const equipBoost = p.equip === 'equip' ? 1 : 0
  const lv = p.exp !== undefined ? [0, 2, 4][Math.max(0, Math.min(2, p.exp))] : level
  const shift = Math.min(3, (lv >= 4 ? 2 : lv >= 2 ? 1 : 0) + equipBoost + (week > 4 ? 1 : 0))
  const count = Math.max(3, Math.min(8, Math.round((sh.minutes - 8) / 4)))
  const sets = (p.goal === 'muscle' || p.goal === 'strength' ? 4 : 3) + (week > 4 && !p.limited ? 1 : 0) - (p.goal === 'endurance' ? 1 : 0)
  const reps = p.goal === 'muscle' ? 8 + (week % 3) : p.goal === 'strength' ? 6 : p.goal === 'endurance' ? 16 : 12
  const start = (n * 3 + week) % pool.length
  const picks: string[] = []
  for (let i = 0; i < pool.length && picks.length < Math.min(count, pool.length); i++) picks.push(pool[(start + i) % pool.length])
  const warm = ['W01', 'W02', 'W04'].map((id) => item(id, 'warm', 1, 10, 30, 5, ex))
  const cool = ['M01', 'M03'].map((id) => item(id, 'cool', 1, 10, 30, 5, ex))
  const main = picks.map((id) => item(bump(id, shift, ex), 'main', Math.max(2, sets), reps, work, rest, ex))
  return { title: `${planTitle(p)} · Session ${n}`, minutes: sh.minutes, phase: `Week ${week}`, items: [...warm, ...main, ...cool] }
}
export const planKey = (id: string, n: number) => `plan:${id}:${n}`
