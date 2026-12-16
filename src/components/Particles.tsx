import { useMemo } from 'react'

type Kind = 'ember' | 'frost' | 'dust' | 'spark' | 'gold' | 'flame' | 'white'
const SPEC: Record<Kind, { size: [number, number]; dur: [number, number]; glow: number }> = {
  white: { size: [2, 5], dur: [22, 41], glow: 7 },
  ember: { size: [3, 7], dur: [16, 31], glow: 9 },
  frost: { size: [2, 6], dur: [20, 37], glow: 8 },
  dust: { size: [2, 5], dur: [24, 43], glow: 6 },
  spark: { size: [2, 5], dur: [11, 23], glow: 10 },
  gold: { size: [2, 6], dur: [18, 33], glow: 9 },
  flame: { size: [6, 13], dur: [13, 27], glow: 16 },
}
/** Deterministic pseudo random so server and client render the same dots. */
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

/** A few small, soft, glowing circles drifting upward. Durations differ per dot so the loop is hard to notice. */
export function Particles({ color = '#ffffff', kind = 'white', count = 8, seed = 1 }: { color?: string; kind?: Kind; count?: number; seed?: number }) {
  const sp = SPEC[kind]
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const r = (k: number) => rnd(seed * 97 + i * 13 + k)
    const d = sp.dur[0] + r(1) * (sp.dur[1] - sp.dur[0])
    return { x: `${Math.round(4 + r(2) * 92)}%`, s: `${(sp.size[0] + r(3) * (sp.size[1] - sp.size[0])).toFixed(1)}px`, d: `${d.toFixed(1)}s`, dl: `-${(r(4) * d).toFixed(1)}s`, dx: `${Math.round((r(5) - 0.5) * 60)}px`, o: (0.35 + r(6) * 0.45).toFixed(2) }
  }), [count, seed, sp])
  return (
    <div className="ptcs" aria-hidden style={{ ['--pc' as string]: color, ['--pg' as string]: `${sp.glow}px` }}>
      {items.map((p, i) => <i key={i} className="ptc" style={{ ['--x' as string]: p.x, ['--s' as string]: p.s, ['--d' as string]: p.d, ['--dl' as string]: p.dl, ['--dx' as string]: p.dx, ['--o' as string]: p.o }} />)}
    </div>
  )
}
