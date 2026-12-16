import { SEED_EXERCISES, type Exercise } from './content'
import { EXTRA_MOVES } from './moves'
import { PLAN_LIBRARY, type AgeBucket, type BmiBucket, type DayKind, type LibPlan } from './library'
import type { GoalKey, PlanKind } from './plans'

/** Everything here is pure: same profile + same answers always give the same plan. */
export const CATALOG: Map<string, Exercise> = new Map([...SEED_EXERCISES, ...EXTRA_MOVES].map((e) => [e.id, e]))
export const moveName = (id: string) => CATALOG.get(id)?.name.en ?? id

export type PlanItem = { exId: string; sets: number; reps: number; seconds: number; rest: number; kind: 'warm' | 'main' | 'cool'; note?: string; focus?: boolean; cardio?: boolean }
export type PlanDay = { name: string; kind: DayKind; items: PlanItem[] }
export type AnsVal = string | number | (string | number)[]
export type Ans = Record<string, AnsVal>

export type Profile = { goal: GoalKey; gender: string; age: number; heightCm: number; weightKg: number; level: number; daysPerWeek: number }
const GOAL_MAP: Record<string, GoalKey> = { lose: 'lose', abs: 'abs', muscle: 'muscle', endurance: 'endurance', fitness: 'fitness', strength: 'strength', mobility: 'mobility', maintain: 'fitness' }
export function profileFrom(s: { fitGoal?: string; gender?: string; age?: number; heightCm?: number; weightKg?: number; experience?: number; level?: number; daysPerWeek?: number }): Profile {
  const exp = typeof s.experience === 'number' && s.experience >= 0 ? s.experience : (s.level ?? 0) >= 4 ? 2 : (s.level ?? 0) >= 2 ? 1 : 0
  return {
    goal: GOAL_MAP[s.fitGoal ?? ''] ?? 'fitness', gender: s.gender ?? '', age: Math.max(10, s.age || 28), heightCm: Math.max(120, s.heightCm || 175), weightKg: Math.max(30, s.weightKg || 70),
    level: Math.max(0, Math.min(2, exp)), daysPerWeek: Math.max(2, Math.min(6, s.daysPerWeek || 3)),
  }
}

// ------------------------------- buckets -------------------------------
export type Buckets = { bmi: number; bmiBucket: BmiBucket; height: string; weight: string; ageBucket: AgeBucket; tall: boolean }
export function bucketsOf(p: Pick<Profile, 'heightCm' | 'weightKg' | 'age'>): Buckets {
  const h = p.heightCm, w = p.weightKg
  const bmi = Math.round((w / ((h / 100) ** 2)) * 10) / 10
  const hLo = Math.floor(h / 10) * 10, wLo = Math.floor(w / 10) * 10
  return {
    bmi, bmiBucket: bmi < 18.5 ? 'lean' : bmi < 25 ? 'healthy' : bmi < 30 ? 'higher' : 'high',
    height: `${hLo} to ${hLo + 10} cm`, weight: `${wLo} to ${wLo + 10} kg`,
    ageBucket: p.age < 18 ? 'teen' : p.age < 40 ? 'adult' : p.age < 55 ? 'mid' : 'senior', tall: h >= 188,
  }
}

// ------------------------------- questions -------------------------------
export type Opt = { k: string; t: string; hint?: string; exclusive?: boolean }
export type Q = { id: string; type: 'slider' | 'two' | 'single' | 'multi' | 'days'; label: string; options?: Opt[]; min?: number; max?: number; step?: number; unit?: string }
export type Screen = { id: string; title: string; sub: string; qs: Q[]; health?: boolean }

/** Things first-run onboarding already collected. The builder must never ask these again. */
export const KNOWN_KEYS = ['goal', 'gender', 'age', 'height', 'weight', 'place', 'pushups', 'activity', 'daysPerWeek', 'prefTime'] as const

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0]
export const defaultDays = (n: number): number[] => ({ 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] } as Record<number, number[]>)[Math.max(1, Math.min(6, n))]

const FOCUS: Opt[] = [
  { k: 'chest', t: 'Chest' }, { k: 'back', t: 'Back' }, { k: 'shoulders', t: 'Shoulders' }, { k: 'arms', t: 'Arms' },
  { k: 'legs', t: 'Legs' }, { k: 'glutes', t: 'Glutes' }, { k: 'core', t: 'Core and abs' }, { k: 'full', t: 'Whole body' },
]
const SUBS: Record<string, Opt[]> = {
  chest: [{ k: 'chest_up', t: 'Upper chest', hint: 'The shelf under your collarbone' }, { k: 'chest_low', t: 'Lower chest', hint: 'The bottom edge of the pecs' }, { k: 'chest_all', t: 'Full, even chest', hint: 'Balanced thickness' }],
  back: [{ k: 'back_lats', t: 'Lats', hint: 'Width and the V-shape' }, { k: 'back_mid', t: 'Mid back', hint: 'Thickness between the blades' }, { k: 'back_low', t: 'Lower back and posture', hint: 'Spine support' }],
  shoulders: [{ k: 'sh_side', t: 'Side delts', hint: 'Wider shoulders' }, { k: 'sh_front', t: 'Front delts', hint: 'Pressing strength' }, { k: 'sh_rear', t: 'Rear delts and posture', hint: 'Healthy shoulders' }],
  arms: [{ k: 'arm_bi', t: 'Biceps' }, { k: 'arm_tri', t: 'Triceps', hint: 'Two thirds of your arm' }, { k: 'arm_fore', t: 'Forearms and grip' }],
  legs: [{ k: 'leg_quad', t: 'Quads' }, { k: 'leg_ham', t: 'Hamstrings' }, { k: 'leg_calf', t: 'Calves' }],
  glutes: [{ k: 'glute_shape', t: 'Shape and size' }, { k: 'glute_strong', t: 'Strength and power' }, { k: 'glute_hip', t: 'Hips and outer glutes' }],
  core: [{ k: 'core_up', t: 'Upper abs' }, { k: 'core_low', t: 'Lower abs' }, { k: 'core_obl', t: 'Obliques and waist' }],
  full: [{ k: 'full_bal', t: 'Balanced all over' }, { k: 'full_up', t: 'Lean upper body' }, { k: 'full_low', t: 'Lean lower body' }],
}
const SUB_FALLBACK = SUBS.full
export const subOptions = (focus?: AnsVal) => SUBS[String(focus ?? '')] ?? SUB_FALLBACK

