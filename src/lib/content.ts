export const LANGS = ['en'] as const
export type Lang = (typeof LANGS)[number]
export type L = { en: string } & Partial<Record<Lang, string>>
export const LANG_NAMES: Record<Lang, string> = { en: 'English' }
export const RTL: Lang[] = []
export const loc = (m: L | undefined, lang: Lang) => (m && (m[lang] || m.en)) || ''

export type Exercise = {
  id: string; name: L; cue: L; tip: L; type: 'R' | 'T'; category: string
  defaults: { sets: number; reps: number; seconds: number; rest: number }
  easierId?: string; harderId?: string; videoUrl: string; posterUrl: string; order: number
  difficulty?: 'beginner' | 'intermediate' | 'advanced'; equipment?: string; targets?: string; custom?: boolean
}

// id|name|type  (R reps, T timed). Source of truth: content-plan.md section 1
const RAW = `W01|Arm Circles|T W02|Jumping Jacks|T W03|High Knees|T W04|Hip Circles|T W05|Cat-Cow|R W06|World's Greatest Stretch|R W07|Inchworm|R
C01|Crunch|R C02|Bicycle Crunch|R C03|Leg Raise|R C04|Plank|T C05|Side Plank|T C06|Mountain Climbers|T C07|Russian Twist|R C08|Flutter Kicks|T C09|Dead Bug|R C10|Reverse Crunch|R C11|Heel Touches|R C12|Plank Shoulder Taps|R C13|V-Ups|R
U01|Knee Push-Up|R U02|Standard Push-Up|R U03|Wide Push-Up|R U04|Diamond Push-Up|R U05|Incline Push-Up|R U06|Decline Push-Up|R U07|Pike Push-Up|R U08|Chair Tricep Dips|R U09|Plank Up-Down|R U10|Archer Push-Up|R U11|Spiderman Push-Up|R
B01|Superman Hold|T B02|Superman Pulses|R B03|Reverse Snow Angels|R B04|Prone Y-T-W Raises|R B05|Bird Dog|R
L01|Bodyweight Squat|R L02|Sumo Squat|R L03|Jump Squat|R L04|Reverse Lunge|R L05|Walking Lunge|R L06|Side Lunge|R L07|Bulgarian Split Squat|R L08|Glute Bridge|R L09|Single-Leg Glute Bridge|R L10|Donkey Kick|R L11|Fire Hydrant|R L12|Wall Sit|T L13|Calf Raise|R L14|Curtsy Lunge|R
F01|Burpee|R F02|Squat Thrust|R F03|Skater Jumps|T F04|Star Jumps|T F05|Shadow Boxing|T F06|Bear Crawl|T F07|Tuck Jumps|R F08|Jump Lunges|R F09|Plank Jacks|T
M01|Child's Pose|T M02|Downward Dog|T M03|Cobra Stretch|T M04|Pigeon Pose|T M05|Hamstring Stretch|T M06|Standing Quad Stretch|T M07|Hip Flexor Lunge Stretch|T M08|Cross-Body Shoulder Stretch|T M09|Thread the Needle|R M10|Butterfly Stretch|T M11|Deep Squat Hold|T`

