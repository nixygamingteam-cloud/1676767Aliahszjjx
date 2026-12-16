import type { Exercise, L, Program, QuickWorkout } from './content'
import { PROGRAMS, QUICKS, SEED_EXERCISES } from './content'
import { EXTRA_MOVES } from './moves'
import type { XpConfig } from './engine'

export type ProgramOverride = { title?: L; blurb?: L; isFree?: boolean; freeDays?: number; published?: boolean; introVideoUrl?: string; introPosterUrl?: string; coverUrl?: string; dayMedia?: Record<string, string>; skinMedia?: Record<string, string>; stepMedia?: Record<string, string> }
export type QuickOverride = { title?: L; isFree?: boolean; published?: boolean; videoUrl?: string; posterUrl?: string }
export type SiteSettings = {
  appName?: string; accent?: string; accent2?: string; welcomeTitle?: string; welcomeText?: string
  supportEmail?: string; privacyUrl?: string; termsUrl?: string; banner?: string; bannerOn?: boolean; logoUrl?: string; xpConfig?: XpConfig
  bgLight?: string; bgLight2?: string; bgDark?: string; bgDark2?: string; radius?: number; showCourses?: boolean; showQuick?: boolean; coursesTitle?: string; quickTitle?: string; plusFeatures?: string
  rankImgs?: Record<string, string>; optImgs?: Record<string, string>
  rankCfg?: Record<string, { name?: string; color?: string; desc?: string; perks?: string }>; homeBg?: string; homeBgDim?: number; particles?: boolean
  homeLogo?: string; loginBg?: string; appBg?: string; appBgOn?: boolean; appBgDim?: number; appBgFocus?: string; workoutHero?: string; profileCover?: string
  musicUrl?: string; musicOn?: boolean; musicVolume?: number; timerSoundUrl?: string; restEndSoundUrl?: string; guideVolume?: number
}
export type CustomCourse = { id: string; title: string; blurb: string; price: number; days: number; tagline: string; productId: string; planId: string; art: [string, string]; start: string }
import type { ProductRec } from './learn'
export type Remote = { products: Record<string, ProductRec>; custom: CustomCourse[];  exercises: Record<string, Partial<Exercise>>; programs: Record<string, ProgramOverride>; quicks: Record<string, QuickOverride>; settings: SiteSettings }
export const EMPTY_REMOTE: Remote = { products: {}, custom: [], exercises: {}, programs: {}, quicks: {}, settings: {} }
export const normalizeRemote = (r?: Partial<Remote> | null): Remote => ({ products: r?.products ?? {}, custom: r?.custom ?? [], exercises: r?.exercises ?? {}, programs: Object.fromEntries(Object.entries(r?.programs ?? {}).map(([k, v]) => [k, { ...v, dayMedia: v?.dayMedia ?? {}, skinMedia: v?.skinMedia ?? {}, stepMedia: v?.stepMedia ?? {} }])), quicks: r?.quicks ?? {}, settings: r?.settings ?? {} })

export type ProgramX = Program & { introVideoUrl: string; introPosterUrl: string; coverUrl: string; dayMedia: Record<string, string>; skinMedia: Record<string, string>; stepMedia: Record<string, string>; published: boolean }
export const isVideoUrl = (u: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)
export type QuickX = QuickWorkout & { videoUrl: string; posterUrl: string; published: boolean }

export function mergedExercises(r: Remote): Map<string, Exercise> {
  const m = new Map([...SEED_EXERCISES, ...EXTRA_MOVES].map((e) => { const o = r.exercises[e.id] ?? {}; return [e.id, { ...e, ...o, name: { ...e.name, ...o.name }, cue: { ...e.cue, ...o.cue }, tip: { ...e.tip, ...o.tip } } as Exercise] }))
  // Exercises created in the admin panel live only in the database (ids start with "X").
  let n = 0
  for (const [id, o] of Object.entries(r.exercises)) {
    if (m.has(id) || !o?.name?.en) continue
    m.set(id, { id, type: 'R', category: 'C', defaults: { sets: 3, reps: 12, seconds: 30, rest: 30 }, videoUrl: '', posterUrl: '', order: 1000 + n++, ...o, custom: true, name: { ...o.name }, cue: { ...o.cue }, tip: { ...o.tip } } as Exercise)
  }
  return m
}
const customToProgram = (c: CustomCourse, i: number): Program => ({
  id: c.id, title: { en: c.title }, blurb: { en: c.blurb }, days: c.days, isFree: false, freeDays: 0, restDow: [7], format: 'interval', order: 100 + i, unit: 'day',
  course: { productId: c.productId, planId: c.planId, price: c.price, kind: 'workout', tagline: c.tagline || `${c.days} days`, art: c.art, start: c.start || 'Start' },
  phases: [{ name: 'Phase 1', from: 1, to: Math.ceil(c.days / 2), minutes: 15, work: 35, rest: 25, rounds: 3 }, { name: 'Phase 2', from: Math.ceil(c.days / 2) + 1, to: c.days, minutes: 22, work: 40, rest: 20, rounds: 4 }],
  pool: SEED_EXERCISES.filter((e) => 'CULF'.includes(e.category)).map((e) => e.id), warm: ['W01', 'W02', 'W05'], cool: ['M01', 'M03'],
})
export function mergedPrograms(r: Remote): ProgramX[] {
  return [...PROGRAMS, ...r.custom.map(customToProgram)].map((p) => { const o = r.programs[p.id] ?? {}; return { ...p, ...(o.title ? { title: { ...p.title, ...o.title } } : {}), ...(o.blurb ? { blurb: { ...p.blurb, ...o.blurb } } : {}), isFree: o.isFree ?? p.isFree, freeDays: o.freeDays ?? p.freeDays, introVideoUrl: o.introVideoUrl ?? '', introPosterUrl: o.introPosterUrl ?? '', coverUrl: o.coverUrl ?? '', dayMedia: o.dayMedia ?? {}, skinMedia: o.skinMedia ?? {}, stepMedia: o.stepMedia ?? {}, published: o.published ?? true } })
}
export function mergedQuicks(r: Remote): QuickX[] {
  return QUICKS.map((q) => { const o = r.quicks[q.id] ?? {}; return { ...q, ...(o.title ? { title: { ...q.title, ...o.title } } : {}), isFree: o.isFree ?? q.isFree, videoUrl: o.videoUrl ?? '', posterUrl: o.posterUrl ?? '', published: o.published ?? true } })
}
