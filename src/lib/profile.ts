import type { State } from './store'

export const PUSHUP_LABELS = ['Maybe 0 to 3', 'About 4 to 10', '11 to 20', '21 or more']
export const ACTIVITY_LABELS = ['Almost never', '1 to 2 days a week', '3 to 4 days a week', '5 days or more']
const GOAL_NAMES: Record<string, string> = { muscle: 'Build Muscle', fitness: 'Improve Fitness', strength: 'Increase Strength', endurance: 'Improve Endurance', mobility: 'Improve Mobility', maintain: 'Maintain Fitness' }
const PLACE_NAMES: Record<string, string> = { home: 'Home', gym: 'Gym', both: 'Home and gym', unsure: 'Not sure yet' }
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)

/** Every first-run answer as display rows. Unanswered ones are skipped. */
export function profileAnswers(s: State): { label: string; value: string }[] {
  const imp = s.units === 'imperial'
  const inch = Math.round(s.heightCm / 2.54)
  const rows: { label: string; value: string | null }[] = [
    { label: 'Name', value: s.name || null },
    { label: 'Goal', value: GOAL_NAMES[s.fitGoal] ?? (s.goals[0] || null) },
    { label: 'Gender', value: s.gender || null },
    { label: 'Age', value: s.age ? `${s.age} years` : null },
    { label: 'Height', value: s.heightCm ? (imp ? `${Math.floor(inch / 12)}′ ${inch % 12}″` : `${Math.round(s.heightCm)} cm`) : null },
    { label: 'Weight', value: s.weightKg ? (imp ? `${Math.round(s.weightKg * 2.2046)} lb` : `${Math.round(s.weightKg)} kg`) : null },
    { label: 'Trains', value: PLACE_NAMES[s.place] ?? (s.place || null) },
    { label: 'Push-ups in a row', value: PUSHUP_LABELS[s.pushupsLevel] ?? null },
    { label: 'Current activity', value: ACTIVITY_LABELS[s.activityLevel] ?? null },
    { label: 'Days per week', value: s.daysPerWeek ? `${s.daysPerWeek} days` : null },
    { label: 'Preferred time', value: s.prefTime ? cap(s.prefTime) : null },
  ]
  return rows.filter((r): r is { label: string; value: string } => !!r.value)
}