export function screensFor(kind: PlanKind, ans: Ans = {}, profile?: Pick<Profile, 'gender'>): Screen[] {
  const gym = kind === 'gym'
  const pregnancyOpt: Opt[] = profile?.gender === 'male' ? [] : [{ k: 'pregnancy', t: 'Pregnant or postpartum' }]
  return [
    { id: 'intro', title: 'Time to Build That Body!', sub: gym ? 'Three quick picks and your gym plan starts taking shape.' : 'Three quick picks and your home plan starts taking shape.', qs: [
      { id: 'sessionLen', type: 'slider', label: 'Session length', min: 20, max: 90, step: 5, unit: 'min' },
      { id: 'feel', type: 'two', label: gym ? 'Training feel' : 'Training pace', options: gym
        ? [{ k: 'strength', t: 'Heavy and strong' }, { k: 'pump', t: 'Pump and size' }]
        : [{ k: 'slow', t: 'Slow and controlled' }, { k: 'fast', t: 'Fast and sweaty' }] },
      { id: 'trainDays', type: 'days', label: 'Which days do you train?' },
    ] },
    { id: 'focus', title: 'Which area do you want to improve the most?', sub: 'Pick one. We will zoom in next.', qs: [{ id: 'focus', type: 'single', label: 'Main focus area', options: FOCUS }] },
    { id: 'sub', title: 'Zoom in. Which part exactly?', sub: 'This decides your extra focus moves.', qs: [{ id: 'sub', type: 'single', label: 'Sub area', options: subOptions(ans.focus) }] },
    { id: 'intensity', title: 'How hard do you like to push?', sub: '1 is easy and steady. 10 is all out.', qs: [{ id: 'intensity', type: 'slider', label: 'Effort level', min: 1, max: 10, step: 1, unit: '/10' }] },
    { id: 'rest', title: 'How much rest do you like between sets?', sub: 'Shorter means sweatier. Longer means stronger sets.', qs: [{ id: 'rest', type: 'single', label: 'Rest between sets', options: [
      { k: 'short', t: 'Short', hint: 'About 30 to 45 seconds' }, { k: 'medium', t: 'Medium', hint: 'About 60 to 90 seconds' }, { k: 'long', t: 'Long', hint: 'Two to three minutes' }, { k: 'auto', t: 'You decide', hint: 'Best for my goal' }] }] },
    { id: 'cardio', title: 'How do you feel about cardio?', sub: gym ? 'A finisher on the treadmill or bike after lifting.' : 'A finisher you can do right at home.', qs: [{ id: 'cardio', type: 'single', label: 'Cardio finisher', options: gym
      ? [{ k: 'none', t: 'Skip it' }, { k: 'light', t: 'Light', hint: '10 minutes on the treadmill' }, { k: 'steady', t: 'Steady', hint: '20 minutes, any machine' }]
      : [{ k: 'none', t: 'Skip it' }, { k: 'light', t: 'Light', hint: '8 minutes of marching' }, { k: 'steady', t: 'Steady', hint: '15 minutes low impact' }] }] },
    gym
      ? { id: 'lifts', title: 'Which lifts feel comfortable already?', sub: 'Tick all that apply. Barbell lifts stay in only if you know them.', qs: [{ id: 'lifts', type: 'multi', label: 'Lifts you know', options: [
        { k: 'squat', t: 'Barbell squat' }, { k: 'deadlift', t: 'Deadlift' }, { k: 'bench', t: 'Bench press' }, { k: 'ohp', t: 'Overhead press' }, { k: 'row', t: 'Barbell row' }, { k: 'pullup', t: 'Pull-ups' }, { k: 'none', t: 'None of these yet', exclusive: true }] }] }
      : { id: 'owned', title: 'What gear do you own at home?', sub: 'Tick everything you can use.', qs: [{ id: 'owned', type: 'multi', label: 'Home equipment', options: [
        { k: 'none', t: 'Nothing, just me', exclusive: true }, { k: 'bands', t: 'Resistance bands' }, { k: 'dumbbells', t: 'Dumbbells' }, { k: 'bar', t: 'Pull-up bar' }, { k: 'bench', t: 'Bench or sturdy box' }] }] },
    { id: 'body', health: true, title: 'Any body area that bothers you?', sub: 'Health 1 of 4. Tick all that apply.', qs: [{ id: 'body', type: 'multi', label: 'Body problems', options: [
      { k: 'knee', t: 'Knee' }, { k: 'back', t: 'Lower back' }, { k: 'shoulder', t: 'Shoulder' }, { k: 'wrist', t: 'Wrist' }, { k: 'neck', t: 'Neck' }, { k: 'hip', t: 'Hip' }, { k: 'ankle', t: 'Ankle' }, { k: 'none', t: 'None', exclusive: true }] }] },
    { id: 'medical', health: true, title: 'Any health condition we should respect?', sub: 'Health 2 of 4. This only changes your plan, nothing leaves your phone.', qs: [{ id: 'medical', type: 'multi', label: 'Health cautions', options: [
      { k: 'asthma', t: 'Asthma' }, { k: 'heartbp', t: 'Heart or blood pressure' }, ...pregnancyOpt, { k: 'surgery', t: 'Recent surgery' }, { k: 'none', t: 'None', exclusive: true }] }] },
    { id: 'pain', health: true, title: 'How does the discomfort behave?', sub: 'Health 3 of 4.', qs: [{ id: 'pain', type: 'single', label: 'Pain pattern', options: [
      { k: 'none', t: 'No pain at all' }, { k: 'some', t: 'Only during some moves', hint: 'Comes and goes' }, { k: 'constant', t: 'Most of the time', hint: 'Even at rest' }] }] },
    { id: 'avoid', health: true, title: 'Anything you want to avoid completely?', sub: 'Health 4 of 4. Last one.', qs: [{ id: 'avoid', type: 'multi', label: 'Moves to avoid', options: [
      { k: 'jump', t: 'Jumping and impact' }, { k: 'overhead', t: 'Overhead lifting' }, { k: 'deep', t: 'Deep squats' }, { k: 'spinal', t: 'Heavy spine loading' }, { k: 'none', t: 'Nothing to avoid', exclusive: true }] }] },
  ]
}
export const allQuestions = (kind: PlanKind, ans: Ans = {}, profile?: Pick<Profile, 'gender'>) => screensFor(kind, ans, profile).flatMap((s) => s.qs)

