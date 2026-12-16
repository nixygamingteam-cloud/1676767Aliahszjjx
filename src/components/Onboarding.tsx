import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import '../styles/onboarding.css'
import { PROGRAMS } from '../lib/content'
import { LEVELS, placement, phaseFor } from '../lib/engine'
import { setState, useStore } from '../lib/store'
import { Login } from './Login'

type Reaction = { big?: string; sub?: string; text: string }
type Opt = { k: string; label: string; icon?: string }

const GOAL_OPTS: Opt[] = [
  { k: 'muscle', label: 'Build Muscle', icon: '💪' },
  { k: 'fitness', label: 'Improve Fitness', icon: '⚡' },
  { k: 'strength', label: 'Increase Strength', icon: '🏋️' },
  { k: 'endurance', label: 'Improve Endurance', icon: '🏃' },
  { k: 'mobility', label: 'Improve Mobility', icon: '🧘' },
  { k: 'maintain', label: 'Maintain Fitness', icon: '🌿' },
]
const GOAL_REACT: Record<string, Reaction> = {
  muscle: { text: 'Muscle grows when you ask a little more, consistently.' },
  fitness: { text: 'A balanced mix of strength and conditioning. Great foundation.' },
  strength: { text: 'Strength comes from good form and steady progress.' },
  endurance: { text: 'Longer rounds, steady breathing. Your engine will thank you.' },
  mobility: { text: 'Moving freely makes everything else easier.' },
  maintain: { text: 'Keeping what you built is a real goal. We will keep it simple.' },
}
const GENDER_OPTS: Opt[] = [{ k: 'Male', label: 'Male' }, { k: 'Female', label: 'Female' }, { k: 'Prefer not to say', label: 'Rather not say' }]
const PLACE_OPTS: Opt[] = [
  { k: 'home', label: 'Home', icon: '🏠' },
  { k: 'gym', label: 'Gym', icon: '🏟️' },
  { k: 'both', label: 'Both', icon: '🔁' },
  { k: 'unsure', label: 'Not Sure Yet', icon: '🤔' },
]
const PLACE_REACT: Record<string, Reaction> = {
  home: { text: 'Bodyweight training builds real strength. No gear needed.' },
  gym: { text: 'Gym it is. Heavier loads, steady progress.' },
  both: { text: 'The best of both. We will keep your plans separate and simple.' },
  unsure: { text: 'No problem. You can try both and decide later.' },
}
const Q = [
  { k: 'pushups', t: 'Real talk, how many push-ups can you do in a row?', o: ['Maybe 0 to 3', 'About 4 to 10', '11 to 20', '21 or more'],
    r: ["Everyone starts somewhere. We'll begin easy.", 'Solid base. We will build from here.', "That's already strong.", 'Beast. We will go advanced.'] },
  { k: 'activity', t: 'How often do you move your body right now?', o: ['Almost never', '1 to 2 days a week', '3 to 4 days a week', '5 days or more'],
    r: ["Fresh start. We'll go gentle at first.", 'A good base to build on.', "You're already active. Steady pace it is.", "You're in the habit. We'll train smarter."] },
] as const
const QLEVEL = ['Beginner', 'Building', 'Strong', 'Advanced']
const DAY_REACT: Record<number, string> = {
  2: 'A fine start. Regular beats perfect.',
  3: 'The sweet spot: enough work, enough rest.',
  4: 'Great. Every muscle gets proper rest.',
  5: "Serious. We'll watch your recovery.",
  6: "That's a lot. We'll mix in easy days.",
}
const TIME_LABEL: Record<string, string> = { morning: 'morning', afternoon: 'afternoon', evening: 'evening' }
const TIME_OPTS: Opt[] = [{ k: 'morning', label: 'Morning', icon: '🌅' }, { k: 'afternoon', label: 'Afternoon', icon: '☀️' }, { k: 'evening', label: 'Evening', icon: '🌙' }]

