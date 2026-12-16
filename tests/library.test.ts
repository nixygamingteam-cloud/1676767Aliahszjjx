import { expect, test } from 'bun:test'
import { matchProgram, type Answers } from '../src/lib/library'

const base: Answers = { kind: 'home', exp: 1, goal: 'muscle', days: 3, mins: 25, equip: 'none', limits: 'none', age: 30 }
test('matching is deterministic', () => { expect(matchProgram(base).program.id).toBe(matchProgram({ ...base }).program.id) })
test('levels follow experience', () => { expect(matchProgram({ ...base, exp: 0 }).level).toBe(0); expect(matchProgram({ ...base, exp: 2 }).level).toBe(2) })
test('limitations and minors are handled conservatively', () => { expect(matchProgram({ ...base, exp: 2, limits: 'yes' }).level).toBe(0); expect(matchProgram({ ...base, exp: 2, age: 15 }).level).toBe(0) })
test('gym and home programs stay separate', () => { expect(matchProgram({ ...base, kind: 'gym' }).program.kind).toBe('gym') })

import { PLAN_LIBRARY } from '../src/lib/library'
import { CATALOG, KNOWN_KEYS, allQuestions, applyWeek, buildPlan, bucketsOf, dayMinutes, parseSpec, profileFrom, screensFor, type Ans } from '../src/lib/planbuilder'
import { DAILY } from '../src/lib/daily'

const prof = profileFrom({ fitGoal: 'muscle', gender: 'male', age: 30, heightCm: 175, weightKg: 65, experience: 1, daysPerWeek: 4 })
test('library has 10 gym and 10 home plans with real moves', () => {
  expect(PLAN_LIBRARY.filter((p) => p.kind === 'gym').length).toBe(10)
  expect(PLAN_LIBRARY.filter((p) => p.kind === 'home').length).toBe(10)
  for (const p of PLAN_LIBRARY) for (const d of Object.values(p.defs)) {
    const items = d.moves.split(/\s+/).map((x) => parseSpec(x, 'main'))
    expect(items.every(Boolean)).toBe(true)
    expect(items.length).toBeGreaterThanOrEqual(4)
    for (const spec of d.moves.split(/\s+/)) { const t = CATALOG.get(spec.slice(0, 3))!.type; expect(/s@/.test(spec)).toBe(t === 'T') }
  }
})
test('buckets', () => { const b = bucketsOf({ heightCm: 175, weightKg: 65, age: 30 }); expect(b.height).toBe('170 to 180 cm'); expect(b.weight).toBe('60 to 70 kg'); expect(b.bmiBucket).toBe('healthy') })
test('lean and different inputs give different plans', () => {
  const a = buildPlan('gym', { ...prof, weightKg: 50, experience: 0 } as typeof prof, { focus: 'full' })
  const b = buildPlan('gym', prof, { focus: 'chest', sub: 'chest_up' })
  expect(a.libId).not.toBe(b.libId)
})
test('knee problem replaces deep squats', () => {
  const base: Ans = { focus: 'legs', sub: 'leg_quad', lifts: ['squat', 'deadlift', 'bench', 'ohp', 'row'], trainDays: [1, 3, 5, 6] }
  const ids = (p: ReturnType<typeof buildPlan>) => p.tpl.flatMap((d) => d.items.map((i) => i.exId))
  const k = buildPlan('gym', { ...prof, level: 2 }, { ...base, body: ['knee'] })
  expect(ids(k)).not.toContain('G01')
  expect(k.notes.some((n) => /knee/.test(n))).toBe(true)
})
test('heart caution caps effort and adds doctor note', () => {
  const p = buildPlan('home', prof, { medical: ['heartbp'], intensity: 10, owned: ['none'] })
  expect(p.doctor).toBe(true); expect(p.intensity).toBeLessThanOrEqual(5)
})
test('days and session length are honoured, progression deloads week 4', () => {
  const p = buildPlan('gym', prof, { trainDays: [1, 3, 5], sessionLen: 40 })
  expect(p.tpl.length).toBe(3); expect(p.weekdays).toEqual([1, 3, 5])
  for (const d of p.tpl) expect(dayMinutes(d)).toBeLessThanOrEqual(48)
  const m = p.tpl[0].items.filter((i) => i.kind === 'main' && !i.cardio)[0]
  expect(applyWeek([m], 4)[0].sets).toBeLessThan(m.sets)
})
test('questions never repeat or ask onboarding data', () => {
  for (const kind of ['gym', 'home'] as const) {
    const qs = allQuestions(kind, { focus: 'chest' })
    const ids = qs.map((q) => q.id); expect(new Set(ids).size).toBe(ids.length)
    for (const k of KNOWN_KEYS) expect(ids).not.toContain(k)
    expect(qs.length).toBeGreaterThanOrEqual(12)
    expect(screensFor(kind).slice(-4).every((s) => s.health)).toBe(true)
  }
  expect(allQuestions('gym').map((q) => q.id)).not.toContain('owned')
  expect(allQuestions('home').map((q) => q.id)).toContain('owned')
})
test('30 days of daily tasks', () => { expect(DAILY.length).toBe(30); expect(new Set(DAILY.flat()).size).toBe(90) })
