/** My Needs shop: data model, seed catalog, helpers and the small in-memory context that survives navigation. */
export type ProductVariant = { name: string; planId: string }
export type ProductIcon = 'tub' | 'dumbbell' | 'kettlebell' | 'bands' | 'rope' | 'mat' | 'bar' | 'wheel' | 'roller' | 'bottle' | 'gloves' | 'straps' | 'book' | 'tube' | 'pills' | 'drop' | 'sun'
export type ProductRec = {
  id: string; name: string; description: string; images: string[]; productId: string; planId: string
  variants: ProductVariant[]; specs: { k: string; v: string }[]; shipping?: string; status: 'draft' | 'published' | 'archived'
  featured?: boolean; createdAt: number; updatedAt: number
  /** Seed price in USD, shown until the live Whop price is available. */
  price?: number; kind?: 'physical' | 'digital'; icon?: ProductIcon; tone?: [string, string]; stock?: number; best?: boolean; seed?: boolean
}

type Seed = { id: string; name: string; description: string; price: number; kind: 'physical' | 'digital'; icon: ProductIcon; tone: [string, string]; stock: number; best?: boolean }
const T = {
  v: ['#8f86ff', '#5b4de0'], p: ['#c9b6ff', '#8a63e8'], a: ['#ffd089', '#f08a3c'], g: ['#9be3c2', '#3aa98a'], b: ['#9cc8ff', '#4a7fe0'], r: ['#ffb3c4', '#e0577a'], s: ['#cfd5ee', '#7d86b8'],
} as Record<string, [string, string]>
const S = (id: string, name: string, price: number, kind: Seed['kind'], icon: ProductIcon, tone: string, stock: number, description: string, best = false): Seed => ({ id: `seed-${id}`, name, price, kind, icon, tone: T[tone], stock, best, description })

export const SEED_PRODUCTS: Seed[] = [
  S('whey', 'Whey Protein, Vanilla (2 lb)', 34.99, 'physical', 'tub', 'v', 48, 'Twenty-four grams of protein per scoop. Tastes like a milkshake, behaves like a muscle builder.', true),
  S('creatine', 'Creatine Monohydrate (300 g)', 22.99, 'physical', 'tub', 'b', 60, 'The most studied supplement around. One scoop a day, no magic, just boring results.', true),
  S('gainer', 'Mass Gainer, Chocolate (5 lb)', 44.99, 'physical', 'tub', 'a', 25, 'For hard gainers who forget lunch. Calories in a cup, spoon not included.'),
  S('bcaa', 'BCAA Powder, Berry (30 servings)', 24.99, 'physical', 'tub', 'r', 40, 'Amino acids for long sessions. Fruity enough to make water feel like a treat.'),
  S('preworkout', 'Pre-Workout, Blue Raz (30 servings)', 29.99, 'physical', 'tub', 'p', 32, 'Caffeine plus focus. Do not take it at 10 pm unless you plan to clean the whole house.', true),
  S('electrolytes', 'Electrolyte Mix (30 sticks)', 19.99, 'physical', 'drop', 'g', 70, 'Sodium, potassium and magnesium. Sweat it out, put it back.'),
  S('omega3', 'Omega-3 Fish Oil (120 softgels)', 17.99, 'physical', 'pills', 'a', 80, 'Fish oil without the fish breath, according to the lemon note on the label.'),
  S('multi', 'Daily Multivitamin (90 tablets)', 15.99, 'physical', 'pills', 's', 90, 'A small insurance policy for days when dinner was crackers.'),
  S('dumbbells', 'Adjustable Dumbbells (5 to 52 lb)', 249.0, 'physical', 'dumbbell', 'v', 12, 'Fifteen weights in one pair. Saves space, saves money, annoys the neighbors a little less.', true),
  S('kettlebell', 'Cast Iron Kettlebell (35 lb)', 54.99, 'physical', 'kettlebell', 's', 20, 'Swings, goblet squats and a great excuse to say "just one more".'),
  S('bands', 'Resistance Bands Set (5 levels)', 19.99, 'physical', 'bands', 'g', 100, 'Five strengths, one small pouch. The gym that fits in your carry-on.', true),
  S('rope', 'Speed Jump Rope', 12.99, 'physical', 'rope', 'b', 120, 'Adjustable cable, smooth handles. Cardio that you can do in a hallway.'),
  S('yogamat', 'Non-Slip Yoga Mat (6 mm)', 29.99, 'physical', 'mat', 'p', 45, 'Grippy, cushy and roomy enough for your dog to join in uninvited.'),
  S('pullupbar', 'Doorway Pull-Up Bar', 32.99, 'physical', 'bar', 'r', 30, 'Installs in a minute. Your first pull-up takes a little longer, and that is normal.'),
  S('abwheel', 'Ab Wheel with Knee Pad', 16.99, 'physical', 'wheel', 'a', 55, 'Looks harmless. It is not. Start small and roll with respect.'),
  S('foamroller', 'High-Density Foam Roller', 23.99, 'physical', 'roller', 'g', 40, 'Hurts in a good way. Use it on sore legs and then complain about it fondly.'),
  S('shaker', 'Gym Shaker Bottle (700 ml)', 9.99, 'physical', 'bottle', 'v', 150, 'Leakproof lid and a mixing ball. Lumpy protein is now a choice.'),
  S('gloves', 'Padded Gym Gloves', 14.99, 'physical', 'gloves', 's', 65, 'Protect your palms and your reputation as someone who "does not get calluses".'),
  S('straps', 'Lifting Straps (pair)', 11.99, 'physical', 'straps', 'b', 85, 'Your grip gives up before your back does. Straps fix that.'),
  S('cookbook', '30-Day Fat Loss Cookbook', 12.99, 'digital', 'book', 'a', 0, 'Thirty days of simple meals with the numbers already done. Instant download, no dishes included.', true),
  S('strengthguide', 'Beginner Strength Guide', 14.99, 'digital', 'book', 'v', 0, 'Your first twelve weeks of lifting, explained like a friend who has actually read the research.'),
  S('mobility', 'Mobility Handbook', 9.99, 'digital', 'book', 'g', 0, 'Hips, shoulders and ankles, five minutes at a time. Touching your toes is optional but likely.'),
  S('mealprep', 'Meal Prep Playbook', 11.99, 'digital', 'book', 'r', 0, 'One Sunday, a week of lunches, fewer sad desk salads.'),
  S('spf', 'SPF 50 Mineral Sunscreen (50 ml)', 16.99, 'physical', 'sun', 'a', 75, 'Lightweight, no white cast and the one step in the Glass Skin routine you cannot skip.', true),
  S('cleanser', 'Gentle Foaming Cleanser (150 ml)', 13.99, 'physical', 'tube', 'b', 60, 'Cleans without squeaking. Your skin barrier says thank you.'),
  S('moisturizer', 'Barrier Moisturizer (50 ml)', 18.99, 'physical', 'tube', 'p', 55, 'Lightweight cream with ceramides. Glass skin, minus the actual glass.'),
]