const cdf = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp((-z * z) / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p }
function heightReaction(cm: number, gender: string): Reaction {
  const [mean, sd, who] = gender === 'Male' ? [171, 7.5, 'men'] : gender === 'Female' ? [159, 7, 'women'] : [165, 9, 'people']
  const p = Math.min(99, Math.max(1, Math.round(cdf((cm - mean) / sd) * 100)))
  if (p < 25) return { big: `${100 - p}%`, sub: `of ${who} are taller`, text: 'Compact frames look muscular fast. Great base.' }
  if (p <= 75) return { big: `${p}%`, sub: `of ${who} are shorter`, text: 'Right in the middle. An ideal frame to shape.' }
  return { big: `${p}%`, sub: `of ${who} are shorter`, text: 'Tall frames look huge with muscle on them.' }
}
function weightReaction(kg: number, cm: number): Reaction {
  const bmi = kg / Math.pow(cm / 100, 2)
  const b = bmi.toFixed(1)
  if (bmi < 18.5) return { big: b, sub: 'BMI, a bit low', text: "We'll focus on strength and fuel. BMI is just a rough guide." }
  if (bmi < 25) return { big: b, sub: 'BMI, healthy range', text: 'Healthy range is 18.5 to 24.9. Nice start.' }
  if (bmi < 30) return { big: b, sub: 'BMI, a little above', text: 'Small regular workouts change a lot here.' }
  return { big: b, sub: 'BMI, above range', text: "Thanks for being honest. We'll start gentle." }
}
function ageReaction(age: number): Reaction {
  if (age < 18) return { big: String(age), sub: 'a great age to start', text: 'Build habits now. We keep loads sensible.' }
  if (age < 30) return { big: String(age), sub: 'peak recovery years', text: 'Your recovery is at its best. Push hard.' }
  if (age < 45) return { big: String(age), sub: 'muscle needs a push', text: 'After 30 muscle fades unless you train it.' }
  return { big: String(age), sub: 'the best time is now', text: 'Great for bones and joints. We go smart.' }
}


const BUILD_LINES = ['Reading your answers…', 'Picking moves that fit you…', 'Balancing effort and rest…', 'Almost there. Stretching first.']
type Draft = { name: string; gender: string; age: number; h: number; w: number; goal: string; place: string; ans: Record<string, number>; days: number | null; time: string; units: 'metric' | 'imperial' }
const GOAL_LABEL: Record<string, string> = { lose: 'Lose fat', muscle: 'Get stronger', abs: 'Build abs', athletic: 'Get stronger', better: 'Move better' }
/** Question steps in order. The counter shows position in this list. */
const QK = ['name', 'goal', 'gender', 'age', 'height', 'weight', 'place', 'pushups', 'activity', 'days', 'time'] as const
type Stage = 'welcome' | (typeof QK)[number] | 'build' | 'summary' | 'login'
const EXIT_MS = 430
const CHOICE_MS = 420
const PICK_MS = 1200
const NAME_MS = 2600
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

const PARTS = Array.from({ length: 16 }, (_, k) => ({ y: 8 + ((k * 37) % 80), d: (k * 23) % 160, w: 36 + ((k * 29) % 70), t: k % 4 === 0 }))
function Wind({ dir }: { dir: number }) {
  return <div className="ob2-wind" data-dir={dir} aria-hidden>{PARTS.map((p, k) => <i key={k} className={p.t ? 'dot' : undefined} style={{ top: `${p.y}%`, animationDelay: `${p.d}ms`, '--w': `${p.w}px` } as React.CSSProperties} />)}</div>
}
const Ring = () => <svg className="ob2-ring" width="26" height="26" viewBox="0 0 26 26" aria-hidden><circle className="t" cx="13" cy="13" r="10" /><circle className="v" cx="13" cy="13" r="10" /></svg>

function Reaction({ r }: { r: Reaction | null }) {
  return (
    <div className="ob2-react" aria-live="polite">
      {r && <div className="ob2-react-in" key={`${r.big ?? ''}${r.text}`}>
        {r.big && <div className="ob2-big num">{r.big}{r.sub && <small>{r.sub}</small>}</div>}
        <p>{r.text}</p>
      </div>}
    </div>
  )
}

