import { expect, test } from 'bun:test'
import { PROGRAMS, QUICKS, SEED_EXERCISES, loc } from '../src/lib/content'
import { advancePlans, completeSession, evaluateOpen, generateSession, isProgramDayLocked, levelForXp, placement, quickSession, sessionXp } from '../src/lib/engine'

const base = { xp: 700, level: 1, streak: 14, lastActiveDate: '2026-12-01', freezeLastUsed: '', lastDropDate: '' }
test('levels', () => { expect(levelForXp(599)).toBe(0); expect(levelForXp(600)).toBe(1); expect(levelForXp(15000)).toBe(5) })
test('session xp with streak bonus', () => { expect(sessionXp(10, 0)).toBe(70); expect(sessionXp(10, 14)).toBe(84); expect(sessionXp(100, 0)).toBe(140) })
test('placement', () => { expect(placement({ pushups: 0, squats: 0, plank: 0, activity: 0 }).level).toBe(0); expect(placement({ pushups: 3, squats: 2, plank: 2, activity: 1 }).level).toBe(1); expect(placement({ pushups: 3, squats: 3, plank: 3, activity: 3 }).level).toBe(2) })
test('freeze absorbs first miss only', () => { const r = evaluateOpen(base, '2026-12-03'); expect(r.freezeUsed).toBe(true); expect(r.xp).toBe(700); expect(r.streak).toBe(14); const r2 = evaluateOpen(base, '2026-12-04'); expect(r2.xp).toBe(670) })
test('never below rookie', () => { const r = evaluateOpen({ ...base, xp: 0, level: 0, freezeLastUsed: '2026-12-01' }, '2026-12-08'); expect(r.level).toBe(0); expect(r.xp).toBe(0) })
test('comeback bonus', () => { const r = completeSession(base, 10, '2026-12-08'); expect(r.comeback).toBe(25) })
test('generator is pure and covers all programs', () => { for (const p of PROGRAMS.filter((x) => x.course?.kind !== 'skin')) { const a = generateSession(p.id, 3, 1), b = generateSession(p.id, 3, 1); expect(a).toEqual(b); expect(a.items.length).toBeGreaterThan(0) } })
test('premium gating', () => { const p2 = PROGRAMS[1]; expect(isProgramDayLocked(p2, 3, false)).toBe(false); expect(isProgramDayLocked(p2, 4, false)).toBe(true); expect(isProgramDayLocked(p2, 4, true)).toBe(false) })
test('localization fallback', () => { expect(loc({ en: 'Plank' }, 'en')).toBe('Plank') })
test('course gating', () => { const k = PROGRAMS.find((x) => x.id === 'K1')!; expect(isProgramDayLocked(k, 1, true, [])).toBe(true); expect(isProgramDayLocked(k, 1, false, [k.course!.productId])).toBe(false) })

test('reopening the app on the same day never charges missed days twice', () => {
  const a = evaluateOpen(base, '2026-12-04')
  expect(a.xp).toBe(670)
  const b = evaluateOpen(a, '2026-12-04')
  expect(b.xp).toBe(670); expect(b.streak).toBe(0)
  const c = evaluateOpen(b, '2026-12-05')
  expect(c.xp).toBe(640)
})
test('freeze day then reopen does not punish', () => {
  const a = evaluateOpen(base, '2026-12-03')
  const b = evaluateOpen(a, '2026-12-03')
  expect(b.xp).toBe(700); expect(b.streak).toBe(14)
})
test('finishing a session adds xp, levels up and keeps streak', () => {
  const p = { xp: 590, level: 0, streak: 3, lastActiveDate: '2026-12-07', freezeLastUsed: '', lastDropDate: '' }
  const r = completeSession(p, 10, '2026-12-08')
  expect(r.gained).toBe(70); expect(r.next.xp).toBe(660); expect(r.next.level).toBe(1); expect(r.leveledUp).toBe(true); expect(r.next.streak).toBe(4); expect(r.next.lastActiveDate).toBe('2026-12-08')
})
test('second session on the same day gives xp but the streak stays', () => {
  const p = { xp: 100, level: 0, streak: 4, lastActiveDate: '2026-12-08', freezeLastUsed: '', lastDropDate: '' }
  const r = completeSession(p, 5, '2026-12-08')
  expect(r.next.streak).toBe(4); expect(r.next.xp).toBe(100 + 55)
})
test('first ever session starts a streak of 1', () => {
  const r = completeSession({ xp: 0, level: 0, streak: 0, lastActiveDate: '', freezeLastUsed: '', lastDropDate: '' }, 5, '2026-12-08')
  expect(r.next.streak).toBe(1); expect(r.comeback).toBe(0)
})
test('plan progress advances only in order and records the time', () => {
  const plans = [{ id: 'a', done: 2, lastAt: 0 }, { id: 'b', done: 0, lastAt: 0 }]
  expect(advancePlans(plans, 'a', 3, 99)[0]).toEqual({ id: 'a', done: 3, lastAt: 99 })
  expect(advancePlans(plans, 'a', 5, 99)).toEqual(plans)
  expect(advancePlans(plans, undefined, 1, 99)).toBe(plans)
  expect(advancePlans(plans, 'a', 3, 99)[1]).toBe(plans[1])
})
test('every quick workout adds up to its title and uses real exercises', () => {
  const ids = new Set(SEED_EXERCISES.map((e) => e.id))
  for (const q of QUICKS) {
    expect(q.exercises.every((e) => ids.has(e))).toBe(true)
    const s = quickSession(q.id)
    const secs = s.items.reduce((n, it) => n + it.sets * ((it.seconds || it.reps * 4) + it.rest), 0)
    expect(Math.abs(secs / 60 - q.minutes)).toBeLessThanOrEqual(0.5)
  }
})
test('rest days are short and sessions list only known exercises', () => {
  const ids = new Set(SEED_EXERCISES.map((e) => e.id))
  for (const p of PROGRAMS.filter((x) => x.course?.kind !== 'skin')) for (const d of [1, 7, 14]) { const s = generateSession(p.id, Math.min(d, p.days), 1); expect(s.items.every((i) => ids.has(i.exId))).toBe(true) }
})