const CAT: Record<string, { cue: string; tip: string }> = {
  W: { cue: 'Move smoothly and breathe. Loosen up, no rush.', tip: 'Do not bounce or force the range.' },
  C: { cue: 'Ribs down, belly tight, move slowly with your breath.', tip: 'Do not pull on your neck.' },
  U: { cue: 'Body in one line, lower with control, press the floor away.', tip: 'Do not let your hips sag.' },
  B: { cue: 'Lift from your back muscles, keep your neck long.', tip: 'Do not crank your neck up.' },
  L: { cue: 'Weight in your heels, knees track over your toes.', tip: 'Do not let your knees cave in.' },
  F: { cue: 'Stay light on your feet and keep a steady rhythm.', tip: 'Land softly. Take the low-impact option when needed.' },
  M: { cue: 'Ease in, breathe slowly, let the stretch build.', tip: 'Never push into sharp pain.' },
}
// Holds and cardio moves need their own wording, the category line would be wrong for them.
const SPECIFIC: Record<string, { cue: string; tip: string }> = {
  C04: { cue: 'Forearms down, body in one straight line, squeeze your glutes and belly. Breathe steadily.', tip: 'Do not let your hips sag or pike up.' },
  C05: { cue: 'Stack your feet and shoulders, lift your hips, keep your body in one line.', tip: 'Do not let your hips drop toward the floor.' },
  C06: { cue: 'Hands under shoulders, drive your knees to your chest in a steady running rhythm.', tip: 'Keep your hips low and level, no bouncing up.' },
  C08: { cue: 'Lie back, lower back pressed down, small fast kicks with straight legs.', tip: 'If your back arches, raise your legs higher.' },
  B01: { cue: 'Lie face down, lift arms, chest and legs a little and hold. Look at the floor.', tip: 'Do not crank your neck up.' },
  L12: { cue: 'Back flat on the wall, thighs parallel to the floor, knees over ankles.', tip: 'Do not rest your hands on your thighs.' },
  F05: { cue: 'Light stance, punch from the hip, turn your shoulders and keep your guard up.', tip: 'Do not lock out your elbows.' },
  F06: { cue: 'Hips low, move opposite hand and knee, keep your back flat.', tip: 'Do not let your hips rise or twist.' },
  W01: { cue: 'Reach out wide and draw small to big circles, forward then backward.', tip: 'Keep your shoulders away from your ears.' },
  W05: { cue: 'On hands and knees, arch your back up as you breathe out, then drop and look up as you breathe in.', tip: 'Move with your breath, not fast.' },
  W06: { cue: 'Deep lunge, inside elbow toward the floor, then rotate and reach up. Switch sides each rep.', tip: 'Do not force the range, keep your back foot grounded.' },
  M09: { cue: 'From hands and knees, thread one arm under your chest, rest your shoulder, then open it up. Switch sides each rep.', tip: 'Never push into sharp pain.' },
}
const LADDERS = [
  ['U05', 'U01', 'U02', 'U03', 'U04'], ['U07', 'U06', 'U11', 'U10'],
  ['L01', 'L02', 'L04', 'L05', 'L06', 'L14', 'L07', 'L03'], ['L08', 'L09', 'L10', 'L11'],
  ['C01', 'C09', 'C10', 'C03', 'C02', 'C07', 'C13'], ['C04', 'C12', 'C05'], ['F04', 'W03', 'F03', 'F09', 'F01', 'F07'],
]
const ladderMap: Record<string, { e?: string; h?: string }> = {}
for (const l of LADDERS) l.forEach((id, i) => { ladderMap[id] = { e: l[i - 1], h: l[i + 1] } })

export const SEED_EXERCISES: Exercise[] = RAW.split(/\s(?=[A-Z]\d\d\|)/).map((r, i) => {
  const [id, name, type] = r.trim().split('|')
  const c = SPECIFIC[id] ?? CAT[id[0]]
  const t = type as 'R' | 'T'
  return {
    id, name: { en: name }, cue: { en: c.cue }, tip: { en: c.tip }, type: t, category: id[0],
    defaults: { sets: 3, reps: id[0] === 'U' || id[0] === 'F' ? 10 : 12, seconds: id[0] === 'M' ? 30 : 30, rest: 30 },
    easierId: ladderMap[id]?.e, harderId: ladderMap[id]?.h, videoUrl: '', posterUrl: '', order: i,
  }
})
export const CATEGORY_NAMES: Record<string, string> = { W: 'Warm-up', C: 'Core', U: 'Push', B: 'Back', L: 'Lower', F: 'Cardio', M: 'Mobility' }

export type Phase = { name: string; from: number; to: number; minutes: number; work: number; rest: number; rounds: number; pool?: string[]; sets?: number; reps?: number }
export type Program = {
  id: string; title: L; blurb: L; days: number; isFree: boolean; freeDays: number; phases: Phase[]
  restDow: number[]; pool: string[]; warm: string[]; cool: string[]; format: 'interval' | 'sets'; split?: boolean; order: number; unit: 'day' | 'week'
  course?: CourseInfo
}
export type CourseInfo = { productId: string; planId: string; price: number; kind: 'workout' | 'skin'; tagline: string; art: [string, string]; start: string }
const ids = (p: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => p + String(a + i).padStart(2, '0'))

