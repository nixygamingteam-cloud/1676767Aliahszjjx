/** VIP course content: text lives here, the admin only swaps images and videos. Educational, not medical advice. */
import type { Phase, Program } from './content'

export type CourseKind = 'fat' | 'vshape' | 'skin' | 'generic'
export const courseKind = (p: Program): CourseKind => (p.id === 'K1' ? 'fat' : p.id === 'K2' ? 'vshape' : p.id === 'K3' ? 'skin' : 'generic')

export type CourseMeta = {
  goal: string; who: string[]; need: string[]; science: string; week: string[]; phaseNotes: Record<string, { focus: string; progress: string; effort: string }>
  finish: { title: string; text: string; next: string[] }
}

const META: Record<string, CourseMeta> = {
  K1: {
    goal: 'Burn more energy across 30 days with interval training, and pair it with simple eating habits so the deficit actually exists.',
    who: ['You can do 20 minutes of mixed bodyweight work without stopping to cry', 'You want a clear plan, not a coach shouting', 'You are fine with sweating on purpose'],
    need: ['A bit of floor space', 'A timer (the app has one)', 'Shoes you can jump in', 'Water, and a fridge you are on speaking terms with'],
    science: 'Fat loss needs a sustained energy deficit. Intervals raise your heart rate quickly, so you spend more energy per minute and keep breathing a little harder afterwards (the "afterburn" is real but modest, think 6 to 15 percent of the session). Food habits do the heavy lifting, so every day has one short nutrition note.',
    week: ['Mon to Sat: interval session', 'Sun: rest day (your muscles are not lazy, they are rebuilding)', 'Each session: warm-up, rounds of work and rest, cool-down'],
    phaseNotes: {
      Ignite: { focus: 'Learn the moves and the rhythm. Work 40 s, rest 20 s (2:1).', progress: 'Add one round once the last round feels the same as the first.', effort: 'RPE 6 to 7 of 10: you can say a short sentence, not a speech.' },
      Torch: { focus: 'More rounds, same rhythm. Your heart rate stays high for longer.', progress: 'Keep rest at 20 s. Swap a move for its harder version when it feels easy.', effort: 'RPE 7 to 8 of 10: short words only.' },
      'Finish Strong': { focus: 'Longest sessions, shortest rest. Work 45 s, rest 15 s (3:1).', progress: 'Hold the pace. Quality beats speed when form slips.', effort: 'RPE 8 to 9 of 10 on the last round, never a form-breaking 10.' },
    },
    finish: { title: 'Thirty days. Zero excuses left.', text: 'You trained, you ate with a plan and you showed up on the boring days. That is the whole trick.', next: ['Keep two to three interval days per week', 'Add a strength day so you keep your muscle while you lean out', 'Retest: repeat day 1 and compare how it feels'] },
  },
  K2: {
    goal: 'Build wider shoulders and a thicker back and chest in 30 days with a push and pull split and progressive overload.',
    who: ['You can do a few push-ups with good form', 'You want upper body shape, not just a sweat', 'You are okay with a rest timer being the boss'],
    need: ['Floor space and a wall', 'A pair of dumbbells or a backpack with books', 'A sturdy table or bar for rows (optional)', 'A protein source you actually enjoy'],
    science: 'Muscle grows when you train a muscle hard enough, often enough, and then recover. Research on hypertrophy supports roughly 10 to 20 hard sets per muscle group per week, close to failure (1 to 3 reps in reserve), with 6 to 12 reps for most sets. Progressive overload means doing slightly more over time: one more rep, one more set or slower reps. Wide shoulders come from the side delts and a strong back (lats), so they get the volume.',
    week: ['Push days: chest, front and side delts, triceps', 'Pull days: lats, upper back, rear delts, biceps', 'Rest days: Wednesday and Sunday', 'Rest 45 to 60 s between sets, longer on heavy ones'],
    phaseNotes: {
      Foundation: { focus: '3 sets of 8. Learn the form, 3 s down, 1 s up.', progress: 'When all sets hit 8 clean reps, make the move harder or slower.', effort: 'RIR 3: stop three clean reps before failure.' },
      Widen: { focus: '3 to 4 sets of 10 with more side delt and lat work.', progress: 'Add a rep per set per week until you reach the top of the range.', effort: 'RIR 2: it should burn, not shake.' },
      Sculpt: { focus: '4 sets of 12 with a controlled stretch at the bottom of every rep.', progress: 'Shorten rest by 5 s or slow the tempo for extra challenge.', effort: 'RIR 1 to 2: the last set is a proper fight.' },
    },
    finish: { title: 'Thirty days wider.', text: 'You trained push and pull, tracked your overload and recovered like an adult. Your shirts may now have opinions.', next: ['Repeat the Sculpt phase with heavier variations', 'Add a lower body day so the pyramid has a base', 'Eat roughly 1.6 to 2.2 g protein per kg of body weight'] },
  },
  K3: {
    goal: 'Build a calm daily routine for clearer, more comfortable skin in 30 days, matched to your skin type.',
    who: ['You want fewer products and better habits', 'You are fine with slow, boring and effective', 'You have no medical skin condition (if you do, ask a professional first)'],
    need: ['A gentle cleanser', 'A moisturizer', 'Broad-spectrum SPF 30 or higher', 'One clean towel and 6 minutes twice a day'],
    science: 'Your skin barrier keeps water in and irritants out. Most routines fail because they strip it. Gentle cleansing, humectants plus a moisturizer, and daily sunscreen have the best evidence for comfort, texture and long-term skin health. Actives like niacinamide or mild exfoliants are optional extras added slowly, one at a time. This is general education, not medical advice.',
    week: ['Every day: morning (cleanse, hydrate, moisturize, SPF) and evening (cleanse, treat, moisturize)', 'Day 7, 14, 21, 28: photo check-in in the same daylight', 'Skin treatments only on set evenings, never all at once'],
    phaseNotes: {
      Reset: { focus: 'Strip the routine down to cleanse, moisturize, SPF.', progress: 'Nothing new for 7 days. Boring is the plan.', effort: 'No stinging allowed.' },
      Repair: { focus: 'Support the barrier with hydration and one gentle active.', progress: 'Patch test, then add one product. Wait a week.', effort: 'If it tingles for more than a minute, stop.' },
      Glow: { focus: 'Even tone and smoother texture with consistent SPF and gentle exfoliation.', progress: 'Exfoliate at most 2 evenings a week.', effort: 'Redness is a stop sign.' },
      'Lock In': { focus: 'Simplify. Keep what works, drop what does not.', progress: 'Write down your final shelf of 4 to 5 products.', effort: 'Easy. You are basically a pro now.' },
    },
    finish: { title: 'Day 30. Your skin has entered the chat.', text: 'You built a routine you can keep. Compare your photos from day 1 and day 30, then keep the steps that earned their place.', next: ['Keep morning SPF forever', 'Re-check your skin type each season', 'See a dermatologist for painful or persistent problems'] },
  },
}

