import type { EquipKey, FocusKey, GoalKey, PlanKind } from './plans'

/** Reviewed-by-nobody-yet library of starting programs. Matching is deterministic: same answers, same program. */
export type LibraryProgram = {
  id: string; version: string; kind: PlanKind; level: 0 | 1 | 2; name: string; blurb: string; focus: FocusKey; minAge: number
  review: 'draft' | 'in_review' | 'approved'
}
export const PROGRAM_LIBRARY: LibraryProgram[] = [
  { id: 'HOME_BEGINNER_FULLBODY_V1', version: '1', kind: 'home', level: 0, name: 'Home Foundations', blurb: 'Gentle full-body sessions that build the habit and the base.', focus: 'full', minAge: 14, review: 'draft' },
  { id: 'HOME_INTERMEDIATE_FULLBODY_V1', version: '1', kind: 'home', level: 1, name: 'Home Full Body', blurb: 'Balanced full-body training with steady progression.', focus: 'full', minAge: 16, review: 'draft' },
  { id: 'HOME_ADVANCED_STRENGTH_V1', version: '1', kind: 'home', level: 2, name: 'Home Strength', blurb: 'Harder variations and longer working sets for people who train regularly.', focus: 'upper', minAge: 18, review: 'draft' },
  { id: 'GYM_BEGINNER_FULLBODY_V1', version: '1', kind: 'gym', level: 0, name: 'Gym Foundations', blurb: 'Learn the main movements with simple full-body sessions.', focus: 'full', minAge: 16, review: 'draft' },
  { id: 'GYM_INTERMEDIATE_UPPER_LOWER_V1', version: '1', kind: 'gym', level: 1, name: 'Gym Upper and Lower', blurb: 'Alternating upper and lower body days for steady strength.', focus: 'lower', minAge: 16, review: 'draft' },
  { id: 'GYM_ADVANCED_STRENGTH_V1', version: '1', kind: 'gym', level: 2, name: 'Gym Strength', blurb: 'Heavier, slower sets with full rests for experienced lifters.', focus: 'upper', minAge: 18, review: 'draft' },
]

export type Answers = { kind: PlanKind; exp: number; goal: GoalKey; days: number; mins: number; equip: EquipKey; limits: 'none' | 'yes' | 'unsure'; age: number }
export type Match = { program: LibraryProgram; level: 0 | 1 | 2; equip: EquipKey; reasons: string[]; cautious: boolean }

/** Picks the approved-or-draft library program for these answers. Missing info is treated conservatively. */
export function matchProgram(a: Answers): Match {
  const reasons: string[] = []
  let level = (a.exp === 2 ? 2 : a.exp === 1 ? 1 : 0) as 0 | 1 | 2
  const cautious = a.limits !== 'none' || a.age < 18
  if (cautious && level > 0) { level = 0; reasons.push(a.age < 18 ? 'Age-appropriate, gentler difficulty' : 'Starting gently because of your limitations') }
  const pool = PROGRAM_LIBRARY.filter((p) => p.kind === a.kind && p.minAge <= Math.max(a.age, 14))
  const program = pool.filter((p) => p.level <= level).sort((x, y) => y.level - x.level)[0] ?? pool[0] ?? PROGRAM_LIBRARY.find((p) => p.kind === a.kind)!
  reasons.unshift(['New to exercise', 'Some training experience', 'Regular training experience'][a.exp] ?? 'Experience not set, starting at the easiest level')
  reasons.push(`${a.days} training days a week`, `About ${a.mins} minutes per session`, a.equip === 'equip' ? 'Uses the equipment you have' : 'No equipment needed')
  return { program, level: program.level, equip: a.equip, reasons, cautious }
}

// ---------------------------------------------------------------------------
// Ten Gym plans and ten Home plans. Every move id exists in content.ts or moves.ts (tests check this).
// Move spec: `id:SETSxREPS@REST` (reps) or `id:SETSxSECONDSs@REST` (timed). Rest is in seconds.
// ---------------------------------------------------------------------------
export type BmiBucket = 'lean' | 'healthy' | 'higher' | 'high'
export type AgeBucket = 'teen' | 'adult' | 'mid' | 'senior'
export type Needs = 'none' | 'bands' | 'dumbbells' | 'bar'
export type DayKind = 'upper' | 'lower' | 'full' | 'core' | 'cardio' | 'mobility'
export type DayDef = { name: string; kind: DayKind; moves: string }
export type LibPlan = {
  id: string; kind: PlanKind; name: string; blurb: string; split: string
  level: [number, number]; goals: GoalKey[]; days: [number, number]
  bmi?: BmiBucket[]; ages?: AgeBucket[]; focus?: string[]; needs: Needs
  review: 'draft' | 'in_review' | 'approved'
  cycle: string[]; defs: Record<string, DayDef>
}
const D = (name: string, kind: DayKind, moves: string): DayDef => ({ name, kind, moves })