/** Fills anything unanswered with a neutral default, so a preview can always be built. */
export function withDefaults(kind: PlanKind, ans: Ans, p: Profile): Ans {
  const a: Ans = { ...ans }
  const set = (k: string, v: AnsVal) => { if (a[k] === undefined || (Array.isArray(a[k]) && (a[k] as unknown[]).length === 0)) a[k] = v }
  set('sessionLen', 45); set('feel', kind === 'gym' ? 'strength' : 'slow'); set('trainDays', defaultDays(p.daysPerWeek))
  set('focus', 'full'); set('sub', 'full_bal'); set('intensity', 6); set('rest', 'auto'); set('cardio', 'light')
  if (kind === 'gym') set('lifts', ['none']); else set('owned', ['none'])
  set('body', ['none']); set('medical', ['none']); set('pain', 'none'); set('avoid', ['none'])
  return a
}

const arr = (v: AnsVal | undefined): string[] => (Array.isArray(v) ? v.map(String) : v === undefined ? [] : [String(v)])
const dayList = (v: AnsVal | undefined): number[] => arr(v).map(Number).filter((n) => n >= 0 && n <= 6)
export const dowLabel = (days: number[]) => [...days].sort((a, b) => DOW_ORDER.indexOf(a) - DOW_ORDER.indexOf(b)).map((d) => DOW[d]).join(', ')

/** Human readable rows for each answer, in question order. Progress shows these per plan. */
export function answerRows(kind: PlanKind, ans: Ans | undefined): { label: string; value: string }[] {
  if (!ans) return []
  const rows: { label: string; value: string }[] = []
  for (const q of allQuestions(kind, ans)) {
    const v = ans[q.id]
    if (v === undefined) continue
    let text = ''
    if (q.type === 'slider') text = `${v}${q.unit === 'min' ? ' min' : q.unit ?? ''}`
    else if (q.type === 'days') text = dowLabel(dayList(v))
    else text = arr(v).map((k) => q.options?.find((o) => o.k === k)?.t ?? subOptions(ans.focus).find((o) => o.k === k)?.t ?? k).join(', ')
    rows.push({ label: q.label, value: text || 'None' })
  }
  return rows
}

// ------------------------------- parsing -------------------------------
export function parseSpec(spec: string, kind: PlanItem['kind']): PlanItem | null {
  const m = /^([A-Z]\d\d):(\d+)x(\d+)(s?)@(\d+)$/.exec(spec.trim())
  if (!m) return null
  const ex = CATALOG.get(m[1])
  if (!ex) return null
  const n = Number(m[3])
  return { exId: m[1], sets: Number(m[2]), reps: ex.type === 'R' ? n : 0, seconds: ex.type === 'T' ? n : 0, rest: Number(m[5]), kind }
}
const specs = (s: string, kind: PlanItem['kind']) => s.split(/\s+/).filter(Boolean).map((x) => parseSpec(x, kind)).filter((x): x is PlanItem => !!x)

const WARM: Record<DayKind, string> = {
  upper: 'W01:1x30s@5 W08:1x30s@5 B03:1x10@5 U05:1x10@5', lower: 'W02:1x30s@5 W04:1x30s@5 L01:1x10@5 L08:1x10@5', full: 'W02:1x30s@5 W04:1x30s@5 W07:1x6@5 L01:1x10@5',
  core: 'W05:1x10@5 C09:1x8@5 B05:1x8@5 C04:1x20s@5', cardio: 'W03:1x30s@5 W04:1x30s@5 L01:1x10@5 W07:1x6@5', mobility: 'W05:1x10@5 W04:1x30s@5 W06:1x6@5',
}
const COOL: Record<DayKind, string> = {
  upper: 'M08:1x30s@5 M18:1x30s@5 M03:1x30s@5', lower: 'M05:1x30s@5 M06:1x30s@5 M07:1x30s@5', full: 'M05:1x30s@5 M08:1x30s@5 M01:1x30s@5',
  core: 'M03:1x30s@5 M09:1x8@5 M01:1x30s@5', cardio: 'M06:1x30s@5 M05:1x30s@5 M01:1x30s@5', mobility: 'M01:1x40s@5 M10:1x30s@5 M03:1x30s@5',
}

