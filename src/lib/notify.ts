import { dayKey } from './engine'
import { planTitle, type UserPlan } from './plans'
import { setState, getStateSnapshot } from './store'

type Kind = 'reminder' | 'fun' | 'motivation'
const FUN = [
  'Your couch called. It said it is fine, it will survive without you for 30 minutes.',
  'Fun fact: squats do not do themselves. Believe us, we checked.',
  'Plot twist: the workout is shorter than your last scroll session.',
  'Your future self just sent a thank-you note. Do not leave them on read.',
  'Sweat is just fat crying. Go make it cry a little.',
  'Breaking news: local legend skips excuses, shows up to train.',
]
const MOTIVATION = [
  'Small sessions beat perfect plans. Show up today.',
  'You do not need to feel ready. You just need to start the first move.',
  'Every rep is a vote for the person you are becoming.',
  'Consistency is quiet. It is also winning.',
  'Ten minutes now is better than a perfect workout never.',
  'Your streak is a promise to yourself. Keep it alive.',
]
const SLOTS: Record<string, [number, number, number]> = { morning: [8, 12, 18], afternoon: [11, 15, 20], evening: [14, 18, 21] }
const KINDS: Kind[] = ['reminder', 'fun', 'motivation']

export function notificationFor(kind: Kind, plans: UserPlan[], seed: number): { title: string; body: string } {
  if (kind === 'reminder') {
    const p = plans.slice().sort((a, b) => b.lastAt - a.lastAt)[0]
    return { title: 'Time to train', body: p ? `Your ${planTitle(p)} is waiting. Session ${Math.min(p.done + 1, 99)} is ready when you are.` : 'Your workout for today is ready. Open Pulad Body and build your plan.' }
  }
  if (kind === 'fun') return { title: 'Pulad Body', body: FUN[seed % FUN.length] }
  return { title: 'Keep going', body: MOTIVATION[seed % MOTIVATION.length] }
}

async function show(title: string, body: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) { await reg.showNotification(title, { body, icon: '/icon.png', badge: '/icon.png', tag: `pb-${Date.now()}` }); return }
  } catch { /* fall through to the page API */ }
  try { new Notification(title, { body, icon: '/icon.png' }) } catch { /* unsupported */ }
}

/** Checks the clock and fires up to three different notifications a day (reminder, fun, motivation) at the user's preferred time of day. */
export function checkNotifications() {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return
  const s = getStateSnapshot()
  if (!s.reminders) return
  const now = new Date(); const today = dayKey(now)
  const hours = SLOTS[s.prefTime] ?? SLOTS.morning
  const log = { ...s.notifyLog }
  let changed = false
  const daySeed = Math.floor(now.getTime() / 864e5)
  hours.forEach((h, i) => {
    const key = `${today}:${i}`
    if (log[key]) return
    const due = now.getHours() === h || (now.getHours() === h + 1 && now.getMinutes() < 30)
    if (!due) return
    log[key] = true; changed = true
    const n = notificationFor(KINDS[i], s.plans, daySeed + i * 7)
    void show(n.title, n.body)
  })
  if (changed) {
    for (const k of Object.keys(log)) if (!k.startsWith(today)) delete log[k]
    setState({ notifyLog: log }, true)
  }
}
export async function enableNotifications(): Promise<boolean> {
  try { const ok = (await Notification.requestPermission()) === 'granted'; setState({ reminders: ok }); if (ok) await show('Reminders are on', 'You will get up to three short nudges a day.'); return ok } catch { return false }
}