export function courseMeta(p: Program): CourseMeta {
  const m = META[p.id]
  if (m) return m
  return {
    goal: p.blurb.en, who: ['Anyone ready for a structured, day by day path'], need: ['A little space', 'A timer (built in)', 'Comfortable clothes'],
    science: 'Consistency beats intensity. A path that gets slightly harder every week lets your body adapt without burning you out.',
    week: ['Train most days, rest when the calendar says rest', 'Each session: warm-up, main work, cool-down'],
    phaseNotes: Object.fromEntries(p.phases.map((ph, i) => [ph.name, { focus: i === 0 ? 'Learn the moves at an easy pace.' : 'Same moves, a little more work.', progress: 'Add a round when the last one feels like the first.', effort: `About ${ph.minutes} minutes per day.` }])),
    finish: { title: 'Course complete.', text: 'You showed up every day of the plan. That is the hard part.', next: ['Repeat the last phase', 'Try another course'] },
  }
}

export const phaseDays = (ph: Phase) => ph.to - ph.from + 1
export const weekOf = (day: number) => Math.ceil(day / 7)
export const phaseIndex = (p: Program, day: number) => Math.max(0, p.phases.findIndex((x) => day >= x.from && day <= x.to))

/** K1: one short nutrition note per day. */
export const NUTRITION: string[] = [
  'Drink a glass of water before each meal. Thirst loves pretending to be hunger.',
  'Build plates around protein: it keeps you full longer than a salad with trust issues.',
  'Do not skip breakfast to "save calories" and then eat the fridge at 4 pm.',
  'Swap one sugary drink for water or sparkling water today.',
  'Half your plate vegetables. Yes, the colourful ones.',
  'Eat slowly. Fullness takes about 20 minutes to reach your brain.',
  'Rest day: eat normally. Your recovery is not a punishment event.',
  'Aim for a palm of protein at every meal.',
  'Keep one snack ready that is not from a vending machine.',
  'Check in: are you sleeping 7+ hours? Poor sleep raises hunger hormones.',
  'Swap refined carbs for whole grains once today.',
  'Cook once, eat twice. Future you will be lazy and well fed.',
  'Add fibre: beans, oats, fruit. It helps fullness and digestion.',
  'Watch liquid calories: juice and fancy coffees count.',
  'Rest day: take a walk and a proper breakfast.',
  'Use a smaller plate. Placebo, but it works on lots of people.',
  'Protein plus fibre at lunch to avoid the 3 pm crash.',
  'Restaurant rule: ask for sauce on the side, not a lecture.',
  'Salt and water: you may hold a bit of water after hard days. It is not fat.',
  'Plan tomorrow\'s meals tonight. Hungry you makes bad decisions.',
  'Rest day: batch prep three lunches.',
  'Eat the rainbow, with at least three colours today.',
  'Cut late-night snacking by brushing your teeth earlier.',
  'A modest deficit (about 300 to 500 kcal a day) is sustainable. Crash diets are not.',
  'Add a source of healthy fat: nuts, olive oil or fish.',
  'Alcohol adds quiet calories and wrecks sleep. Maybe skip tonight.',
  'Rest day: no weighing, just a sanity check of how clothes fit.',
  'Eat protein within a few hours after training. No need to rush with a stopwatch.',
  'Check your portions honestly today. No guilt, just data.',
  'Day 30: keep three habits that made you feel best. Ditch the rest.',
]
export const nutritionFor = (day: number) => NUTRITION[Math.min(Math.max(day, 1), 30) - 1]