// ------------------------------- focus accessories -------------------------------
type Acc = { gym: string; db: string; band: string; none: string; bar?: string }
const ACC: Record<string, Acc> = {
  chest_up: { gym: 'G14:3x12@60 G11:3x10@75', db: 'H01:3x10@75 U06:3x10@60', band: 'H04:3x12@45 U06:3x10@60', none: 'U06:3x10@60 U03:3x10@45' },
  chest_low: { gym: 'G15:3x12@60 G12:3x10@75', db: 'H01:3x10@75 U05:3x12@45', band: 'H04:3x12@45 U05:3x12@45', none: 'U05:3x12@45 U03:3x10@45' },
  chest_all: { gym: 'G13:3x12@60 G42:3x12@60', db: 'H01:3x10@75 H14:3x12@60', band: 'H04:3x15@45 U02:3x10@45', none: 'U02:3x10@45 U03:3x10@45' },
  back_lats: { gym: 'G21:3x10@75 G45:3x12@60', db: 'G24:3x10@75 H14:3x12@60', band: 'H25:3x12@45 H02:3x12@45', none: 'B03:3x12@30 B02:3x12@30', bar: 'G27:3x6@120 H25:3x12@45' },
  back_mid: { gym: 'G22:3x10@90 G39:3x10@90', db: 'G24:3x10@75 G20:3x15@45', band: 'H02:3x12@45 H03:3x15@30', none: 'B04:3x10@30 B03:3x12@30' },
  back_low: { gym: 'B05:3x10@30 B01:3x30s@30', db: 'B05:3x10@30 B01:3x30s@30', band: 'B05:3x10@30 B01:3x30s@30', none: 'B05:3x10@30 B01:3x30s@30' },
  sh_side: { gym: 'G19:4x15@45', db: 'G19:4x15@45', band: 'H17:3x12@45 H03:3x15@30', none: 'U07:3x8@60 U09:3x10@45' },
  sh_front: { gym: 'G18:3x10@75', db: 'G18:3x10@75', band: 'H17:3x12@45', none: 'U07:3x8@60' },
  sh_rear: { gym: 'G20:3x15@45 G25:3x15@45', db: 'G20:3x15@45', band: 'H11:3x15@30 H03:3x15@30', none: 'B03:3x12@30 B04:3x10@30' },
  arm_bi: { gym: 'G28:3x10@60 G29:3x12@60', db: 'G28:3x10@60 G29:3x12@60', band: 'H12:3x12@30', none: 'B02:3x12@30', bar: 'H06:3x6@120' },
  arm_tri: { gym: 'G30:3x12@60 G31:3x12@60', db: 'G31:3x12@60 U08:3x12@45', band: 'H13:3x12@30', none: 'U04:3x10@45 U08:3x12@45' },
  arm_fore: { gym: 'G29:3x12@60 G43:3x40s@45', db: 'G29:3x12@60', band: 'H12:3x15@30', none: 'H20:3x30s@30', bar: 'H26:3x30s@60' },
  leg_quad: { gym: 'G08:3x12@60 G03:3x10@90', db: 'G02:3x10@75 H08:3x10@60', band: 'H22:3x15@45', none: 'H28:3x12@45 L05:3x12@45' },
  leg_ham: { gym: 'G07:3x12@60 G04:3x8@120', db: 'G46:3x10@75 H09:3x8@45', band: 'H23:3x15@30', none: 'H09:3x8@45 H18:3x12@45' },
  leg_calf: { gym: 'G09:4x12@45', db: 'L13:4x15@45', band: 'L13:4x15@45', none: 'H29:3x12@30 L13:4x15@30' },
  glute_shape: { gym: 'G06:3x10@90', db: 'H24:3x12@60', band: 'H23:3x15@30', none: 'L09:3x12@45' },
  glute_strong: { gym: 'G06:4x6@150 G38:3x10@75', db: 'H24:4x8@75 H08:3x10@60', band: 'H23:3x15@30', none: 'L09:3x12@45 L07:3x8@60' },
  glute_hip: { gym: 'H05:3x15@45 G38:3x10@75', db: 'H08:3x10@60', band: 'H05:3x15@45', none: 'L11:3x15@30 L10:3x15@30' },
  core_up: { gym: 'G35:3x12@60', db: 'C01:3x15@30', band: 'C01:3x15@30', none: 'C01:3x15@30 C13:3x10@30' },
  core_low: { gym: 'G36:3x12@60', db: 'C10:3x12@30 C03:3x12@30', band: 'C10:3x12@30 C03:3x12@30', none: 'C10:3x12@30 C03:3x12@30' },
  core_obl: { gym: 'G44:3x12@45', db: 'C05:3x30s@30 C07:3x20@30', band: 'C05:3x30s@30 C07:3x20@30', none: 'C05:3x30s@30 C07:3x20@30' },
  full_bal: { gym: 'G43:3x40s@45', db: 'C04:3x40s@30', band: 'C04:3x40s@30', none: 'C04:3x40s@30' },
  full_up: { gym: 'G19:3x15@45', db: 'G19:3x15@45', band: 'H03:3x15@30', none: 'B03:3x12@30' },
  full_low: { gym: 'G09:3x15@45', db: 'L13:3x15@30', band: 'L13:3x15@30', none: 'L13:3x15@30' },
}
const subRegion = (sub: string): 'upper' | 'lower' | 'any' => (/^(chest|back|sh|arm)_/.test(sub) ? 'upper' : /^(leg|glute)_/.test(sub) ? 'lower' : sub === 'full_up' ? 'upper' : sub === 'full_low' ? 'lower' : 'any')
const subLabel = (sub: string) => Object.values(SUBS).flat().find((o) => o.k === sub)?.t ?? sub

