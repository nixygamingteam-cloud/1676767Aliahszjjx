import { LEVELS } from './engine'
import type { SiteSettings } from './remote'

export type RankInfo = { i: number; name: string; emoji: string; color: string; desc: string; perks: string[]; particle: 'ember' | 'frost' | 'dust' | 'spark' | 'gold' | 'flame'; bg: [string, string] }

/** Defaults. Names, colors, descriptions and perks can all be overridden from the admin panel. */
const BASE: Omit<RankInfo, 'i' | 'name'>[] = [
  { emoji: '🦊', color: '#ff9a4d', desc: 'Where everyone starts. Show up and the road opens.', perks: ['Orange profile frame'], particle: 'ember', bg: ['#1b0f08', '#050302'] },
  { emoji: '🐺', color: '#7fb0ff', desc: 'Reach 600 XP by training regularly.', perks: ['Silver-blue profile frame', 'Weekly streak freeze'], particle: 'frost', bg: ['#0a1424', '#03060b'] },
  { emoji: '🦅', color: '#d8b45a', desc: 'Reach 1800 XP and keep your streak alive.', perks: ['Bronze profile frame', 'Eagle badge on your profile'], particle: 'dust', bg: ['#1a1507', '#050402'] },
  { emoji: '🐯', color: '#ff6a2b', desc: 'Reach 4000 XP. Consistency is your edge.', perks: ['Flame profile frame', 'Animated frame glow'], particle: 'spark', bg: ['#220d05', '#060201'] },
  { emoji: '🦁', color: '#ffd45a', desc: 'Reach 8000 XP. You lead by example.', perks: ['Golden profile frame', 'Gold dust on your profile'], particle: 'gold', bg: ['#211a05', '#060501'] },
  { emoji: '🐉', color: '#ff4d6a', desc: 'Reach 15000 XP. The top of the mountain.', perks: ['Dragon fire frame', 'Exclusive profile background', 'Top rank badge'], particle: 'flame', bg: ['#240710', '#070105'] },
]

export function ranks(st?: SiteSettings, thresholds?: number[]): RankInfo[] {
  const cfg = st?.rankCfg ?? {}
  return LEVELS.map((n, i) => {
    const b = BASE[i]; const o = cfg[String(i)] ?? {}
    const th = thresholds?.[i]
    const desc = o.desc || (i === 0 ? b.desc : th !== undefined ? `Reach ${th} XP by training regularly.` : b.desc)
    return { i, name: o.name || n, emoji: b.emoji, color: o.color || b.color, desc, perks: o.perks ? o.perks.split('\n').map((x) => x.trim()).filter(Boolean) : b.perks, particle: b.particle, bg: b.bg }
  })
}
export const DEFAULT_OWNED = [100, 64, 38, 19, 8, 2]