export const PROGRAMS: Program[] = [
  { id: 'P1', title: { en: 'Foundation' }, blurb: { en: 'Fourteen gentle days to learn the moves and wake your body up. Short sessions, low pressure, and your joints get a warm welcome.' }, days: 14, isFree: true, freeDays: 14, restDow: [6, 7], format: 'interval', order: 1, unit: 'day',
    phases: [{ name: 'Wake the Body', from: 1, to: 7, minutes: 10, work: 30, rest: 30, rounds: 2 }, { name: 'Build the Base', from: 8, to: 14, minutes: 14, work: 30, rest: 30, rounds: 3 }],
    pool: ['L01', 'L04', 'L08', 'U05', 'U01', 'C04', 'C09', 'C01'], warm: ['W01', 'W02', 'W05', 'W07'], cool: ['M01', 'M02'] },
  { id: 'P2', title: { en: 'Six-Pack' }, blurb: { en: 'Thirty days of core training. Abs are built in the gym and revealed in the kitchen, so we promise strength, not a magic mirror.' }, days: 30, isFree: false, freeDays: 3, restDow: [], format: 'interval', order: 2, unit: 'day',
    phases: [
      { name: 'Ignite', from: 1, to: 7, minutes: 12, work: 30, rest: 30, rounds: 3, pool: ['C01', 'C09', 'C04', 'C10', 'C11'] },
      { name: 'Carve', from: 8, to: 15, minutes: 15, work: 40, rest: 20, rounds: 3, pool: ['C01', 'C02', 'C03', 'C04', 'C07', 'C12', 'C10'] },
      { name: 'Burn', from: 16, to: 23, minutes: 18, work: 40, rest: 20, rounds: 4, pool: ['C02', 'C03', 'C05', 'C06', 'C08', 'C07', 'F09'] },
      { name: 'Chisel', from: 24, to: 30, minutes: 20, work: 45, rest: 15, rounds: 4, pool: ['C13', 'C02', 'C06', 'C08', 'C12', 'F01', 'F06'] }],
    pool: ids('C', 1, 13), warm: ['W01', 'W02', 'W05'], cool: ['M01', 'M03'] },
  { id: 'P3', title: { en: 'Fat Burn' }, blurb: { en: 'Twenty-one days of hard 40 s, easy 20 s intervals. Your heart gets cardio, your sofa gets a break.' }, days: 21, isFree: false, freeDays: 0, restDow: [6, 7], format: 'interval', order: 3, unit: 'day',
    phases: [{ name: 'Spark', from: 1, to: 7, minutes: 20, work: 40, rest: 20, rounds: 3 }, { name: 'Flame', from: 8, to: 14, minutes: 22, work: 40, rest: 20, rounds: 4 }, { name: 'Inferno', from: 15, to: 21, minutes: 25, work: 45, rest: 15, rounds: 4 }],
    pool: [...ids('F', 1, 9), 'L01', 'L03', 'L08', 'C06'], warm: ['W02', 'W03'], cool: ['M01', 'M06'] },
  { id: 'P4', title: { en: 'Upper Body Power' }, blurb: { en: 'Eight weeks of push and pull strength, four sessions a week. Slightly more work each phase is how muscle gets the message.' }, days: 56, isFree: false, freeDays: 0, restDow: [3, 6, 7], format: 'sets', order: 4, unit: 'week',
    phases: [{ name: 'Foundation', from: 1, to: 14, minutes: 25, work: 0, rest: 60, rounds: 3, sets: 3, reps: 8, pool: ['U05', 'U01', 'U08', 'B02', 'B05', 'C04'] },
      { name: 'Build', from: 15, to: 35, minutes: 25, work: 0, rest: 50, rounds: 4, sets: 3, reps: 10, pool: ['U02', 'U03', 'U08', 'B03', 'B04', 'C12'] },
      { name: 'Power', from: 36, to: 56, minutes: 25, work: 0, rest: 45, rounds: 4, sets: 4, reps: 12, pool: ['U04', 'U06', 'U07', 'U11', 'U10', 'B01', 'B04'] }],
    pool: [...ids('U', 1, 11), ...ids('B', 1, 5), 'C04', 'C12'], warm: ['W01', 'W06'], cool: ['M08', 'M01'] },
  { id: 'P5', title: { en: 'Legs & Glutes' }, blurb: { en: 'Four weeks to wake up, shape and challenge your legs and glutes. Big muscles, big effort, big stairs-hating energy.' }, days: 28, isFree: false, freeDays: 0, restDow: [4, 7], format: 'interval', order: 5, unit: 'day',
    phases: [{ name: 'Activate', from: 1, to: 7, minutes: 20, work: 30, rest: 30, rounds: 3 }, { name: 'Shape', from: 8, to: 14, minutes: 20, work: 40, rest: 20, rounds: 3 }, { name: 'Burn', from: 15, to: 21, minutes: 20, work: 40, rest: 20, rounds: 4 }, { name: 'Peak', from: 22, to: 28, minutes: 20, work: 45, rest: 15, rounds: 4 }],
    pool: [...ids('L', 1, 14), 'F03'], warm: ['W04', 'W02'], cool: ['M04', 'M06', 'M07'] },
  { id: 'P6', title: { en: 'Superman' }, blurb: { en: 'Twenty-six weeks, six phases, one long arc. Slow and steady wins, and ends with the Superman Test.' }, days: 182, isFree: false, freeDays: 0, restDow: [6, 7], format: 'sets', split: true, order: 6, unit: 'week',
    phases: [{ name: 'Awaken', from: 1, to: 28, minutes: 20, work: 40, rest: 20, rounds: 3 }, { name: 'Forge', from: 29, to: 56, minutes: 25, work: 40, rest: 20, rounds: 3 }, { name: 'Burn', from: 57, to: 91, minutes: 30, work: 40, rest: 20, rounds: 4 },
      { name: 'Power', from: 92, to: 119, minutes: 35, work: 45, rest: 15, rounds: 4 }, { name: 'Beast', from: 120, to: 154, minutes: 40, work: 45, rest: 15, rounds: 4 }, { name: 'Superman', from: 155, to: 182, minutes: 40, work: 45, rest: 15, rounds: 4 }],
    pool: [], warm: ['W01', 'W02', 'W06'], cool: ['M01', 'M03', 'M08'] },
  { id: 'P7', title: { en: 'Mobility & Recovery' }, blurb: { en: 'Fourteen calm days of slow holds and easy breathing to release tension and move freely. Zero hustle, all flow.' }, days: 14, isFree: false, freeDays: 0, restDow: [], format: 'interval', order: 7, unit: 'day',
    phases: [{ name: 'Release', from: 1, to: 7, minutes: 8, work: 40, rest: 10, rounds: 1 }, { name: 'Flow', from: 8, to: 14, minutes: 12, work: 40, rest: 10, rounds: 1 }],
    pool: [...ids('M', 1, 11), 'W05', 'W06', 'B05'], warm: ['W05', 'W06'], cool: ['M01'] },
  { id: 'K1', title: { en: 'Zero Fat – 30 Days' }, blurb: { en: 'Thirty days of fat-burning intervals with a short nutrition note every day.' }, days: 30, isFree: false, freeDays: 0, restDow: [7], format: 'interval', order: 8, unit: 'day',
    course: { productId: 'prod_WUWpXKRV4Y5fp', planId: 'plan_zPh3wOOo8XzAo', price: 9.99, kind: 'workout', tagline: '30 days · fat burn', art: ['#7b4fa3', '#f08a4b'], start: 'Begin' },
    phases: [{ name: 'Ignite', from: 1, to: 10, minutes: 20, work: 40, rest: 20, rounds: 3 }, { name: 'Torch', from: 11, to: 20, minutes: 24, work: 40, rest: 20, rounds: 4 }, { name: 'Finish Strong', from: 21, to: 30, minutes: 28, work: 45, rest: 15, rounds: 4 }],
    pool: [...ids('F', 1, 9), 'L01', 'L03', 'L08', 'C06'], warm: ['W02', 'W03', 'W04'], cool: ['M01', 'M06'] },
  { id: 'K2', title: { en: 'V-Shape Body' }, blurb: { en: 'Thirty days of shoulder, back and chest work for a wider upper body.' }, days: 30, isFree: false, freeDays: 0, restDow: [3, 7], format: 'sets', order: 9, unit: 'day',
    course: { productId: 'prod_oqwnaMxQ1K7Bq', planId: 'plan_QOv3u5AlaVHZr', price: 9.99, kind: 'workout', tagline: '30 days · upper body', art: ['#3d7bff', '#c77be0'], start: 'Open' },
    phases: [{ name: 'Foundation', from: 1, to: 10, minutes: 22, work: 0, rest: 60, rounds: 3, sets: 3, reps: 8, pool: ['U05', 'U01', 'U08', 'B02', 'B05', 'B01'] },
      { name: 'Widen', from: 11, to: 20, minutes: 25, work: 0, rest: 50, rounds: 4, sets: 3, reps: 10, pool: ['U02', 'U03', 'U07', 'B03', 'B04', 'U08'] },
      { name: 'Sculpt', from: 21, to: 30, minutes: 28, work: 0, rest: 45, rounds: 4, sets: 4, reps: 12, pool: ['U04', 'U06', 'U07', 'U11', 'B04', 'B01'] }],
    pool: [...ids('U', 1, 11), ...ids('B', 1, 5)], warm: ['W01', 'W06'], cool: ['M08', 'M01'] },
  { id: 'K3', title: { en: '30-Day Glass Skin' }, blurb: { en: 'A calm daily routine for clearer, smoother skin. Steps, photos, videos and short reads. No timers.' }, days: 30, isFree: false, freeDays: 0, restDow: [], format: 'interval', order: 10, unit: 'day',
    course: { productId: 'prod_UFGqCblfi7EIT', planId: 'plan_haYwvnhxVHscg', price: 9.99, kind: 'skin', tagline: '30 days · skincare', art: ['#c45a9a', '#ffb48a'], start: 'Start' },
    phases: [{ name: 'Reset', from: 1, to: 7, minutes: 6, work: 0, rest: 0, rounds: 1 }, { name: 'Repair', from: 8, to: 15, minutes: 8, work: 0, rest: 0, rounds: 1 }, { name: 'Glow', from: 16, to: 23, minutes: 8, work: 0, rest: 0, rounds: 1 }, { name: 'Lock In', from: 24, to: 30, minutes: 6, work: 0, rest: 0, rounds: 1 }],
    pool: [], warm: [], cool: [] },
]