// ------------------------------- health rules -------------------------------
export type Flags = {
  knee: boolean; back: boolean; shoulder: boolean; wrist: boolean; neck: boolean; hip: boolean; ankle: boolean
  asthma: boolean; heartbp: boolean; pregnancy: boolean; surgery: boolean; constant: boolean; some: boolean
  noJump: boolean; noOverhead: boolean; noDeep: boolean; noSpinal: boolean; highBmi: boolean; bands: boolean; cap: number
}
export function flagsOf(ans: Ans, b: Buckets, kind: PlanKind): Flags {
  const body = arr(ans.body), med = arr(ans.medical), avoid = arr(ans.avoid), pain = String(ans.pain ?? 'none')
  const f: Flags = {
    knee: body.includes('knee'), back: body.includes('back'), shoulder: body.includes('shoulder'), wrist: body.includes('wrist'), neck: body.includes('neck'), hip: body.includes('hip'), ankle: body.includes('ankle'),
    asthma: med.includes('asthma'), heartbp: med.includes('heartbp'), pregnancy: med.includes('pregnancy'), surgery: med.includes('surgery'), constant: pain === 'constant', some: pain === 'some',
    noJump: avoid.includes('jump'), noOverhead: avoid.includes('overhead'), noDeep: avoid.includes('deep'), noSpinal: avoid.includes('spinal'), highBmi: b.bmiBucket === 'high',
    bands: kind === 'home' && arr(ans.owned).includes('bands'), cap: 10,
  }
  if (f.asthma || f.heartbp) f.cap = Math.min(f.cap, 5)
  if (f.pregnancy) f.cap = Math.min(f.cap, 5)
  if (f.surgery) f.cap = Math.min(f.cap, 4)
  if (f.constant) f.cap = Math.min(f.cap, 5)
  if (b.ageBucket === 'senior') f.cap = Math.min(f.cap, 7)
  return f
}
const JUMPS = { F01: 'H10', F02: 'H10', F03: 'H10', F04: 'H10', F07: 'H10', F08: 'H10', W02: 'H10', W03: 'H10', L03: 'L08' }
type Rule = { on: (f: Flags) => boolean; why: string; map: (f: Flags) => Record<string, string> }
const RULES: Rule[] = [
  { on: (f) => f.knee, why: 'knee', map: () => ({ G01: 'G37', G02: 'G37', H28: 'G37', G08: 'G07', L05: 'L08', L06: 'L08', L07: 'L09', L14: 'L08', H08: 'L08', G38: 'L08', H30: 'L08', L12: 'L08', G32: 'G33', G40: 'G33', ...JUMPS }) },
  { on: (f) => f.back, why: 'lower back', map: () => ({ G05: 'G06', G04: 'G07', G01: 'G03', G23: 'G39', G17: 'G18', C07: 'C09', C03: 'C09', C13: 'C09', C02: 'C09', C08: 'C09', H18: 'L08', B01: 'B05', B02: 'B05', H09: 'L09' }) },
  { on: (f) => f.shoulder, why: 'shoulder', map: (f) => ({ G17: 'G19', G18: 'G19', U07: 'U05', U10: 'U05', U06: 'U05', U08: 'U05', U11: 'U05', U09: 'C04', G10: 'G16', G11: 'G16', H17: f.bands ? 'H03' : 'H03' }) },
  { on: (f) => f.wrist, why: 'wrist', map: (f) => { const t = f.bands ? 'H04' : 'H20'; return { U01: t, U02: t, U03: t, U04: t, U05: t, U06: t, U07: t, U09: t, U10: t, U11: t, C12: 'H20', C04: 'H20', G10: 'G16', G12: 'G16', G11: 'G16', C06: 'C09', F06: 'H10' } } },
  { on: (f) => f.neck, why: 'neck', map: () => ({ C01: 'C09', C02: 'C09', C13: 'C09', B01: 'B05', B02: 'B05' }) },
  { on: (f) => f.hip, why: 'hip', map: () => ({ L02: 'L01', L06: 'L08', L14: 'L08', L07: 'L08', M04: 'M16' }) },
  { on: (f) => f.ankle, why: 'ankle', map: () => ({ ...JUMPS, G38: 'L08', H30: 'L08' }) },
  { on: (f) => f.asthma || f.heartbp, why: 'health caution', map: () => ({ F01: 'H10', F07: 'H10', F08: 'H10', F03: 'H10', F04: 'H10', W03: 'H10', W02: 'H10', C06: 'C09', L12: 'L08', F02: 'H10' }) },
  { on: (f) => f.pregnancy, why: 'pregnancy', map: () => ({ C01: 'B05', C02: 'B05', C03: 'B05', C07: 'B05', C08: 'B05', C10: 'B05', C11: 'B05', C13: 'B05', C09: 'B05', C04: 'B05', C05: 'B05', H19: 'B05', H20: 'B05', B01: 'B05', B02: 'B05', B03: 'B05', B04: 'B05', U06: 'U05', U10: 'U05', G10: 'G16', G12: 'G16', H01: 'U05', G01: 'G02', G05: 'G46', G17: 'G18', M03: 'M01', ...JUMPS }) },
  { on: (f) => f.surgery, why: 'recent surgery', map: () => ({ G01: 'G03', G05: 'G07', G04: 'G07', G10: 'G16', G17: 'G18', G23: 'G39', ...JUMPS }) },
  { on: (f) => f.noJump, why: 'no-jump choice', map: () => ({ ...JUMPS }) },
  { on: (f) => f.highBmi, why: 'body weight (joint protection)', map: () => ({ ...JUMPS, F06: 'H10' }) },
  { on: (f) => f.noOverhead, why: 'no-overhead choice', map: () => ({ G17: 'G19', G18: 'G19', U07: 'U05', H17: 'H03' }) },
  { on: (f) => f.noDeep, why: 'no-deep-squat choice', map: () => ({ G01: 'G37', G02: 'G37', H28: 'G37', M11: 'M01' }) },
  { on: (f) => f.noSpinal, why: 'no heavy spine loading choice', map: () => ({ G01: 'G03', G05: 'G06', G23: 'G39', G04: 'G07', H18: 'L08' }) },
]
const swapId = (id: string, f: Flags) => {
  let cur = id; const whys: string[] = []
  for (const r of RULES) { if (!r.on(f)) continue; const to = r.map(f)[cur]; if (to && to !== cur) { cur = to; whys.push(r.why) } }
  return { id: cur, whys }
}
const reType = (it: PlanItem, id: string): PlanItem => {
  const ex = CATALOG.get(id)
  if (!ex) return it
  if (ex.type === 'R') return { ...it, exId: id, reps: it.reps > 0 ? it.reps : 10, seconds: 0 }
  return { ...it, exId: id, reps: 0, seconds: it.seconds > 0 ? it.seconds : 30 }
}
const dedupe = (items: PlanItem[]) => { const seen = new Set<string>(); return items.filter((i) => (seen.has(i.exId) ? false : (seen.add(i.exId), true))) }

