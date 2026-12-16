import { useSyncExternalStore } from 'react'
import { type Exercise, type Lang } from './content'
import { EMPTY_REMOTE, mergedExercises, mergedPrograms, mergedQuicks, type Remote } from './remote'
import { pullState, pushState } from './api'
import { DEFAULT_XP, type XpConfig, type Progress, dayKey, evaluateOpen, setExtraPrograms } from './engine'
import { detectLang } from './i18n'
import type { ScheduleDay, UserPlan } from './plans'
import type { Ans } from './planbuilder'

export type WorkoutLog = { id: string; date: string; title: string; minutes: number; xp: number; reps: number; type?: string; sets?: number; exercises?: number }
export type State = Progress & {
  onboarded: boolean; signedIn: boolean; guest: boolean; email: string
  name: string; gender: string; age: number; heightCm: number; weightKg: number; units: 'metric' | 'imperial'
  goals: string[]; focus: string[]; placementScore: number; daysPerWeek: number; prefTime: string
  lang: Lang; theme: 'light' | 'dark' | 'system'; isPremium: boolean; premiumUntil: string
  activeProgram: string; programDay: number; workouts: WorkoutLog[]; weights: { date: string; kg: number }[]
  superman: { date: string; pushups: number; squats: number; plank: number }[]
  reminders: boolean; seenListen: boolean; xpConfig: XpConfig
  schedule: ScheduleDay[]; dailyDone: Record<string, number[]>; planDraft: Record<string, { ans: Ans; step: number }>
  plans: UserPlan[]; resume: Record<string, { pos: number; item: number; total: number }>; notifyLog: Record<string, boolean>
  isAdmin: boolean; owned: string[]; courseDone: Record<string, number[]>; remote: Remote; updatedAt: number
  avatarUrl: string; savedArticles: string[]; savedProducts: string[]; cart: { pid: string; variant: string }[]; viewed: string[]
  fitGoal: string; place: string; experience: number; limits: string; skinType: string; skinChecks: Record<string, { m: string[]; e: string[] }>; profileUpdatedAt: number
  pushupsLevel: number; activityLevel: number
}
const KEY = 'pulad_body_v1'
const initial = (): State => ({
  xp: 0, level: 0, streak: 0, lastActiveDate: '', freezeLastUsed: '', lastDropDate: '',
  onboarded: false, signedIn: false, guest: false, email: '', name: '', gender: '', age: 28, heightCm: 175, weightKg: 70, units: 'metric',
  goals: [], focus: [], placementScore: 0, daysPerWeek: 4, prefTime: 'morning', lang: detectLang(), theme: 'dark', isPremium: false, premiumUntil: '',
  activeProgram: 'P1', programDay: 1, workouts: [], weights: [], superman: [], reminders: false, seenListen: false, xpConfig: DEFAULT_XP, schedule: [], dailyDone: {}, planDraft: {}, plans: [], resume: {}, notifyLog: {}, isAdmin: false, owned: [], courseDone: {}, remote: EMPTY_REMOTE, updatedAt: 0,
  avatarUrl: '', savedArticles: [], savedProducts: [], cart: [], viewed: [],
  fitGoal: '', place: '', experience: -1, limits: '', skinType: '', skinChecks: {}, profileUpdatedAt: 0, pushupsLevel: -1, activityLevel: -1,
})
let state: State = initial()
let loaded = false
const subs = new Set<() => void>()
function load() {
  if (loaded || typeof localStorage === 'undefined') return
  loaded = true
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...initial(), ...JSON.parse(raw), lang: 'en' } } catch { /* corrupted storage: start fresh */ }
  state = { ...state, ...evaluateOpen(state, dayKey(), state.xpConfig) } as State
}
export const getStateSnapshot = () => { load(); return state }
export function setState(patch: Partial<State> | ((s: State) => Partial<State>), silent = false) {
  load()
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch), ...(silent ? {} : { updatedAt: Date.now() }) }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ }
  subs.forEach((f) => f())
}
const server = initial()
export function useStore(): State {
  return useSyncExternalStore((f) => { subs.add(f); load(); return () => { subs.delete(f) } }, () => { load(); return state }, () => server)
}
export function resetAll() { try { localStorage.removeItem(KEY) } catch { /* ignore */ } state = initial(); subs.forEach((f) => f()) }