export const seedRec = (s: Seed, i = 0): ProductRec => ({
  id: s.id, name: s.name, description: s.description, images: [], productId: '', planId: '', variants: [], specs: [], status: 'published',
  price: s.price, kind: s.kind, icon: s.icon, tone: s.tone, stock: s.stock, best: s.best, seed: true, createdAt: 1_700_000_000_000 - i, updatedAt: 1_700_000_000_000 - i,
  shipping: s.kind === 'digital' ? 'Digital download. No shipping.' : 'Ships in 2 to 4 business days.',
})

/** Seed catalog with admin overrides (plan links, images, text, status) merged on top, plus products created in the admin. */
export function mergeProducts(remote: Record<string, Partial<ProductRec> | null | undefined>): ProductRec[] {
  const out: ProductRec[] = SEED_PRODUCTS.map((s, i) => {
    const o = remote[s.id] ?? {}; const b = seedRec(s, i)
    return { ...b, ...stripEmpty(o), images: o.images?.length ? o.images : b.images, variants: o.variants ?? b.variants, specs: o.specs ?? b.specs, id: s.id, seed: true }
  })
  for (const [id, o] of Object.entries(remote)) {
    if (!o || SEED_PRODUCTS.some((s) => s.id === id)) continue
    out.push({ id, name: o.name ?? 'Product', description: o.description ?? '', images: o.images ?? [], productId: o.productId ?? '', planId: o.planId ?? '', variants: o.variants ?? [], specs: o.specs ?? [], shipping: o.shipping, status: o.status ?? 'draft', featured: o.featured, createdAt: o.createdAt ?? 0, updatedAt: o.updatedAt ?? 0, price: o.price, kind: o.kind ?? 'physical', icon: o.icon, tone: o.tone, stock: o.stock, best: o.best })
  }
  return out
}
const stripEmpty = (o: Partial<ProductRec>): Partial<ProductRec> => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')) as Partial<ProductRec>
export const publishedProducts = (remote: Record<string, Partial<ProductRec> | null | undefined>) => mergeProducts(remote).filter((p) => p.status === 'published')

export const when = (t?: number) => (t ? new Date(t).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' }) : '')
export const money = (amount: number, currency: string) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: currency.toUpperCase() }).format(amount) } catch { return `${amount.toFixed(2)} ${currency}` } }

export type Live = { ok: boolean; amount: number; currency: string; inStock: boolean }
export type OrderRow = { id: string; status: string; amount: number; currency: string; createdAt: string; productId: string; productTitle: string; tracking: string; user?: string }

/** Navigation context that must survive leaving a screen and coming back to it. */
export const needsCtx: { tab: string; step: number; total: number } = { tab: 'best', step: 0, total: 0 }