// ------------------------------- timing -------------------------------
const workSec = (i: PlanItem) => (i.reps > 0 ? i.reps * 3 : i.seconds)
export const itemSeconds = (i: PlanItem) => i.sets * workSec(i) + Math.max(0, i.sets - 1) * i.rest + 20
export const dayMinutes = (d: PlanDay) => Math.max(1, Math.round(d.items.reduce((s, i) => s + itemSeconds(i), 0) / 60))

// ------------------------------- matching -------------------------------
export type Match = { lib: LibPlan; score: number; reasons: string[] }
export function matchLibrary(kind: PlanKind, p: Profile, ans: Ans): Match {
  const b = bucketsOf(p); const f = flagsOf(ans, b, kind)
  const owned = arr(ans.owned); const days = dayList(ans.trainDays).length || p.daysPerWeek
  const lifts = arr(ans.lifts).filter((x) => x !== 'none').length
  const level = Math.min(2, p.level + (kind === 'gym' && p.level === 0 && lifts >= 4 ? 1 : 0))
  const focus = String(ans.focus ?? 'full')
  let best: Match | null = null
  for (const lib of PLAN_LIBRARY.filter((l) => l.kind === kind)) {
    let s = 0; const why: string[] = []
    if (lib.needs === 'dumbbells' && !owned.includes('dumbbells')) s -= 100
    if (lib.needs === 'bands' && !owned.includes('bands')) s -= 100
    if (lib.needs === 'bar' && !owned.includes('bar')) s -= 100
    if (lib.needs === 'dumbbells' && owned.includes('dumbbells')) { s += 1; why.push('Uses the dumbbells you own') }
    if (lib.goals.includes(p.goal)) { s += 4; why.push(`Built for your goal`) }
    if (level >= lib.level[0] && level <= lib.level[1]) { s += 3; why.push(['Beginner friendly', 'Intermediate level', 'Advanced level'][level]) } else s -= 2 * Math.min(Math.abs(level - lib.level[0]), Math.abs(level - lib.level[1]))
    if (days >= lib.days[0] && days <= lib.days[1]) { s += 3; why.push(`Fits ${days} days a week`) } else s -= 1.5 * Math.min(Math.abs(days - lib.days[0]), Math.abs(days - lib.days[1]))
    if (lib.bmi) { if (lib.bmi.includes(b.bmiBucket)) { s += 3; why.push('Matches your height and weight bucket') } else s -= 2 }
    if (lib.ages) { if (lib.ages.includes(b.ageBucket)) { s += 3; why.push('Suited to your age group') } else s -= 1 } else if (b.ageBucket === 'senior') s -= 2
    if (b.ageBucket === 'teen' && lib.level[0] > 1) s -= 3
    if (lib.focus) { if (lib.focus.includes(focus)) { s += 4; why.push('Targets your focus area') } else if (focus !== 'full') s -= 3 } else if (focus === 'full') s += 1
    if ((f.surgery || f.heartbp || f.pregnancy || f.constant) && /JOINT|MOBILITY|BAND/.test(lib.id)) s += 4
    if (!best || s > best.score) best = { lib, score: s, reasons: why }
  }
  return best!
}

