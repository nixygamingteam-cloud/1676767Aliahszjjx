import type { Lang } from './content'

type Dict = Record<string, string>
const en: Dict = {
  home: 'Home', programs: 'Programs', progress: 'Progress', needs: 'My Needs', you: 'Profile', rank: 'Rank', start: 'Start', next: 'Next', rest: 'Rest', total: 'Total', set: 'Set',
  hello: 'Hey', todaySession: "Today's session", continue: 'Continue program', quick: 'Quick workouts', back: 'Back', close: 'Close', retry: 'Retry',
  upgrade: 'Get Pro', locked: 'Part of Pro', language: 'Language', theme: 'Theme', light: 'Light', dark: 'Dark', system: 'System', plus: 'Pro',
  streak: 'Day streak', resume: 'Resume', finish: 'Finish and save', discard: 'Discard', done: 'Done', listen: 'Listen to your body. Stop if something hurts.',
  signOut: 'Sign out', restDay: 'Rest day', minutes: 'min', goHome: 'Go home',
}
const D: Partial<Record<Lang, Dict>> = { en }
export const STRINGS = D
export const tr = (lang: Lang, key: string) => D[lang]?.[key] ?? en[key] ?? key
export const EN_KEYS = Object.keys(en)
export function detectLang(): Lang { return 'en' }