/** K2: tempo and rest rules per phase (matches the phase sets and reps in the program). */
export const VSHAPE_TEMPO: Record<string, { tempo: string; rest: string; note: string }> = {
  Foundation: { tempo: '3-1-1-0', rest: '60 s', note: '3 s down, 1 s pause, 1 s up.' },
  Widen: { tempo: '2-1-1-0', rest: '50 s', note: 'Pause one second at the stretch.' },
  Sculpt: { tempo: '2-0-2-1', rest: '45 s', note: 'Squeeze one second at the top.' },
}
export const MUSCLE_TILES = [
  { k: 'delts', name: 'Shoulders', cue: 'Side delts make you look wider.', push: true },
  { k: 'chest', name: 'Chest', cue: 'Push-ups and presses, full range.', push: true },
  { k: 'lats', name: 'Lats', cue: 'The wings. Pull your elbows to your pockets.', push: false },
  { k: 'upper', name: 'Upper back', cue: 'Posture and thickness.', push: false },
  { k: 'tri', name: 'Triceps', cue: 'Two thirds of your arm size.', push: true },
  { k: 'bi', name: 'Biceps', cue: 'Hit as a bonus on pull days.', push: false },
]

/** K3: five skin types, each with its own steps, product picks, tips and ingredient notes. */
export type SkinKey = 'oily' | 'dry' | 'combination' | 'sensitive' | 'normal'
export type SkinLabStep = { id: string; when: 'am' | 'pm'; title: string; how: string; product: string; tip: string }
export type SkinLab = { key: SkinKey; label: string; emoji: string; summary: string; steps: SkinLabStep[]; ingredients: { name: string; why: string; caution: string }[]; dos: string[]; donts: string[]; products: string[]; tips: string[] }
const st = (id: string, when: 'am' | 'pm', title: string, how: string, product: string, tip: string): SkinLabStep => ({ id, when, title, how, product, tip })
export const SKIN_KEYS: SkinKey[] = ['oily', 'dry', 'combination', 'sensitive', 'normal']
export const SKIN_LAB: Record<SkinKey, SkinLab> = {
  oily: {
    key: 'oily', label: 'Oily', emoji: '💧', summary: 'Shiny by noon and big opinions about pores. The goal is balance, not squeaky dryness: stripping triggers even more oil.',
    steps: [
      st('am-clean', 'am', 'Gel cleanse', 'Massage 30 s with lukewarm water, pat dry.', 'Gel or foaming gentle cleanser', 'Once in the morning is plenty if you wash at night.'),
      st('am-hydrate', 'am', 'Light hydrator', 'Two drops on damp skin.', 'Water-based serum, hyaluronic acid', 'Damp skin holds more water.'),
      st('am-moist', 'am', 'Oil-free moisturizer', 'A pea-sized amount, whole face.', 'Gel-cream, non-comedogenic', 'Skipping it can make oil worse.'),
      st('am-spf', 'am', 'SPF 30+', 'Two finger-lengths.', 'Fluid or gel sunscreen, matte finish', 'Reapply if you are outdoors for hours.'),
      st('pm-clean', 'pm', 'Gel cleanse', 'Remove sunscreen first with a balm if needed.', 'Gentle gel cleanser', 'No scrubs, no hot water.'),
      st('pm-treat', 'pm', 'Treat', 'Niacinamide most nights; mild BHA 2 nights a week.', 'Niacinamide 2 to 5 percent; salicylic acid 0.5 to 2 percent', 'Add one active at a time.'),
      st('pm-moist', 'pm', 'Light moisturizer', 'Thin layer to seal.', 'Oil-free gel-cream', 'Done. Go sleep.'),
    ],
    ingredients: [{ name: 'Niacinamide', why: 'Supports the barrier and can reduce the look of oil and pores.', caution: 'Start at low strength; stop if flushed.' }, { name: 'Salicylic acid (BHA)', why: 'Oil-soluble, helps clear congested pores.', caution: 'Can dry you out. Max 2 nights a week to start.' }, { name: 'Hyaluronic acid', why: 'Pulls water into the top layer.', caution: 'Use on damp skin, then seal with moisturizer.' }],
    dos: ['Wash gently twice a day at most', 'Use oil-free or non-comedogenic products', 'Moisturize every day', 'Wear SPF every morning'],
    donts: ['Scrub hard', 'Skip moisturizer', 'Use hot water', 'Pop spots (hello, marks)'],
    products: ['Gel cleanser', 'Water-based serum', 'Gel moisturizer', 'Matte SPF'],
    tips: ['Blotting paper beats washing 5 times a day.', 'Change your pillowcase weekly.', 'Oil is not dirt. It is your skin doing too much of a good thing.'],
  },
  dry: {
    key: 'dry', label: 'Dry', emoji: '🏜️', summary: 'Tight, rough or flaky. It needs water first and then something to seal it in.',
    steps: [
      st('am-clean', 'am', 'Rinse or creamy cleanse', 'Water only is okay if you are not oily.', 'Creamy fragrance-free cleanser', 'Lukewarm water, never hot.'),
      st('am-hydrate', 'am', 'Hydrating serum', 'On damp skin.', 'Hyaluronic acid or glycerin serum', 'Layer before cream.'),
      st('am-moist', 'am', 'Rich moisturizer', 'Press in, do not rub.', 'Ceramide cream', 'Apply while still slightly damp.'),
      st('am-spf', 'am', 'SPF 30+', 'Two finger-lengths.', 'Cream or hydrating sunscreen', 'Dry skin likes creamy textures.'),
      st('pm-clean', 'pm', 'Cream or balm cleanse', 'Massage, then wipe with a warm cloth.', 'Cleansing balm or milk', 'Skip foaming cleansers.'),
      st('pm-treat', 'pm', 'Barrier boost', 'A few drops of serum, then a thicker layer.', 'Glycerin, ceramides, panthenol', 'Exfoliate once a week at most.'),
      st('pm-moist', 'pm', 'Seal it', 'A slightly thicker layer than the morning.', 'Rich cream or light balm on dry patches', 'Lips and hands count too.'),
    ],
    ingredients: [{ name: 'Ceramides', why: 'Fats that are part of the skin barrier.', caution: 'Rarely irritating.' }, { name: 'Glycerin', why: 'A humectant that attracts water.', caution: 'Seal with a cream in dry air.' }, { name: 'Panthenol (B5)', why: 'Soothes and softens.', caution: 'Very well tolerated.' }],
    dos: ['Moisturize on damp skin', 'Use lukewarm water', 'Add a humidifier in winter', 'Reapply hand cream often'],
    donts: ['Take long hot showers', 'Use harsh foaming cleansers', 'Over-exfoliate', 'Forget lips'],
    products: ['Cream cleanser', 'Hyaluronic serum', 'Ceramide cream', 'Cream SPF'],
    tips: ['Flaky skin does not need scrubbing. It needs moisture.', 'Short showers help more than any serum.', 'Drinking water helps you, moisturizer helps your face.'],
  },
  combination: {
    key: 'combination', label: 'Combination', emoji: '⚖️', summary: 'Oily T-zone, drier cheeks. Treat the zones differently, but keep the routine simple.',
    steps: [
      st('am-clean', 'am', 'Balanced cleanse', 'Gentle gel or lotion cleanser.', 'Mild, pH-balanced cleanser', 'T-zone first, cheeks last.'),
      st('am-hydrate', 'am', 'Hydrating serum', 'All over.', 'Hyaluronic acid', 'Light texture.'),
      st('am-moist', 'am', 'Zoned moisturizer', 'Light gel on the T-zone, a bit more cream on cheeks.', 'Gel-cream; cream for dry areas', 'Two textures are allowed.'),
      st('am-spf', 'am', 'SPF 30+', 'Two finger-lengths.', 'Lightweight sunscreen', 'Mineral or hybrid both work.'),
      st('pm-clean', 'pm', 'Balanced cleanse', 'Gentle, lukewarm.', 'Same cleanser', 'Skip scrubs.'),
      st('pm-treat', 'pm', 'Targeted treat', 'Niacinamide all over; mild exfoliant on the T-zone only.', 'Niacinamide, mild BHA for T-zone', 'Use actives on alternating nights.'),
      st('pm-moist', 'pm', 'Moisturize', 'Light on T-zone, richer on cheeks.', 'Gel-cream and cream', 'Done.'),
    ],
    ingredients: [{ name: 'Niacinamide', why: 'Balances the look of oil without drying.', caution: 'Start low.' }, { name: 'Hyaluronic acid', why: 'Light hydration for all areas.', caution: 'Use on damp skin.' }, { name: 'Lactic acid (AHA)', why: 'Gentle exfoliation on rough patches.', caution: 'Once a week to start.' }],
    dos: ['Treat zones differently', 'Keep textures light', 'Introduce actives one at a time', 'Use SPF daily'],
    donts: ['Use one heavy cream on the whole face', 'Strip the T-zone', 'Layer many actives', 'Skip patch tests'],
    products: ['Mild cleanser', 'Hydrating serum', 'Gel-cream and cream', 'Light SPF'],
    tips: ['Your cheeks and your forehead are different countries.', 'A few spots of richer cream beat a thick layer everywhere.', 'Watch seasons: your zones may shift.'],
  },
  sensitive: {
    key: 'sensitive', label: 'Sensitive', emoji: '🌸', summary: 'Reacts easily. The best routine is the shortest one: fewer products, fewer surprises.',
    steps: [
      st('am-clean', 'am', 'Rinse or mild cleanse', 'Lukewarm water, fingertips only.', 'Fragrance-free cleanser', 'Pat dry, never rub.'),
      st('am-hydrate', 'am', 'Soothing hydrator (optional)', 'Only if skin feels tight.', 'Glycerin, panthenol or centella', 'Skip if irritated.'),
      st('am-moist', 'am', 'Simple moisturizer', 'Thin layer.', 'Fragrance-free ceramide moisturizer', 'Less is more.'),
      st('am-spf', 'am', 'Mineral SPF 30+', 'Two finger-lengths.', 'Zinc oxide or titanium dioxide sunscreen', 'Mineral filters are usually gentler.'),
      st('pm-clean', 'pm', 'Mild cleanse', 'Short and lukewarm.', 'Same gentle cleanser', 'No hot water.'),
      st('pm-treat', 'pm', 'Calm only', 'No actives while skin is reactive.', 'Centella, panthenol, oat', 'Patch test everything new for 3 days.'),
      st('pm-moist', 'pm', 'Barrier cream', 'Thin layer.', 'Fragrance-free ceramide cream', 'Same product, different time.'),
    ],
    ingredients: [{ name: 'Centella asiatica', why: 'Often used to calm the look of irritated skin.', caution: 'Patch test first.' }, { name: 'Colloidal oat', why: 'Soothing and comfortable.', caution: 'Avoid if you are allergic to oats.' }, { name: 'Zinc oxide', why: 'A mineral sunscreen filter with low irritation risk.', caution: 'Can leave a cast; blend well.' }],
    dos: ['Choose fragrance-free', 'Patch test everything', 'Keep it to 3 to 4 products', 'Use lukewarm water'],
    donts: ['Start two products in one week', 'Use essential oils or fragrance', 'Scrub or use hot water', 'Ignore stinging'],
    products: ['Fragrance-free cleanser', 'Ceramide moisturizer', 'Mineral SPF', 'Optional soothing serum'],
    tips: ['If it burns, stop and rinse. Your skin is not being dramatic.', 'Persistent redness or rash needs a professional, not a new product.', 'Boring routines win.'],
  },
  normal: {
    key: 'normal', label: 'Normal', emoji: '✨', summary: 'Balanced and comfortable. Your job is to keep it that way and protect it from the sun.',
    steps: [
      st('am-clean', 'am', 'Gentle cleanse', 'Lukewarm water.', 'Mild cleanser', 'A rinse is enough some mornings.'),
      st('am-hydrate', 'am', 'Hydrating serum', 'On damp skin.', 'Hyaluronic acid', 'Optional but pleasant.'),
      st('am-moist', 'am', 'Light moisturizer', 'Pea-sized.', 'Light to medium cream', 'Adjust by season.'),
      st('am-spf', 'am', 'SPF 30+', 'Two finger-lengths.', 'Any elegant sunscreen you will actually wear', 'The best SPF is the one you use.'),
      st('pm-clean', 'pm', 'Gentle cleanse', 'Remove sunscreen first.', 'Mild cleanser', 'Double cleanse if you wore makeup.'),
      st('pm-treat', 'pm', 'Treat (rotate)', 'Niacinamide or a mild exfoliant on alternate nights.', 'Niacinamide, lactic acid', 'One active at a time.'),
      st('pm-moist', 'pm', 'Moisturize', 'Seal in.', 'Light to medium cream', 'Done.'),
    ],
    ingredients: [{ name: 'Niacinamide', why: 'Supports barrier and even tone.', caution: 'Start low.' }, { name: 'Vitamin C (morning)', why: 'Antioxidant that pairs well with SPF.', caution: 'Can sting; start every other day.' }, { name: 'Hyaluronic acid', why: 'Everyday hydration.', caution: 'Use on damp skin.' }],
    dos: ['Keep it simple', 'Use SPF daily', 'Change texture with the seasons', 'Take weekly photos'],
    donts: ['Fix what is not broken', 'Change products every few days', 'Skip moisturizer', 'Touch your face all day'],
    products: ['Mild cleanser', 'Hydrating serum', 'Moisturizer', 'SPF'],
    tips: ['Prevention beats repair.', 'Sleep and water show on your face.', 'Rotate actives slowly.'],
  },
}
export const SKIN_ARTICLE = {
  title: 'Glass skin, explained without the hype',
  mins: 3,
  sections: [
    { h: 'What "glass skin" actually means', p: 'It is a look: smooth, even, well hydrated skin that reflects light. It is not poreless, and nobody has skin like a window. Think comfortable and healthy.' },
    { h: 'The three habits that do most of the work', p: 'Cleanse gently, hydrate and moisturize, and wear SPF every morning. Everything else is a bonus.' },
    { h: 'Why less is more', p: 'Every new product is another chance to irritate your barrier. One change at a time, two weeks per change, is how you learn what works.' },
    { h: 'When to see a professional', p: 'Painful, cystic or persistent problems, or sudden rashes, deserve a dermatologist. This course is general information.' },
  ],
}