// ------------------------------- building -------------------------------
export type BuiltPlan = {
  libId: string; name: string; split: string; blurb: string; tpl: PlanDay[]; notes: string[]; doctor: boolean; reasons: string[]
  buckets: Buckets; days: number; weekdays: number[]; mins: number; minutes: number; level: number; intensity: number; goal: GoalKey; limited: boolean
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const r5 = (n: number) => Math.round(n / 5) * 5

export function buildPlan(kind: PlanKind, profile: Profile, answers: Ans): BuiltPlan {
  const ans = withDefaults(kind, answers, profile)
  const b = bucketsOf(profile); const f = flagsOf(ans, b, kind)
  const weekdays = [...new Set(dayList(ans.trainDays))].sort((a, c) => DOW_ORDER.indexOf(a) - DOW_ORDER.indexOf(c))
  const days = clamp(weekdays.length || profile.daysPerWeek, 1, 6)
  const m = matchLibrary(kind, profile, ans)
  const lib = m.lib
  const mins = Number(ans.sessionLen) || 45
  const notes: string[] = []; const note = (t: string) => { if (!notes.includes(t)) notes.push(t) }
  const intensity = Math.min(clamp(Number(ans.intensity) || 6, 1, 10), f.cap)
  if (f.cap < Number(ans.intensity || 6)) note(`Effort is capped at ${f.cap} out of 10 because of your health answers.`)
  const owned = arr(ans.owned)
  const accKey: 'gym' | 'db' | 'band' | 'none' = kind === 'gym' ? 'gym' : owned.includes('dumbbells') ? 'db' : owned.includes('bands') ? 'band' : 'none'
  const level = Math.min(2, profile.level + (kind === 'gym' && profile.level === 0 && arr(ans.lifts).filter((x) => x !== 'none').length >= 4 ? 1 : 0))

  const swapItems = (items: PlanItem[]) => dedupe(items.map((it) => {
    const r = swapId(it.exId, f)
    if (r.id === it.exId) return it
    const why = r.whys[0] === 'health caution' ? 'your health answers' : r.whys[0] === 'body weight (joint protection)' ? 'your body weight (to protect your joints)' : `your ${r.whys[0]}`
    note(`Because of ${why}, ${moveName(it.exId)} was replaced by ${moveName(r.id)}.`)
    return reType(it, r.id)
  }))

  const layout = Array.from({ length: days }, (_, i) => lib.cycle[i % lib.cycle.length])
  const tpl: PlanDay[] = layout.map((key, di) => {
    const def = lib.defs[key] ?? Object.values(lib.defs)[0]
    let warm = specs(WARM[def.kind], 'warm'); let main = specs(def.moves, 'main'); let cool = specs(COOL[def.kind], 'cool')
    // focus accessories
    const sub = String(ans.sub ?? 'full_bal'); const acc = ACC[sub]
    if (acc) {
      const region = subRegion(sub)
      const applies = region === 'any' ? di < 3 && def.kind !== 'mobility' : def.kind === 'full' || def.kind === region || (def.kind === 'cardio' && false)
      if (applies) {
        const src = (kind === 'home' && owned.includes('bar') && acc.bar) ? acc.bar : acc[accKey]
        const add = specs(src, 'main').map((x) => ({ ...x, focus: true })).filter((x) => !main.some((y) => y.exId === x.exId))
        if (add.length) { main = [...main.slice(0, 2), ...add, ...main.slice(2)]; if (di === 0) note(`Because you want to focus on ${subLabel(sub).toLowerCase()}, we added ${add.map((x) => moveName(x.exId)).join(' and ')}.`) }
      }
    }
    // level: beginners keep barbell squat/deadlift only if they said they know them (gym)
    if (kind === 'gym' && level === 0) {
      const known = arr(ans.lifts)
      const sw: Record<string, [string, string]> = { G01: ['squat', 'G03'], G05: ['deadlift', 'G46'], G10: ['bench', 'G16'], G17: ['ohp', 'G18'], G23: ['row', 'G39'] }
      main = main.map((x) => { const t = sw[x.exId]; if (t && !known.includes(t[0])) { note(`${moveName(x.exId)} was swapped for ${moveName(t[1])} until you are comfortable with it.`); return reType(x, t[1]) } return x })
    }
    // body bucket extras
    if (b.tall && (def.kind === 'lower' || def.kind === 'full')) warm = [...warm, ...specs('W11:1x10@5', 'warm')]
    else if (profile.age >= 40 && b.ageBucket !== 'senior') warm = [...warm, ...specs(def.kind === 'upper' ? 'W12:1x10@5' : 'W11:1x10@5', 'warm')]
    // injury extra warm-ups
    const extraW: string[] = []
    if (f.knee && (def.kind === 'lower' || def.kind === 'full')) extraW.push('L11:1x10@5')
    if (f.back) extraW.push('B05:1x8@5', 'C09:1x8@5')
    if (f.shoulder && (def.kind === 'upper' || def.kind === 'full')) extraW.push('W12:1x10@5')
    if (f.wrist) extraW.push('W09:1x30s@5')
    if (f.neck) extraW.push('W08:1x30s@5')
    if (f.hip && (def.kind === 'lower' || def.kind === 'full')) extraW.push('L11:1x10@5')
    if (f.ankle) extraW.push('W10:1x30s@5')
    if (f.asthma || f.heartbp || f.pregnancy || f.surgery) extraW.unshift('H10:1x60s@5')
    warm = [...specs(extraW.join(' '), 'warm'), ...warm]
    const extraC: string[] = []
    if (f.wrist) extraC.push('M13:1x30s@5'); if (f.neck) extraC.push('M12:1x30s@5'); if (f.hip) extraC.push('M16:1x30s@5')
    cool = [...cool, ...specs(extraC.join(' '), 'cool')]
    warm = swapItems(warm); main = swapItems(main); cool = swapItems(cool)
    return { name: def.name, kind: def.kind, items: [...warm, ...main, ...cool] }
  })
  if (f.knee) note('Because of your knee, we added a hip activation move to the warm-up and slowed the tempo.')
  if (f.back) note('Because of your lower back, bird dog and dead bug were added to the warm-up and heavy hinges were removed.')
  if (b.tall) note(`At ${profile.heightCm} cm you get an extra hip warm-up and box depth stays controlled.`)
  if (b.bmiBucket === 'lean') note('Your BMI bucket is lean, so rests are longer and cardio stays short to protect your calories.')
  if (b.bmiBucket === 'high') note('Impact moves were swapped for low-impact versions to protect your joints.')
  if (b.ageBucket === 'teen') note('Under 18: no max-effort low-rep sets, reps stay at 8 or more.')
  if (b.ageBucket === 'senior') note('Extra rest and a gentler effort cap fit your age group.')

  // per-day tuning
  const feel = String(ans.feel); const restPref = String(ans.rest); const cardio = String(ans.cardio)
  const limited = f.knee || f.back || f.shoulder || f.surgery || f.asthma || f.heartbp || f.pregnancy || f.constant || b.ageBucket === 'senior'
  tpl.forEach((day, di) => {
    let mainIdx = -1
    day.items = day.items.map((it) => {
      if (it.kind !== 'main') return it
      mainIdx++
      let { sets, reps, seconds, rest } = it; let nt = it.note
      const isLow = CATALOG.get(it.exId)?.category === 'L'
      const isCardio = CATALOG.get(it.exId)?.category === 'F'
      if (isCardio && sets === 1) return it
      if (intensity <= 3) { sets = Math.max(2, sets - 1); rest += 15 }
      else if (intensity >= 8 && mainIdx < 2) sets = Math.min(5, sets + 1)
      if (restPref === 'short') rest = Math.max(20, r5(rest * 0.7)); else if (restPref === 'long') rest = Math.min(240, r5(rest * 1.3))
      if (kind === 'gym') {
        if (feel === 'strength' && mainIdx < 2 && it.reps > 0 && !it.focus) { reps = Math.max(4, reps - 2); rest = Math.min(240, rest + 30) }
        if (feel === 'pump' && mainIdx >= 2 && it.reps > 0) { reps = Math.min(20, reps + 2); rest = Math.max(30, rest - 15) }
      } else if (feel === 'slow') { rest += 10; if (it.reps > 0) nt = 'Tempo: 3 seconds down, 1 second pause, up with control' } else rest = Math.max(15, rest - 10)
      if (f.knee && isLow) { sets = Math.max(2, sets - 1); rest += 15; nt = 'Slow tempo: 3 seconds down. Stop above any knee pain.' }
      if (f.back && it.exId === 'G04') nt = 'Light weight, flat back.'
      if (f.some && it.reps > 0 && !nt) nt = 'Slow 3 second lowering. Stay in a pain-free range.'
      if (f.asthma || f.heartbp || f.pregnancy || f.surgery || f.constant) { sets = Math.max(2, sets - 1); rest = Math.min(240, rest + 30); if (it.reps > 0) reps = Math.max(reps, f.heartbp || f.surgery ? 12 : 10) }
      if (b.ageBucket === 'senior') rest = Math.min(240, rest + 15)
      if (b.bmiBucket === 'lean' && !it.focus && it.reps > 0 && reps <= 10) rest = Math.min(240, rest + 15)
      if (b.ageBucket === 'teen' && it.reps > 0 && reps < 8) reps = 8
      return { ...it, sets, reps, seconds, rest, note: nt }
    })
    // cardio finisher
    const hasFin = day.items.findIndex((i) => i.kind === 'main' && CATALOG.get(i.exId)?.category === 'F' && i.sets === 1)
    const fin = cardio === 'none' ? 0 : cardio === 'light' ? 600 : 1200
    const finalSec = b.bmiBucket === 'lean' ? Math.min(fin, 600) : fin
    if (hasFin >= 0 && day.kind !== 'cardio') {
      if (cardio === 'none') day.items.splice(hasFin, 1)
      else day.items[hasFin] = { ...day.items[hasFin], seconds: kind === 'gym' ? finalSec : Math.round(finalSec * 0.75), cardio: true }
    } else if (hasFin < 0 && cardio !== 'none' && day.kind !== 'mobility' && (days < 5 || di % 2 === 0)) {
      const id = kind === 'gym' ? (f.knee || f.ankle ? 'G33' : 'G32') : 'H10'
      const lastMain = day.items.map((i) => i.kind).lastIndexOf('main')
      const sec = kind === 'gym' ? finalSec : Math.round(finalSec * 0.75)
      const ex = swapId(id, f).id
      day.items.splice(lastMain + 1, 0, { exId: ex, sets: 1, reps: 0, seconds: sec, rest: 0, kind: 'main', cardio: true })
    }
    day.items = [...dedupe(day.items.filter((i) => i.kind === 'warm')), ...dedupe(day.items.filter((i) => i.kind === 'main')), ...dedupe(day.items.filter((i) => i.kind === 'cool'))]
    // fit to session length
    const target = mins
    const removable = () => { for (let k = day.items.length - 1; k >= 0; k--) { const i = day.items[k]; if (i.kind === 'main' && !i.focus && !i.cardio) return k } return -1 }
    const mainCount = () => day.items.filter((i) => i.kind === 'main').length
    let guard = 0
    while (dayMinutes(day) > target + 3 && mainCount() > 3 && guard++ < 12) { const k = removable(); if (k < 2) break; day.items.splice(k, 1) }
    if (dayMinutes(day) > target + 3) day.items = day.items.map((i, k) => (i.kind === 'main' && !i.cardio && i.sets > 2 && k > 0 ? { ...i, sets: i.sets - 1 } : i))
    if (dayMinutes(day) > target + 3) day.items = day.items.map((i) => (i.cardio ? { ...i, seconds: Math.min(i.seconds, 300) } : i))
  })

  const doctor = f.asthma || f.heartbp || f.pregnancy || f.surgery || f.constant
  if (doctor) note(f.pregnancy ? 'Please share this plan with your midwife or doctor before the first session.' : f.surgery ? 'Get written clearance from your surgeon or doctor before the first session.' : 'Please check with your doctor before starting. Use the talk test: you should be able to speak in short sentences.')
  const minutes = Math.round(tpl.reduce((s, d) => s + dayMinutes(d), 0) / Math.max(1, tpl.length))
  const reasons = [...m.reasons, `Height ${b.height}, weight ${b.weight}: BMI ${b.bmi} (${b.bmiBucket}) bucket`]
  return { libId: lib.id, name: lib.name, split: lib.split, blurb: lib.blurb, tpl, notes, doctor, reasons, buckets: b, days, weekdays: weekdays.length ? weekdays : defaultDays(days), mins, minutes, level, intensity, goal: profile.goal, limited }
}

// ------------------------------- progression -------------------------------
export const PROGRESSION = [
  'Weeks 1 and 2: learn the moves at the base sets and reps.',
  'Week 3: add 1 to 2 reps per set (or 10 seconds on holds).',
  'Week 4: deload. One set fewer, same effort, recover.',
  'Weeks 5 to 7: add one set to main moves, reps climb again.',
  'Week 8: peak week with the most volume, then retest.',
]
/** Applies the 8 week progression to a day's items. Pure. */
export function applyWeek(items: PlanItem[], week: number, conservative = false): PlanItem[] {
  const w = clamp(week, 1, 8)
  return items.map((it) => {
    if (it.kind !== 'main' || it.cardio || (it.sets === 1 && it.seconds >= 600)) return it
    let { sets, reps, seconds } = it
    const small = it.reps > 0 && it.reps <= 6
    const repStep = w === 2 ? 1 : w === 3 ? 2 : w === 6 ? 1 : w >= 7 ? 2 : 0
    if (small) { /* heavy sets: progress with load and sets */ } else if (reps > 0) reps += repStep; else seconds += repStep * 5
    if (w === 4) sets = Math.max(2, sets - 1)
    if (w >= 5 && !conservative) sets = Math.min(5, sets + 1)
    return { ...it, sets, reps, seconds }
  })
}
export const weekOf = (n: number, perWeek: number) => Math.ceil(n / Math.max(1, perWeek))