export const PLAN_LIBRARY: LibPlan[] = [
  // ------------------------------- GYM -------------------------------
  { id: 'GYM_FULLBODY_FOUNDATION_V2', kind: 'gym', name: 'Full-Body Foundations', split: 'Full body, 2 to 3 days', blurb: 'Machines and light free weights to learn every main pattern: squat, hinge, push, pull.',
    level: [0, 0], goals: ['fitness', 'muscle', 'strength', 'lose'], days: [2, 3], needs: 'none', review: 'draft', cycle: ['A', 'B', 'A'],
    defs: {
      A: D('Full Body A', 'full', 'G02:3x10@75 G16:3x10@75 G22:3x10@75 G46:3x10@75 C04:3x30s@45'),
      B: D('Full Body B', 'full', 'G03:3x10@75 G18:3x10@75 G21:3x10@75 G06:3x10@75 C09:3x8@45'),
    } },
  { id: 'GYM_UPPER_LOWER_SIZE_V2', kind: 'gym', name: 'Upper/Lower Size', split: 'Upper / Lower, 4 days', blurb: 'Two upper and two lower days a week, a proven split for steady muscle growth.',
    level: [1, 1], goals: ['muscle', 'fitness', 'abs'], days: [3, 5], needs: 'none', review: 'draft', cycle: ['U1', 'L1', 'U2', 'L2'],
    defs: {
      U1: D('Upper A (strength)', 'upper', 'G10:4x6@150 G23:4x8@120 G18:3x10@90 G21:3x10@90 G28:3x12@60 G30:3x12@60'),
      L1: D('Lower A (strength)', 'lower', 'G01:4x6@150 G04:3x8@120 G03:3x10@90 G07:3x12@75 G09:4x12@60 C04:3x45s@45'),
      U2: D('Upper B (size)', 'upper', 'G11:4x8@120 G22:4x10@90 G19:3x15@60 G13:3x12@60 G24:3x10@75 G29:3x12@60 G31:3x12@60'),
      L2: D('Lower B (size)', 'lower', 'G03:4x10@90 G06:4x10@90 G08:3x12@60 G07:3x12@60 G09:4x15@45 G35:3x12@60'),
    } },
  { id: 'GYM_PUSH_PULL_LEGS_V2', kind: 'gym', name: 'Push / Pull / Legs', split: 'Push, Pull, Legs (6 day rotation)', blurb: 'High volume, each muscle trained twice a week. Built for people who already lift.',
    level: [2, 2], goals: ['muscle', 'strength', 'fitness'], days: [4, 6], needs: 'none', review: 'draft', cycle: ['PU1', 'PL1', 'LG1', 'PU2', 'PL2', 'LG2'],
    defs: {
      PU1: D('Push A', 'upper', 'G10:4x6@150 G17:3x8@120 G11:3x10@90 G19:4x15@45 G30:3x12@60 G15:3x12@60'),
      PL1: D('Pull A', 'upper', 'G05:3x5@180 G27:4x8@120 G23:4x8@120 G25:3x15@60 G28:3x10@60 G29:3x12@60'),
      LG1: D('Legs A', 'lower', 'G01:4x6@180 G04:3x8@120 G03:3x12@90 G07:3x12@75 G09:4x12@60 G36:3x12@60'),
      PU2: D('Push B', 'upper', 'G18:4x8@120 G12:4x10@90 G14:3x12@60 G19:3x15@45 G31:3x12@60 G42:3x12@60'),
      PL2: D('Pull B', 'upper', 'G21:4x10@90 G22:4x10@90 G24:3x10@75 G20:3x15@45 G29:3x10@60 G45:3x12@60'),
      LG2: D('Legs B', 'lower', 'G03:4x10@90 G06:4x8@120 G38:3x10@75 G08:3x12@60 G07:3x12@60 G35:3x12@60'),
    } },
  { id: 'GYM_STRENGTH_BASE_V2', kind: 'gym', name: 'Strength Base', split: 'Full body strength, 3 to 4 days', blurb: 'Low reps, long rests. Squat, bench, deadlift and press get the most attention.',
    level: [1, 2], goals: ['strength'], days: [3, 4], needs: 'none', review: 'draft', cycle: ['S1', 'S2', 'S3', 'S4'],
    defs: {
      S1: D('Squat and Bench', 'full', 'G01:5x5@180 G10:3x5@150 G23:3x8@120 G36:3x10@60'),
      S2: D('Deadlift and Press', 'full', 'G05:4x4@210 G17:4x5@150 G27:3x6@120 G44:3x10@45'),
      S3: D('Volume Day', 'full', 'G01:3x8@150 G10:4x6@150 G04:3x8@120 G21:3x8@90 C04:3x45s@45'),
      S4: D('Accessory Day', 'full', 'G03:4x8@120 G12:3x8@90 G22:3x10@90 G18:3x8@90 G35:3x12@60'),
    } },
  { id: 'GYM_LIFT_AND_BURN_V2', kind: 'gym', name: 'Lift and Burn', split: 'Full body + cardio, 3 to 5 days', blurb: 'Short-rest strength circuits with a cardio finisher to raise weekly calorie burn.',
    level: [0, 1], goals: ['lose', 'abs', 'fitness'], days: [3, 5], bmi: ['higher', 'high', 'healthy'], needs: 'none', review: 'draft', cycle: ['F1', 'F2', 'F3', 'F1', 'F2'],
    defs: {
      F1: D('Burn Circuit A', 'full', 'G02:3x12@45 G16:3x12@45 G22:3x12@45 G38:3x10@45 C04:3x40s@30 G33:1x600s@0'),
      F2: D('Burn Circuit B', 'full', 'G03:3x12@45 G18:3x12@45 G21:3x12@45 G06:3x12@45 G35:3x15@45 G32:1x900s@0'),
      F3: D('Cardio and Core', 'cardio', 'G40:1x1500s@0 G44:3x12@45 C09:3x10@30 G36:3x12@45'),
    } },
  { id: 'GYM_LEAN_MASS_BUILDER_V2', kind: 'gym', name: 'Lean Mass Builder', split: 'Full body, 3 to 4 days', blurb: 'Big compound lifts, long rests and very little cardio for people who find it hard to gain weight.',
    level: [0, 1], goals: ['muscle', 'strength'], days: [3, 4], bmi: ['lean'], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A'],
    defs: {
      A: D('Mass Day A', 'full', 'G01:4x8@150 G10:4x8@150 G23:3x8@120 G18:3x10@90 G28:2x12@60'),
      B: D('Mass Day B', 'full', 'G05:3x5@180 G11:3x10@90 G21:3x10@90 G03:3x10@90 G30:3x12@60'),
      C: D('Mass Day C', 'full', 'G04:3x8@120 G12:3x10@90 G22:3x10@90 G19:3x12@60 G07:3x12@60 G29:2x12@60'),
    } },
  { id: 'GYM_V_TAPER_UPPER_V2', kind: 'gym', name: 'V-Taper Upper Builder', split: 'Body-part split, 4 to 5 days', blurb: 'Chest, back and shoulders first, with arms and a maintenance leg day.',
    level: [1, 2], goals: ['muscle', 'abs'], days: [4, 5], focus: ['chest', 'back', 'shoulders', 'arms'], needs: 'none', review: 'draft', cycle: ['CH', 'BK', 'SH', 'LG', 'AR'],
    defs: {
      CH: D('Chest and Triceps', 'upper', 'G10:4x6@150 G11:3x10@90 G13:3x12@60 G15:3x12@60 G30:3x12@60 G31:3x12@60'),
      BK: D('Back and Biceps', 'upper', 'G27:4x8@120 G23:4x8@120 G22:3x10@90 G45:3x12@60 G20:3x15@45 G28:3x10@60'),
      SH: D('Shoulders', 'upper', 'G17:4x6@150 G19:4x15@45 G20:3x15@45 G25:3x15@45 G18:3x10@90 G29:3x12@60'),
      LG: D('Legs (maintenance)', 'lower', 'G03:3x10@90 G46:3x10@90 G07:3x12@60 G09:3x15@45 G35:3x12@60'),
      AR: D('Arms and Delts', 'upper', 'G28:4x10@60 G29:3x12@60 G30:4x12@60 G31:3x12@60 G19:3x15@45 G25:3x15@45'),
    } },
  { id: 'GYM_LOWER_GLUTE_V2', kind: 'gym', name: 'Lower Body and Glutes', split: 'Lower focus + upper support, 3 to 4 days', blurb: 'Hip thrusts, squats and hinges for strong legs and glutes, with one upper day to stay balanced.',
    level: [0, 2], goals: ['muscle', 'fitness', 'lose', 'strength'], days: [3, 4], focus: ['legs', 'glutes'], needs: 'none', review: 'draft', cycle: ['LA', 'LB', 'UP', 'LC'],
    defs: {
      LA: D('Glute and Squat', 'lower', 'G06:4x8@120 G01:3x8@150 G46:3x10@90 G38:3x10@75 G09:3x15@45'),
      LB: D('Quads and Hamstrings', 'lower', 'G03:4x10@90 G37:3x10@75 G07:3x12@60 G08:3x12@60 G09:4x12@45'),
      UP: D('Upper Support', 'upper', 'G22:3x10@90 G16:3x10@90 G21:3x10@90 G19:3x12@60 G28:2x12@60 G30:2x12@60'),
      LC: D('Hinge and Single Leg', 'lower', 'G04:4x8@120 G06:3x12@75 G38:3x10@75 H05:3x15@45 C09:3x10@30'),
    } },
  { id: 'GYM_CORE_ENGINE_V2', kind: 'gym', name: 'Core and Conditioning', split: 'Conditioning + core, 3 to 5 days', blurb: 'Rowing, bike and incline intervals paired with direct core work for stamina and a strong midsection.',
    level: [0, 2], goals: ['abs', 'endurance'], days: [3, 5], focus: ['core'], needs: 'none', review: 'draft', cycle: ['E1', 'E2', 'E3', 'E1', 'E2'],
    defs: {
      E1: D('Row and Core', 'cardio', 'G34:4x180s@60 C04:3x45s@30 G35:3x15@45 C09:3x10@30 G44:3x12@30'),
      E2: D('Bike Intervals and Abs', 'cardio', 'G33:8x60s@60 G36:3x12@45 C05:3x30s@30 C07:3x16@30 G43:3x40s@45'),
      E3: D('Incline and Strength Circuit', 'full', 'G40:1x1200s@0 G21:3x12@45 G16:3x12@45 G02:3x12@45 C08:3x30s@30'),
    } },
  { id: 'GYM_JOINT_FRIENDLY_V2', kind: 'gym', name: 'Joint-Friendly Strength', split: 'Machine-based full body, 2 to 4 days', blurb: 'Machine and supported moves, gentle tempo and extra mobility. Easy on knees, back and shoulders.',
    level: [0, 0], goals: ['mobility', 'fitness', 'lose', 'strength', 'muscle'], days: [2, 4], ages: ['senior', 'mid'], needs: 'none', review: 'draft', cycle: ['J1', 'J2', 'J3', 'J1'],
    defs: {
      J1: D('Machines A', 'full', 'G03:3x12@75 G16:3x12@75 G39:3x12@75 G40:1x600s@0'),
      J2: D('Machines B', 'full', 'G37:3x10@75 G18:3x12@75 G21:3x12@75 G07:3x12@60 B05:3x8@45'),
      J3: D('Machines C', 'full', 'G02:3x10@75 G42:3x12@60 G22:3x12@75 C09:3x8@45 G41:1x600s@0'),
    } },
  // ------------------------------- HOME -------------------------------
  { id: 'HOME_BODYWEIGHT_FOUNDATION_V2', kind: 'home', name: 'Bodyweight Foundations', split: 'Full body, 2 to 3 days', blurb: 'No equipment. Squat, hinge, push, pull and brace patterns at a pace that builds the habit.',
    level: [0, 0], goals: ['fitness', 'muscle', 'strength', 'lose', 'abs'], days: [2, 3], needs: 'none', review: 'draft', cycle: ['A', 'B', 'A'],
    defs: {
      A: D('Full Body A', 'full', 'L01:3x12@45 U05:3x10@45 B03:3x10@30 L08:3x12@45 C09:3x8@30 C04:3x25s@30'),
      B: D('Full Body B', 'full', 'L04:3x10@45 U01:3x10@45 B05:3x8@30 L02:3x12@45 C10:3x10@30 H20:3x25s@30'),
    } },
  { id: 'HOME_DUMBBELL_PPL_V2', kind: 'home', name: 'Dumbbell Push / Pull / Legs', split: 'Push, Pull, Legs, 3 to 6 days', blurb: 'A full muscle-building rotation with just a pair of dumbbells and a floor.',
    level: [1, 2], goals: ['muscle', 'strength', 'fitness'], days: [3, 6], needs: 'dumbbells', review: 'draft', cycle: ['PU', 'PL', 'LG', 'PU', 'PL', 'LG'],
    defs: {
      PU: D('Push', 'upper', 'H01:4x8@90 G18:3x10@75 G19:3x15@45 G31:3x12@45 U02:3x12@45'),
      PL: D('Pull', 'upper', 'G24:4x10@75 H14:3x12@60 G28:3x10@45 G29:3x12@45 G20:3x15@45 B03:3x12@30'),
      LG: D('Legs', 'lower', 'G02:4x10@90 G46:3x10@75 H08:3x10@60 H24:3x12@60 L13:4x15@45 C04:3x40s@30'),
    } },
  { id: 'HOME_DUMBBELL_UPPER_LOWER_V2', kind: 'home', name: 'Dumbbell Upper/Lower', split: 'Upper / Lower, 3 to 5 days', blurb: 'Simple alternating days with dumbbells for beginners and returning lifters.',
    level: [0, 1], goals: ['muscle', 'fitness', 'lose', 'strength'], days: [3, 5], needs: 'dumbbells', review: 'draft', cycle: ['UP', 'LO', 'UP', 'LO', 'UP'],
    defs: {
      UP: D('Upper', 'upper', 'H01:3x10@75 G24:3x10@75 G18:3x10@75 G28:3x12@45 G31:3x12@45'),
      LO: D('Lower', 'lower', 'G02:3x10@75 G46:3x10@75 H08:3x10@60 H24:3x12@60 L13:3x15@45 C09:3x10@30'),
    } },
  { id: 'HOME_BAND_FULLBODY_V2', kind: 'home', name: 'Resistance Band Full Body', split: 'Full body, 2 to 4 days', blurb: 'Bands only. Joint-friendly tension for legs, back, chest and shoulders.',
    level: [0, 1], goals: ['fitness', 'muscle', 'lose', 'mobility', 'strength'], days: [2, 4], ages: ['mid', 'senior', 'adult'], needs: 'bands', review: 'draft', cycle: ['A', 'B', 'A', 'B'],
    defs: {
      A: D('Band Full Body A', 'full', 'H22:3x15@45 H04:3x12@45 H02:3x12@45 H23:3x15@30 H17:3x12@45 H19:3x20s@30'),
      B: D('Band Full Body B', 'full', 'H05:3x15@30 H25:3x12@45 H03:3x15@30 H12:3x12@30 H13:3x12@30 L08:3x15@30'),
    } },
  { id: 'HOME_FAT_BURN_CIRCUITS_V2', kind: 'home', name: 'Home Fat-Burn Circuits', split: 'Circuits, 3 to 5 days', blurb: 'Work and rest intervals with bodyweight moves. Includes a low-impact day.',
    level: [0, 2], goals: ['lose'], days: [3, 5], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A', 'B'],
    defs: {
      A: D('Circuit A', 'full', 'F04:3x40s@20 L01:3x15@20 C06:3x30s@20 U05:3x12@20 F05:3x40s@20 L04:3x12@20'),
      B: D('Circuit B', 'full', 'F09:3x40s@20 L02:3x15@20 F03:3x40s@20 U02:3x10@20 C02:3x20@20 L08:3x15@20'),
      C: D('Low-Impact Circuit', 'full', 'H10:3x60s@20 L01:3x15@20 U05:3x12@20 H18:3x12@20 C09:3x10@20 L08:3x15@20'),
    } },
  { id: 'HOME_CALISTHENICS_V2', kind: 'home', name: 'Calisthenics Strength', split: 'Push, Pull, Legs, 3 to 5 days', blurb: 'Push-up and pull-up progressions with a bar for people who want bodyweight strength.',
    level: [1, 2], goals: ['strength', 'muscle', 'fitness'], days: [3, 5], needs: 'bar', review: 'draft', cycle: ['PU', 'PL', 'LG', 'PU', 'PL'],
    defs: {
      PU: D('Push', 'upper', 'U02:4x10@90 U06:3x10@75 U07:3x8@90 U04:3x10@60 U08:3x12@60 C04:3x45s@30'),
      PL: D('Pull', 'upper', 'G27:4x5@150 H06:3x6@120 H07:3x4@120 H26:3x30s@60 B03:3x12@45 G36:3x10@60'),
      LG: D('Legs and Core', 'lower', 'L07:3x8@90 L04:3x12@60 L09:3x10@60 L13:4x15@45 C03:3x12@45'),
    } },
  { id: 'HOME_CORE_ABS_V2', kind: 'home', name: 'Core and Abs Builder', split: 'Core focus, 3 to 5 days', blurb: 'Three rotating ab circuits covering front, sides and deep stabilisers.',
    level: [0, 2], goals: ['abs', 'lose', 'fitness'], days: [3, 5], focus: ['core'], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A', 'B'],
    defs: {
      A: D('Core A', 'core', 'C04:3x40s@30 C01:3x15@30 C10:3x12@30 C07:3x20@30 B05:3x10@30 H19:3x20s@30'),
      B: D('Core B', 'core', 'C05:3x30s@30 C02:3x20@30 C03:3x12@30 C11:3x20@30 C12:3x12@30 C09:3x10@30'),
      C: D('Core C', 'core', 'C13:3x10@30 C08:3x30s@30 C06:3x30s@30 H20:3x40s@30 B01:3x30s@30'),
    } },
  { id: 'HOME_GLUTE_LEG_V2', kind: 'home', name: 'Glutes and Legs at Home', split: 'Lower body focus, 3 to 4 days', blurb: 'Bridges, lunges and single-leg work that need nothing but floor space.',
    level: [0, 2], goals: ['muscle', 'fitness', 'lose', 'strength'], days: [3, 4], focus: ['legs', 'glutes'], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A'],
    defs: {
      A: D('Glute Day', 'lower', 'L08:4x15@45 L09:3x12@45 L04:3x12@45 L02:3x15@45 L10:3x15@30 L11:3x15@30'),
      B: D('Leg Day', 'lower', 'H28:3x12@45 L05:3x12@45 L06:3x10@45 L14:3x12@45 L13:4x15@30 L12:3x40s@45'),
      C: D('Single Leg Day', 'lower', 'H18:3x12@45 H09:3x8@45 L07:3x8@60 L09:3x12@45 H29:3x12@30'),
    } },
  { id: 'HOME_MOBILITY_FLOW_V2', kind: 'home', name: 'Mobility and Recovery Flow', split: 'Mobility, 3 days', blurb: 'Gentle flows for stiff hips, shoulders and back, plus light strength for stability.',
    level: [0, 0], goals: ['mobility', 'fitness'], days: [2, 4], ages: ['senior', 'mid', 'adult'], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A'],
    defs: {
      A: D('Flow A', 'mobility', 'W05:2x10@10 W06:2x6@10 M09:2x8@10 M02:2x30s@10 M07:2x30s@10 M04:2x30s@10'),
      B: D('Flow B', 'mobility', 'W05:2x10@10 M19:2x8@10 M11:3x30s@20 M08:2x30s@10 M15:2x30s@10 M03:2x30s@10'),
      C: D('Stability and Stretch', 'mobility', 'B05:3x8@20 C09:3x8@20 L08:3x10@20 H18:3x10@20 M05:2x30s@10 M10:2x30s@10'),
    } },
  { id: 'HOME_STAMINA_CIRCUITS_V2', kind: 'home', name: 'Stamina Circuits', split: 'Conditioning circuits, 3 to 4 days', blurb: 'Longer work rounds and short rests to build your engine without equipment.',
    level: [0, 2], goals: ['endurance', 'fitness'], days: [3, 4], needs: 'none', review: 'draft', cycle: ['A', 'B', 'C', 'A'],
    defs: {
      A: D('Engine A', 'cardio', 'W03:4x45s@30 L01:4x20@30 U05:3x15@30 C06:4x30s@30 C04:3x45s@30'),
      B: D('Engine B', 'cardio', 'F04:4x45s@30 L05:3x16@30 U01:3x15@30 F09:3x30s@30 C07:3x20@30'),
      C: D('Engine C', 'cardio', 'F05:4x60s@30 L04:3x15@30 U05:3x15@30 C02:3x20@30 C04:3x45s@30'),
    } },
]