type ShellProps = { title: string; n: number; leaving: boolean; dir: number; onBack: () => void; children: React.ReactNode; react?: Reaction | null; sub?: string }
function Shell({ title, n, leaving, dir, onBack, children, react, sub }: ShellProps) {
  return (
    <div className="ob2 ob2-night">
      <Stars />
      <button className="ob2-back" onClick={onBack} aria-label="Back"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button>
      <div className="ob2-count num" aria-label={`Question ${n} of ${QK.length}`}>{n}/{QK.length}</div>
      <div className={`ob2-card ${leaving ? 'out' : 'in'}`} data-dir={dir}>
        <h1 className="ob2-q">{title}</h1>
        {sub && <p className="ob2-qsub">{sub}</p>}
        <div className="ob2-body">{children}</div>
        {react !== undefined && <Reaction r={react} />}
      </div>
      {leaving && <Wind dir={dir} />}
    </div>
  )
}
function Stars() {
  return <div className="ob2-stars" aria-hidden><i /><i /><i /></div>
}

/** Scroll-snap wheel: neighbours above and below fade out, the centre row sits in a pill. Tap the centre row to confirm. */
function Wheel({ min, max, value, onChange, onConfirm, fmt, label }: { min: number; max: number; value: number; onChange: (v: number) => void; onConfirm: () => void; fmt: (v: number) => string; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const armed = useRef(false)
  const n = max - min + 1
  const rh = () => (ref.current?.clientHeight || 200) / 5
  const v0 = clamp(value, min, max)
  useLayoutEffect(() => { if (ref.current) ref.current.scrollTop = (v0 - min) * rh() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => {
    if (!armed.current || !ref.current) return
    const v = min + clamp(Math.round(ref.current.scrollTop / rh()), 0, n - 1)
    if (v !== value) { onChange(v); try { navigator.vibrate?.(4) } catch { /* no haptics */ } }
  }
  const arm = () => { armed.current = true }
  return (
    <div className="ob2-wheelwrap">
      <i className="ob2-pill" aria-hidden />
      <div className="ob2-wheel" ref={ref} role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v0}
        onScroll={onScroll} onWheel={arm} onTouchStart={arm} onPointerDown={arm}
        onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); arm(); ref.current?.scrollBy({ top: (e.key === 'ArrowUp' ? -1 : 1) * rh(), behavior: 'smooth' }) } else if (e.key === 'Enter') onConfirm() }}>
        <div className="ob2-wlist">
          {Array.from({ length: n }, (_, i) => {
            const v = min + i
            return <div key={v} className="ob2-row" data-d={Math.min(Math.abs(v - v0), 3)} onClick={() => { if (v === v0) onConfirm(); else { arm(); ref.current?.scrollTo({ top: i * rh(), behavior: 'smooth' }) } }}>{fmt(v)}</div>
          })}
        </div>
      </div>
    </div>
  )
}

type PickProps = Omit<ShellProps, 'children' | 'react'> & { label: string; min: number; max: number; value: number; onValue: (v: number) => void; fmt?: (v: number) => string; unit: string; resetKey?: string; top?: React.ReactNode; onDone: () => void; getReaction: () => Reaction }
/** Picker step: advances ~1.2s after the value stops changing (a ring counts it down) or at once when the highlighted value is tapped. */
function PickStep({ label, min, max, value, onValue, fmt = String, unit, resetKey, top, onDone, getReaction, ...shell }: PickProps) {
  const [tick, setTick] = useState(0)
  const done = useRef(onDone); done.current = onDone
  useEffect(() => { setTick(0) }, [resetKey])
  useEffect(() => {
    if (!tick) return
    const t = window.setTimeout(() => done.current(), PICK_MS)
    return () => window.clearTimeout(t)
  }, [tick])
  return (
    <Shell {...shell} react={getReaction()}>
      {top}
      <div className="ob2-box">
        <div className="ob2-boxhd"><span className="ob2-lab">{label}</span><span className="ob2-val num">{fmt(clamp(value, min, max))}<small>{unit}</small></span><span className="ob2-ringslot">{tick > 0 && <Ring key={tick} />}</span></div>
        <Wheel key={resetKey} min={min} max={max} value={value} fmt={fmt} label={label} onChange={(v) => { onValue(v); setTick((t) => t + 1) }} onConfirm={() => done.current()} />
      </div>
      <p className="ob2-hint">Scroll to set it. Tap the highlighted value to confirm.</p>
    </Shell>
  )
}

