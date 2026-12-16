import { PROGRAMS, QUICKS, SEED_EXERCISES, type Exercise, type Program } from './content'

export const LEVELS = ['Fox', 'Wolf', 'Eagle', 'Tiger', 'Lion', 'Dragon'] as const
export const LEVEL_GLYPH = ['◇', '◈', '⬢', '⬣', '✦', '♛']
export type XpConfig = { thresholds: number[]; base: number; perMinute: number; cap: number; streakBonusPerWeek: number; streakBonusMax: number; missPenalty: number; comeback: number; dropPct: number }
export const DEFAULT_XP: XpConfig = { thresholds: [0, 600, 1800, 4000, 8000, 15000], base: 40, perMinute: 3, cap: 140, streakBonusPerWeek: 0.1, streakBonusMax: 0.5, missPenalty: 30, comeback: 25, dropPct: 0.15 }

export const levelForXp = (xp: number, c = DEFAULT_XP) => { let l = 0; c.thresholds.forEach((t, i) => { if (xp >= t) l = i }); return l }

export function sessionXp(activeMinutes: number, streak: number, c = DEFAULT_XP) {
  const raw = Math.min(c.cap, c.base + c.perMinute * activeMinutes)
  const bonus = Math.min(c.streakBonusMax, Math.floor(streak / 7) * c.streakBonusPerWeek)
  return Math.round(raw * (1 + bonus))
}

export type Progress = { xp: number; level: number; streak: number; lastActiveDate: string; freezeLastUsed: string; lastDropDate: string; lastEvalDate?: string }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5)

/** Runs on app open. Missed days cost XP; one auto Streak Freeze per rolling 7 days absorbs the first miss. */
export function evaluateOpen(p: Progress, today: string, c = DEFAULT_XP): Progress & { freezeUsed: boolean; missed: number } {
  const n = { ...p, freezeUsed: false, missed: 0 }
  if (!p.lastActiveDate) { n.lastEvalDate = today; return n }
  // Days already charged on an earlier open today or before are not charged again (reloads must not cost XP twice).
  const accounted = p.lastEvalDate && p.lastEvalDate > p.lastActiveDate ? Math.max(0, daysBetween(p.lastActiveDate, p.lastEvalDate) - 1) : 0
  let missed = Math.min(Math.max(0, daysBetween(p.lastActiveDate, today) - 1 - accounted), 7)
  n.missed = missed
  n.lastEvalDate = today
  if (missed > 0) {
    const freezeReady = !p.freezeLastUsed || daysBetween(p.freezeLastUsed, today) >= 7
    if (freezeReady) { n.freezeUsed = true; n.freezeLastUsed = today; missed -= 1 }
    if (missed > 0) { n.xp = Math.max(0, n.xp - missed * c.missPenalty); n.streak = 0 }
  }
  const floor = Math.round(c.thresholds[n.level] * (1 - c.dropPct))
  const canDrop = !n.lastDropDate || daysBetween(n.lastDropDate, today) >= 7
  if (n.level > 0 && n.xp < floor && canDrop) { n.level -= 1; n.lastDropDate = today }
  if (levelForXp(n.xp, c) > n.level) n.level = levelForXp(n.xp, c)
  return n
}

export function completeSession(p: Progress, activeMinutes: number, today: string, c = DEFAULT_XP) {
  const lapsed = !!p.lastActiveDate && daysBetween(p.lastActiveDate, today) > 2
  let gained = sessionXp(activeMinutes, p.streak, c)
  const comeback = lapsed ? c.comeback : 0
  gained += comeback
  const first = p.lastActiveDate !== today
  const streak = first ? (p.lastActiveDate && daysBetween(p.lastActiveDate, today) <= 2 ? p.streak + 1 : 1) : p.streak
  const xp = p.xp + gained
  const next: Progress = { ...p, xp, streak, lastActiveDate: today, level: Math.max(p.level, levelForXp(xp, c)) }
  return { next, gained, comeback, leveledUp: next.level > p.level }
}

export function placement(a: { pushups: number; squats: number; plank: number; activity: number }) {
  const s = a.pushups + a.squats + a.plank + a.activity
  return { score: s, level: s <= 4 ? 0 : s <= 8 ? 1 : 2 }
}

// ---------- session generation (pure) ----------
export type SessionItem = { exId: string; sets: number; reps: number; seconds: number; rest: number; kind: 'warm' | 'main' | 'cool' }
export type Session = { title: string; minutes: number; items: SessionItem[]; restDay?: boolean; phase?: string }

const exMap = new Map(SEED_EXERCISES.map((e) => [e.id, e]))
const bump = (id: string, steps: number, ex = exMap): string => {
  let cur = id
  for (let i = 0; i < steps; i++) { const h = ex.get(cur)?.harderId; if (!h) break; cur = h }
  return cur
}
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

