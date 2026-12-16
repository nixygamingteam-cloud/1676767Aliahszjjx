/** Conservative, educational skincare routines. Draft content: not reviewed by a dermatologist. */
export type SkinType = 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive' | 'unsure'
export type SkinStep = { id: string; title: string; note: string; emoji: string }
export type SkinRoutine = { id: string; type: SkinType; version: string; review: 'draft'; morning: SkinStep[]; evening: SkinStep[]; safety: string }

export const SKIN_TYPES: { k: SkinType; label: string; hint: string }[] = [
  { k: 'oily', label: 'Oily', hint: 'Your skin often feels shiny or produces excess oil.' },
  { k: 'dry', label: 'Dry', hint: 'Your skin may feel tight, rough, or flaky.' },
  { k: 'combination', label: 'Combination', hint: 'Some areas feel oily while others feel normal or dry.' },
  { k: 'normal', label: 'Normal', hint: 'Your skin generally feels balanced and comfortable.' },
  { k: 'sensitive', label: 'Sensitive', hint: 'Your skin often reacts easily to products or environmental changes.' },
  { k: 'unsure', label: 'Not Sure', hint: "That's okay. We'll start with a simple, gentle routine." },
]
const step = (id: string, title: string, note: string, emoji: string): SkinStep => ({ id, title, note, emoji })
const SPF = step('spf', 'Sunscreen', 'Broad-spectrum SPF 30 or higher, every morning.', '☀️')
const mk = (type: SkinType, clean: string, moist: string, safety: string): SkinRoutine => ({
  id: `GLASS_SKIN_${type === 'unsure' ? 'GENERAL' : type.toUpperCase()}_V1`, type, version: '1', review: 'draft', safety,
  morning: [step('m-clean', 'Gentle cleanser', clean, '🫧'), step('m-moist', 'Moisturizer', moist, '💧'), SPF],
  evening: [step('e-clean', 'Gentle cleanser', clean, '🫧'), step('e-moist', 'Moisturizer', moist, '💧')],
})
const COMMON = 'Introduce one new product at a time and stop using it if it stings, burns, or causes irritation. This is educational guidance, not medical advice. For acne, eczema, rosacea or other concerns, ask a qualified professional.'
export const SKIN_ROUTINES: SkinRoutine[] = [
  mk('oily', 'A light, gel-style cleanser. Do not scrub.', 'A lightweight, oil-free moisturizer. Oily skin still needs moisture.', COMMON),
  mk('dry', 'A creamy, fragrance-free cleanser with lukewarm water.', 'A richer moisturizer. Apply it while skin is still slightly damp.', COMMON),
  mk('combination', 'A gentle, balanced cleanser.', 'A light moisturizer. Use a little more on drier areas.', COMMON),
  mk('normal', 'A gentle cleanser.', 'A light to medium moisturizer.', COMMON),
  mk('sensitive', 'A fragrance-free, gentle cleanser. Keep it short and lukewarm.', 'A simple, fragrance-free moisturizer.', `${COMMON} Keep it simple: fewer products are easier to tolerate.`),
  mk('unsure', 'A gentle cleanser.', 'A simple moisturizer.', COMMON),
]
export const routineFor = (t: string) => SKIN_ROUTINES.find((r) => r.type === t) ?? SKIN_ROUTINES[5]

export type Article = { id: string; title: string; mins: number; intro: string; body: string[]; note?: string }
export const ARTICLES: Article[] = [
  { id: 'type', title: 'Understanding Your Skin Type', mins: 2, intro: 'Skin type is a rough guide, not a diagnosis.', body: ['Skin is often described as oily, dry, combination, normal or sensitive. It can change with the seasons, stress and the products you use.', 'A simple way to notice: after gently cleansing and waiting an hour, does your face feel tight, shiny, or comfortable? That is a useful clue.', 'If you are unsure, start with a gentle routine and adjust slowly.'] },
  { id: 'morning', title: 'How to Build a Simple Morning Routine', mins: 2, intro: 'Three steps are enough for most people.', body: ['Cleanse gently if you need to, moisturize, then finish with sunscreen.', 'Consistency matters more than the number of products. A routine you actually do beats a long one you skip.'] },
  { id: 'spf', title: 'Why Sunscreen Matters', mins: 2, intro: 'Daily sun protection is one of the most widely recommended skin habits.', body: ['Sunscreen helps protect skin from UV exposure. Choose a broad-spectrum product with SPF 30 or higher.', 'Apply enough, and reapply if you are outdoors for long periods or sweating.'], note: 'Follow the directions on your product label.' },
  { id: 'moist', title: 'Moisturizer: What Does It Actually Do?', mins: 2, intro: 'It helps skin hold on to water and feel comfortable.', body: ['Moisturizers help reduce water loss from the skin surface and soften rough texture.', 'Oily skin can still use a light, oil-free moisturizer. Dry skin usually likes a richer one.'] },
  { id: 'new', title: 'How to Introduce a New Skincare Product', mins: 2, intro: 'Slow is safer.', body: ['Add one product at a time and give it a couple of weeks before judging it.', 'If your skin stings, burns, or turns red, stop using it. Do not layer many new products at once.'] },
  { id: 'mistakes', title: 'Common Skincare Mistakes', mins: 2, intro: 'More is not always better.', body: ['Over-scrubbing, using hot water, skipping sunscreen, and changing products every few days are common mistakes.', 'Skincare is a habit, not a race.'] },
  { id: 'cleanse', title: 'Why Gentle Cleansing Matters', mins: 2, intro: 'Clean does not have to mean squeaky.', body: ['A gentle cleanser removes sweat, oil and sunscreen without stripping the skin.', 'Use lukewarm water and pat dry instead of rubbing.'] },
  { id: 'evening', title: 'How to Build a Consistent Evening Routine', mins: 2, intro: 'Evening is for cleansing and comfort.', body: ['Cleanse to remove the day, then moisturize.', 'Attach it to something you already do, like brushing your teeth, so it becomes automatic.'] },
]