export function getExercises(s: State): Map<string, Exercise> { return mergedExercises(s.remote) }
export const getPrograms = (s: State) => mergedPrograms(s.remote).filter((p) => p.published && !p.course)
export const getCourses = (s: State) => mergedPrograms(s.remote).filter((p) => p.published && p.course)
export const getQuicks = (s: State) => mergedQuicks(s.remote).filter((q) => q.published)

export function applyRemote(r: Remote) { setExtraPrograms(mergedPrograms(r).filter((p) => p.order >= 100)); setState({ remote: r, xpConfig: r.settings.xpConfig ?? DEFAULT_XP }, true) }

// ---- cloud sync of the signed-in user's progress (Whop database) ----
const DEVICE_ONLY = ['remote', 'isPremium', 'isAdmin', 'owned', 'signedIn', 'guest', 'onboarded'] as const
const snapshot = (s: State) => { const o = { ...s, workouts: s.workouts.slice(-400) } as Record<string, unknown>; DEVICE_ONLY.forEach((k) => delete o[k]); return o }
let pushTimer: ReturnType<typeof setTimeout> | undefined
let syncing = false
export function schedulePush() {
  if (typeof window === 'undefined') return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => { if (state.signedIn && !syncing) void pushState({ data: { state: snapshot(state) } }).catch(() => undefined) }, 2000)
}
subs.add(schedulePush)
export async function syncProgress() {
  if (!state.signedIn) return
  syncing = true
  try {
    const remote = await pullState()
    if (remote && remote.updatedAt > state.updatedAt) setState({ ...(remote.state as Partial<State>), updatedAt: remote.updatedAt }, true)
    else await pushState({ data: { state: snapshot(state) } })
  } catch { /* offline or database unavailable: keep local progress */ } finally { syncing = false }
}
export function setResume(key: string, v: { pos: number; item: number; total: number } | null) {
  setState((s) => { const r = { ...s.resume }; if (v) r[key] = v; else delete r[key]; return { resume: r } }, true)
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage blocked */ }
}
export function clearResumePrefix(prefix: string) {
  setState((s) => ({ resume: Object.fromEntries(Object.entries(s.resume).filter(([k]) => !k.startsWith(prefix))) }), true)
}
export function isLocked(s: State, free: boolean) { return !s.isPremium && !free }

import { advancePlans, completeSession } from './engine'
export function saveWorkout(m: { title: string; minutes: number; reps: number; programId?: string; day?: number; planId?: string; resumeKey?: string; sets?: number; exercises?: number }) {
  let result = { gained: 0, comeback: 0, leveledUp: false, level: 0, xp: 0, streak: 0 }
  setState((s) => {
    const r = completeSession(s, Math.max(1, m.minutes), dayKey(), s.xpConfig)
    result = { gained: r.gained, comeback: r.comeback, leveledUp: r.leveledUp, level: r.next.level, xp: r.next.xp, streak: r.next.streak }
    const advance = m.programId && m.programId === s.activeProgram && m.day === s.programDay
    return {
      ...r.next,
      workouts: [...s.workouts, { id: String(Date.now()), date: dayKey(), title: m.title, minutes: m.minutes, xp: r.gained, reps: m.reps, sets: m.sets, exercises: m.exercises, type: m.planId ? (s.plans.find((p) => p.id === m.planId)?.kind === 'gym' ? 'Gym Workout' : 'Home Workout') : m.programId?.startsWith('K') ? 'Premium Programs' : m.resumeKey?.startsWith('Q') ? 'Quick Workouts' : m.programId ? 'Programs' : undefined }],
      programDay: advance ? s.programDay + 1 : s.programDay,
      plans: advancePlans(s.plans, m.planId, m.day, Date.now()),
      resume: m.resumeKey ? Object.fromEntries(Object.entries(s.resume).filter(([k]) => k !== m.resumeKey)) : s.resume,
      courseDone: (m.programId?.startsWith('K') || m.programId?.startsWith('X')) && m.day ? { ...s.courseDone, [m.programId]: [...new Set([...(s.courseDone[m.programId] ?? []), m.day])] } : s.courseDone,
    }
  })
  return result
}