export type QuickWorkout = { id: string; title: L; minutes: number; isFree: boolean; exercises: string[]; work: number; rest: number; rounds: number }
// Every quick workout adds up to its title: moves x rounds x (work + rest) is within a few seconds of the minutes shown.
export const QUICKS: QuickWorkout[] = [
  { id: 'Q1', title: { en: 'Wake-Up 5' }, minutes: 5, isFree: true, exercises: ['W01', 'W04', 'W05', 'W06', 'W02', 'W07'], work: 40, rest: 10, rounds: 1 },
  { id: 'Q2', title: { en: 'Desk Reset 5' }, minutes: 5, isFree: true, exercises: ['W01', 'M08', 'M09', 'W05', 'M07', 'M05'], work: 40, rest: 10, rounds: 1 },
  { id: 'Q3', title: { en: 'Bedtime Stretch 6' }, minutes: 6, isFree: true, exercises: ['M03', 'M02', 'M05', 'M07', 'M04', 'M10', 'M01'], work: 40, rest: 10, rounds: 1 },
  { id: 'Q4', title: { en: 'Core Blast 7' }, minutes: 7, isFree: true, exercises: ['C09', 'C01', 'C02', 'C04', 'C08', 'C06', 'C07'], work: 40, rest: 20, rounds: 1 },
  { id: 'Q5', title: { en: 'Legs on Fire 8' }, minutes: 8, isFree: true, exercises: ['L01', 'L02', 'L04', 'L06', 'L03', 'L08', 'L13', 'L12'], work: 40, rest: 20, rounds: 1 },
  { id: 'Q6', title: { en: 'Push Burn 8' }, minutes: 8, isFree: true, exercises: ['U01', 'U02', 'U03', 'U07', 'U08', 'U09', 'C12', 'C04'], work: 40, rest: 20, rounds: 1 },
  { id: 'Q7', title: { en: 'Cardio Spark 7' }, minutes: 7, isFree: false, exercises: ['W02', 'W03', 'F04', 'F03', 'F09', 'F05', 'F01'], work: 40, rest: 20, rounds: 1 },
  { id: 'Q8', title: { en: 'Full-Body 10' }, minutes: 10, isFree: false, exercises: ['L01', 'U01', 'L04', 'C04', 'F06'], work: 40, rest: 20, rounds: 2 },
]