function Seg({ opts, cur, onPick }: { opts: Opt[]; cur: string; onPick: (k: string) => void }) {
  const idx = opts.findIndex((o) => o.k === cur)
  return (
    <div className="ob2-seg" style={{ '--n': opts.length, '--i': Math.max(0, idx) } as React.CSSProperties}>
      <i className="ob2-thumb" style={{ opacity: idx < 0 ? 0 : 1 }} />
      {opts.map((o) => <button key={o.k} aria-pressed={cur === o.k} onClick={() => onPick(o.k)}>{o.label}</button>)}
    </div>
  )
}

function Scene() {
  return (
    <svg className="ob2-scene" viewBox="0 0 320 300" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs>
        <radialGradient id="obg1" cx="50%" cy="62%" r="55%"><stop offset="0" stopColor="#ffd9a0" stopOpacity=".95" /><stop offset=".35" stopColor="#ff9a6b" stopOpacity=".55" /><stop offset="1" stopColor="#7b6cff" stopOpacity="0" /></radialGradient>
        <radialGradient id="obmoon" cx="38%" cy="35%" r="70%"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#d8d2ff" /></radialGradient>
        <linearGradient id="obhill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b2560" /><stop offset="1" stopColor="#14122b" /></linearGradient>
        <linearGradient id="obhill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d1946" /><stop offset="1" stopColor="#0d0b20" /></linearGradient>
      </defs>
      <g className="ob2-rays">{Array.from({ length: 14 }, (_, k) => <path key={k} d="M160 215 L150 -40 L170 -40 Z" fill="#ffd9a0" opacity=".1" transform={`rotate(${-78 + k * 12} 160 215)`} />)}</g>
      <circle cx="160" cy="205" r="120" fill="url(#obg1)" className="ob2-halo" />
      <circle cx="248" cy="52" r="22" fill="url(#obmoon)" /><circle cx="256" cy="46" r="22" fill="#1a1740" opacity=".16" />
      {[[40, 40], [88, 78], [130, 26], [205, 90], [286, 120], [30, 130], [64, 190], [300, 40], [180, 48]].map(([x, y], k) => <circle key={k} className="ob2-tw" style={{ animationDelay: `${k * 0.45}s` }} cx={x} cy={y} r={k % 3 === 0 ? 1.8 : 1.2} fill="#fff" />)}
      <path d="M-10 250 Q60 198 130 236 T330 214 L330 310 L-10 310Z" fill="url(#obhill)" />
      <path d="M-10 276 Q90 240 180 268 T330 252 L330 310 L-10 310Z" fill="url(#obhill2)" />
      <g className="ob2-ath" stroke="#0d0b20" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <g strokeWidth="7">
          <path d="M160 168 L160 190" /><path d="M160 190 L140 226 L132 240" /><path d="M160 190 L182 222 L196 234" />
          <path d="M160 170 L138 150 L124 118" /><path d="M160 170 L182 150 L196 118" />
        </g>
        <path d="M118 116 L202 116" strokeWidth="5" /><rect x="108" y="102" width="8" height="28" rx="3" fill="#0d0b20" /><rect x="204" y="102" width="8" height="28" rx="3" fill="#0d0b20" />
        <circle cx="160" cy="146" r="9" fill="#0d0b20" strokeWidth="2" />
        <path d="M150 160 L170 160 L166 188 L154 188 Z" fill="#0d0b20" strokeWidth="4" />
      </g>
    </svg>
  )
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [st, setSt] = useState<Stage>('welcome')
  const [d, setD] = useState<Draft>({ name: '', gender: '', age: 28, h: 170, w: 70, goal: '', place: '', ans: {}, days: null, time: '', units: typeof navigator !== 'undefined' && /US|LR|MM/.test(navigator.language) ? 'imperial' : 'metric' })
  const [react, setReact] = useState<Reaction | null>(null)
  const [lineIdx, setLineIdx] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [dir, setDir] = useState(1)
  const site = useStore().remote.settings
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current = timers.current.filter((x) => x !== t); fn() }, ms); timers.current.push(t); return t }
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = [] }
  useEffect(() => {
    document.documentElement.classList.add('ob-lock'); document.body.classList.add('ob-lock')
    return () => { document.documentElement.classList.remove('ob-lock'); document.body.classList.remove('ob-lock'); clearTimers() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const p0 = d.ans.pushups ?? 0
  const pl = placement({ pushups: p0, squats: p0, plank: p0, activity: d.ans.activity ?? 0 })
  const goalLabel = GOAL_LABEL[d.goal] ?? 'Move better'
  const rec = pl.level === 0 ? PROGRAMS[0] : goalLabel === 'Lose fat' ? PROGRAMS[2] : goalLabel === 'Build abs' ? PROGRAMS[1] : goalLabel === 'Move better' ? PROGRAMS[6] : PROGRAMS[1]
  const mins = phaseFor(rec, 1).minutes
  const days = Math.min(d.days ?? 4, 6)

  /** Animated step change. Ignored while another change is running, so double taps cannot skip a step. */
  const go = (to: Stage, direction = 1) => {
    if (busy.current) return
    busy.current = true; clearTimers(); setDir(direction); setLeaving(true)
    later(() => { setReact(null); setSt(to); setLeaving(false); busy.current = false }, EXIT_MS)
  }
  const idx = QK.indexOf(st as (typeof QK)[number])
  const commit = (signed: boolean, guest: boolean, done = false) => {
    setState({ name: d.name.trim(), gender: d.gender, age: d.age, heightCm: d.h, weightKg: d.w, units: d.units, goals: [GOAL_OPTS.find((o) => o.k === d.goal)?.label ?? goalLabel], focus: [], placementScore: pl.score, level: pl.level, fitGoal: d.goal, place: d.place,
      pushupsLevel: d.ans.pushups ?? -1, activityLevel: d.ans.activity ?? -1, profileUpdatedAt: Date.now(),
      xp: [0, 600, 1800][pl.level], daysPerWeek: days, prefTime: d.time || 'morning', activeProgram: rec.id, programDay: 1, signedIn: signed, guest, onboarded: done })
  }
  const startBuild = () => {
    commit(false, false, false)
    go('build')
    for (let n = 1; n <= 4; n++) later(() => { setLineIdx(n % BUILD_LINES.length); if (n === 4) setSt('summary') }, EXIT_MS + 900 * n)
  }
  const next = () => { const nx = QK[idx + 1]; if (nx) go(nx); else startBuild() }
  const back = () => {
    if (st === 'name') go('welcome', -1)
    else if (idx > 0) go(QK[idx - 1], -1)
    else if (st === 'summary') go('time', -1)
  }
  /** Choice step: apply, flash the reaction, move on after ~420ms. */
  const choose = (apply: () => void, r: Reaction | null) => {
    if (busy.current) return
    apply(); setReact(r); clearTimers(); later(next, CHOICE_MS)
  }
  const shell = { n: idx + 1, leaving, dir, onBack: back }

  const choices = (title: string, list: Opt[], cur: string, onPick: (k: string) => Reaction | null, sub?: string) => (
    <Shell {...shell} title={title} sub={sub} react={react}>
      <div className="ob2-list">{list.map((o) => <button key={o.k} className="ob2-opt" aria-pressed={cur === o.k} onClick={() => choose(() => undefined, onPick(o.k))}>{o.icon && <span className="ob2-ico" aria-hidden>{o.icon}</span>}<span>{o.label}</span></button>)}</div>
    </Shell>
  )

  const metric = d.units === 'metric'
  const unitSeg = <Seg opts={[{ k: 'metric', label: 'kg · cm' }, { k: 'imperial', label: 'lb · ft' }]} cur={d.units} onPick={(k) => set({ units: k as Draft['units'] })} />
  const ftIn = (inch: number) => `${Math.floor(inch / 12)}′ ${inch % 12}″`

  if (st === 'welcome') return (
    <div className={`ob2 ob2-wel ${leaving ? 'out' : ''}`} data-dir={dir}>
      <Stars />
      <p className="ob2-brand">PULAD BODY</p>
      <h1 className="ob2-welt">Look Who's Getting Fit! 😏</h1>
      <p className="ob2-wels">Build strength. Feel better. Make progress that lasts.</p>
      <Scene />
      <button className="ob2-me" onClick={() => go('name')}>That's Me 😏</button>
      {leaving && <Wind dir={dir} />}
    </div>
  )
  if (st === 'name') return <NameStep {...shell} value={d.name} onChange={(v) => set({ name: v })} onDone={next} />
  if (st === 'goal') return choices("What's your main fitness goal?", GOAL_OPTS, d.goal, (k) => { set({ goal: k }); return GOAL_REACT[k] })
  if (st === 'gender') return (
    <Shell {...shell} title="How do you identify?" react={react}>
      <div className="ob2-box ob2-boxpad"><span className="ob2-lab">Gender</span>
        <Seg opts={GENDER_OPTS.slice(0, 2)} cur={d.gender} onPick={(k) => choose(() => set({ gender: k }), { text: 'Only used to tune the numbers.' })} />
        <button className="ob2-opt ob2-small" aria-pressed={d.gender === 'Prefer not to say'} onClick={() => choose(() => set({ gender: 'Prefer not to say' }), { text: 'Only used to tune the numbers.' })}>Rather not say</button>
      </div>
    </Shell>
  )
  if (st === 'age') return <PickStep {...shell} title="How old are you?" label="Your Age" min={14} max={90} value={d.age} onValue={(v) => set({ age: v })} unit="years" onDone={next} getReaction={() => ageReaction(d.age)} />
  if (st === 'height') return metric
    ? <PickStep {...shell} title="What's your height?" label="Your Height" min={120} max={220} value={Math.round(d.h)} onValue={(v) => set({ h: v })} unit="cm" resetKey="cm" top={unitSeg} onDone={next} getReaction={() => heightReaction(d.h, d.gender)} />
    : <PickStep {...shell} title="What's your height?" label="Your Height" min={48} max={86} value={Math.round(d.h / 2.54)} onValue={(v) => set({ h: v * 2.54 })} fmt={ftIn} unit="ft · in" resetKey="in" top={unitSeg} onDone={next} getReaction={() => heightReaction(d.h, d.gender)} />
  if (st === 'weight') return metric
    ? <PickStep {...shell} title="What's your weight?" label="Your Weight" min={30} max={200} value={Math.round(d.w)} onValue={(v) => set({ w: v })} unit="kg" resetKey="kg" top={unitSeg} onDone={next} getReaction={() => weightReaction(d.w, d.h)} />
    : <PickStep {...shell} title="What's your weight?" label="Your Weight" min={66} max={440} value={Math.round(d.w * 2.2046)} onValue={(v) => set({ w: v / 2.2046 })} unit="lb" resetKey="lb" top={unitSeg} onDone={next} getReaction={() => weightReaction(d.w, d.h)} />
  if (st === 'place') return choices('Where do you prefer to train?', PLACE_OPTS, d.place, (k) => { set({ place: k }); return PLACE_REACT[k] })
  if (st === 'pushups' || st === 'activity') {
    const q = Q[st === 'pushups' ? 0 : 1]
    return (
      <Shell {...shell} title={q.t} react={react}>
        <div className="ob2-list">{q.o.map((o, i) => <button key={o} className="ob2-opt" aria-pressed={d.ans[q.k] === i} onClick={() => choose(() => set({ ans: { ...d.ans, [q.k]: i } }), { big: QLEVEL[i], text: q.r[i] })}><span>{o}</span></button>)}</div>
      </Shell>
    )
  }
  if (st === 'days') return (
    <Shell {...shell} title="How many days a week can you show up?" react={react}>
      <div className="ob2-days">{[2, 3, 4, 5, 6].map((n) => <button key={n} className="ob2-opt num" aria-pressed={d.days === n} onClick={() => choose(() => set({ days: n }), { big: `${n}×`, sub: 'a week', text: DAY_REACT[n] })}>{n}×</button>)}</div>
    </Shell>
  )
  if (st === 'time') return choices("When's your best time?", TIME_OPTS, d.time, (k) => { set({ time: k }); return { text: `Nice, ${TIME_LABEL[k]} sessions it is.` } })
  if (st === 'build') return (
    <div className="ob2 ob2-night ob2-center">
      <Stars />
      <div className="bp" role="status" aria-label="Building your plan">
        <i className="bp-pulse" /><i className="bp-pulse b" />
        <svg viewBox="0 0 200 200" aria-hidden><circle className="bp-track" cx="100" cy="100" r="88" /><circle className="bp-val" cx="100" cy="100" r="88" /></svg>
        <i className="bp-orbit"><b /></i><i className="bp-orbit r2"><b /></i>
        <img src={site.logoUrl || '/icon.png'} alt="" width={84} height={84} />
      </div>
      <h2 className="ob2-bt">Building your plan</h2>
      <p className="ob2-bl" key={lineIdx} aria-live="polite">{BUILD_LINES[lineIdx]}</p>
    </div>
  )
  if (st === 'summary') return (
    <div className="ob2 ob2-night">
      <Stars />
      <button className="ob2-back" onClick={back} aria-label="Back"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button>
      <div className="ob2-card in" data-dir={1} style={{ paddingTop: 'clamp(60px, 11dvh, 90px)' }}>
        <h1 className="ob2-q">Here's your start, {d.name.trim() || 'friend'}.</h1>
        <div className="ob2-box ob2-boxpad" style={{ gap: 6 }}>
          <span className="ob2-lab">Starting level</span><b className="ob2-sumlvl">{LEVELS[pl.level]}</b>
          <span className="ob2-lab" style={{ marginTop: 6 }}>Recommended</span><b>{rec.title.en}</b>
          <span className="ob2-qsub" style={{ margin: 0 }}>{days} sessions a week · about {mins} min each</span>
        </div>
        <p className="ob2-qsub">No promises on timelines, only a plan that fits you.</p>
        <button className="ob2-me ob2-still" onClick={() => setSt('login')}>Looks good</button>
      </div>
    </div>
  )
  return <Login onBack={() => setSt('summary')} onGuest={() => { commit(false, true, true); onDone() }} before={() => commit(false, false, true)} />
}

/** Name step: commit with Enter or the keyboard's Done key. If the user stops typing for ~2.6s a ring counts down and it continues. */
function NameStep({ value, onChange, onDone, ...shell }: Omit<ShellProps, 'title' | 'children'> & { value: string; onChange: (v: string) => void; onDone: () => void }) {
  const typed = useRef(false)
  const [tick, setTick] = useState(0)
  const done = useRef(onDone); done.current = onDone
  const ok = value.trim().length > 0
  const submit = () => { if (!value.trim()) return; (document.activeElement as HTMLElement | null)?.blur?.(); done.current() }
  useEffect(() => {
    if (!tick || !typed.current || !value.trim()) return
    const t = window.setTimeout(() => done.current(), NAME_MS)
    return () => window.clearTimeout(t)
  }, [tick, value])
  return (
    <Shell {...shell} title="Hey! What should I call you?" react={ok ? { text: `Nice to meet you, ${value.trim()}.` } : null}>
      <form className="ob2-boxpad ob2-box" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <div className="ob2-boxhd"><span className="ob2-lab">Your name</span><span className="ob2-ringslot">{typed.current && ok && <Ring key={tick} />}</span></div>
        <input className="ob2-input" autoComplete="given-name" autoFocus enterKeyHint="done" maxLength={30} placeholder="Your first name" value={value}
          onChange={(e) => { typed.current = true; onChange(e.target.value); setTick((t) => t + 1) }} />
        <p className="ob2-hint" style={{ textAlign: 'left' }}>Press Enter or Done when you're set.</p>
      </form>
    </Shell>
  )
}