let EXTRA: Program[] = []
export const setExtraPrograms = (l: Program[]) => { EXTRA = l }
const findProgram = (id: string) => PROGRAMS.find((x) => x.id === id) ?? EXTRA.find((x) => x.id === id)!
export const phaseFor = (p: Program, day: number) => p.phases.find((x) => day >= x.from && day <= x.to) ?? p.phases[p.phases.length - 1]
export const isRestDay = (p: Program, day: number) => p.restDow.includes(((day - 1) % 7) + 1)

function itemFor(id: string, kind: SessionItem['kind'], work: number, rest: number, sets: number, reps: number, ex = exMap): SessionItem {
  const e = ex.get(id)
  return { exId: id, sets, reps: e?.type === 'R' ? reps : 0, seconds: e?.type === 'T' ? work : 0, rest, kind }
}

export function generateSession(programId: string, day: number, level: number, ex: Map<string, Exercise> = exMap): Session {
  const p = findProgram(programId)
  const d = Math.min(Math.max(1, day), p.days)
  const ph = phaseFor(p, d)
  const week = Math.ceil(d / 7), dow = ((d - 1) % 7) + 1
  if (isRestDay(p, d)) return { title: 'Rest day', minutes: 2, restDay: true, phase: ph.name, items: [itemFor('M01', 'cool', 40, 10, 1, 10, ex), itemFor('M08', 'cool', 30, 10, 1, 10, ex)] }
  const deload = p.id === 'P6' && week % 4 === 0
  const minutes = deload ? Math.max(15, ph.minutes - 8) : ph.minutes
  const shift = level >= 4 ? 2 : level >= 2 ? 1 : 0
  const rand = rng(d * 97 + p.order * 13)
  let pool = ph.pool ?? p.pool
  if (p.split) {
    const cats = [['U'], ['L'], ['C', 'B'], ['F'], ['U', 'L', 'C', 'F']][Math.min(dow, 5) - 1]
    pool = SEED_EXERCISES.filter((e) => cats.includes(e.category)).map((e) => e.id)
  }
  const warm = p.warm.slice(0, 3).map((id) => itemFor(id, 'warm', 30, 5, 1, 10, ex))
  const cool = p.cool.slice(0, 2).map((id) => itemFor(id, 'cool', 30, 5, 1, 10, ex))
  // time left for the main block once the warm-up and cool-down (30s work + 5s rest each) are taken out
  const mainSecs = Math.max(120, minutes * 60 - (warm.length + cool.length) * 35)
  let main: SessionItem[]
  const pick = (n: number) => {
    const arr = [...pool]; const out: string[] = []
    // rotate deterministically so consecutive days differ
    const start = Math.floor(rand() * arr.length)
    for (let i = 0; i < arr.length && out.length < n; i++) out.push(arr[(start + i) % arr.length])
    return out
  }
  const rounds = deload ? Math.max(2, ph.rounds - 1) : ph.rounds
  if (p.format === 'sets' && !p.split) {
    const per = ph.sets ?? 3, reps = (ph.reps ?? 10) + Math.floor(rand() * 2)
    const count = Math.max(3, Math.min(6, Math.floor(mainSecs / (per * (45 + ph.rest)) + 0.35)))
    main = pick(count).map((id) => itemFor(bump(id, shift, ex), 'main', 40, ph.rest, per, reps, ex))
  } else {
    const slot = rounds * (ph.work + ph.rest)
    const count = Math.max(2, Math.min(8, Math.floor(mainSecs / slot + 0.35)))
    const reps = Math.round(ph.work / 3)
    main = pick(count).map((id) => itemFor(bump(id, shift, ex), 'main', ph.work, ph.rest, rounds, reps, ex))
  }
  return { title: `${p.title.en} · Day ${d}`, minutes, phase: ph.name, items: [...warm, ...main, ...cool] }
}

export function quickSession(id: string): Session {
  const q = QUICKS.find((x) => x.id === id)!
  return { title: q.title.en, minutes: q.minutes, items: q.exercises.map((e) => itemFor(e, 'main', q.work, q.rest, q.rounds, Math.round(q.work / 4))) }
}

// premium gating
export function isProgramDayLocked(p: Program, day: number, premium: boolean, owned: string[] = []) {
  if (p.course) return !owned.includes(p.course.productId)
  return !premium && !p.isFree && day > p.freeDays
}
export function isQuickLocked(id: string, premium: boolean) { return !premium && !QUICKS.find((q) => q.id === id)?.isFree }

/** Marks one more session done on the plan it belongs to. Only the next session in order counts. */
export function advancePlans<P extends { id: string; done: number; lastAt: number }>(plans: P[], planId: string | undefined, day: number | undefined, now: number): P[] {
  if (!planId) return plans
  return plans.map((p) => (p.id === planId && day === p.done + 1 ? { ...p, done: p.done + 1, lastAt: now } : p))
}