// ---------- Glass Skin course (no timers: routine steps, a picture, a video and a short read) ----------
export type SkinDay = { day: number; phase: string; title: string; minutes: number; am: string[]; pm: string[]; read: { title: string; body: string }; habit: string }
const READS: [string, string][] = [
  ['Skin, simply', 'Healthy skin mostly comes from a few steps done every day. This month is about rhythm, not a long shelf of products.'],
  ['What your skin type really means', 'Oily, dry, combination or sensitive describes how your skin feels a few hours after washing. Notice it before you decide what to buy.'],
  ['Why cleansing gently matters', 'Squeaky clean means stripped. A mild cleanser and lukewarm water remove the day without damaging your barrier.'],
  ['The moisture barrier', 'Your outer layer keeps water in and irritation out. Most dryness and stinging comes from a barrier that needs rest, not another active.'],
  ['SPF is the anti-aging step', 'Daily sunscreen does more for tone and texture over time than anything else in the routine. Two finger-lengths for face and neck.'],
  ['Hydration versus moisture', 'Humectants pull water in, moisturizers seal it. Layer in that order on slightly damp skin.'],
  ['Check in: week one', 'Take a photo in daylight today. You will compare it with day 30. Skip judging, just record.'],
  ['Pillowcases and phones', 'Anything that touches your face often is worth wiping or washing weekly. It is a small step with a clear effect.'],
  ['Gentle exfoliation', 'One mild exfoliant a few nights a week smooths texture. More is not better, redness is your signal to stop.'],
  ['Niacinamide in plain words', 'A well-tolerated ingredient that supports the barrier and helps with oil and uneven tone. Start with a low strength.'],
  ['Eating for your skin', 'Regular meals, enough protein, fruit and vegetables, and water support skin from the inside. No single food does it alone.'],
  ['Sleep and skin repair', 'Skin renews overnight. A steady bedtime helps more than an extra serum.'],
  ['Patch testing', 'Try new products on a small spot for a few days first. Introduce one new thing at a time so you know what helps.'],
  ['Face massage basics', 'Two minutes of light, upward strokes with clean hands and a little oil or cream can ease tension. Never drag the skin.'],
  ['Check in: halfway', 'Photo in the same light as day 7. Notice texture and calm, not perfection.'],
  ['Stress and breakouts', 'Stress can nudge oil and inflammation. A short walk or slow breathing is part of the routine too.'],
  ['Treating dark marks', 'Marks fade slowly and fade faster with daily SPF. Picking makes them last longer.'],
  ['Lips, eyes and neck', 'The thin skin around eyes and the neck are often forgotten. Bring your moisturizer and SPF down to them.'],
  ['Water, honestly', 'Drinking enough keeps you well. It will not replace moisturizer, but dehydration shows on your face.'],
  ['Masks without the hype', 'A hydrating mask once or twice a week is a pleasant extra. It is optional, your daily steps matter more.'],
  ['Makeup and skin', 'Remove makeup every night. A first cleanse with balm or oil, then your normal cleanser.'],
  ['Check in: week three', 'Photo time. By now the routine should feel automatic.'],
  ['Hands off', 'Touching and picking spread bacteria and slow healing. Hydrocolloid patches protect a spot and keep you from picking.'],
  ['Seasons change skin', 'Lighter cream in summer and richer in winter is normal. Adjust texture, keep the same steps.'],
  ['When to see a professional', 'Painful, cystic or persistent problems deserve a dermatologist. This course is general guidance, not medical advice.'],
  ['Simplify your shelf', 'Keep what you use and what works. Fewer products used consistently beat many used sometimes.'],
  ['Habits that last', 'Attach your routine to something you already do, like brushing your teeth. That is what makes it stick.'],
  ['Travel routine', 'Decant into small bottles and keep the essentials: cleanser, moisturizer, SPF.'],
  ['Check in: almost there', 'Photo number four. Look at what changed in texture, comfort and how often you reach for your face.'],
  ['Day 30: your routine, for good', 'Compare your photos. Keep the steps that earned their place and carry on. Consistency is the whole secret.'],
]
export function skinDay(p: Program, day: number): SkinDay {
  const d = Math.min(Math.max(1, day), 30)
  const ph = p.phases.find((x) => d >= x.from && d <= x.to) ?? p.phases[0]
  const pmTreat = d % 7 === 0 ? 'Hydrating mask, 10 minutes, then rinse' : d % 3 === 0 ? 'Gentle exfoliant (skip if skin feels tender)' : d % 3 === 1 ? 'Niacinamide serum, 2 to 3 drops' : 'Hydrating serum on slightly damp skin'
  const [rt, rb] = READS[d - 1]
  return {
    day: d, phase: ph.name, title: rt, minutes: ph.minutes,
    am: ['Rinse or cleanse with a mild cleanser', 'Hydrating serum on damp skin', 'Moisturizer', 'SPF 30 or higher, two finger-lengths'],
    pm: ['Remove makeup or sunscreen first if you wore it', 'Cleanse', pmTreat, 'Moisturizer'],
    read: { title: rt, body: rb },
    habit: ['Drink a glass of water', 'Wash your pillowcase this week', 'Take three slow breaths before bed', 'Wipe your phone screen', 'Skip touching your face today', 'Take a 10-minute walk'][d % 6],
  }
}
