import { useMemo, useState } from 'react'
import '../styles/vip.css'
import { skinDay, type Program } from '../lib/content'
import { generateSession, isProgramDayLocked, isRestDay, phaseFor } from '../lib/engine'
import { mergedPrograms, type ProgramX } from '../lib/remote'
import { getExercises, saveWorkout, setState, useStore } from '../lib/store'
import { MUSCLE_TILES, SKIN_ARTICLE, SKIN_KEYS, SKIN_LAB, VSHAPE_TEMPO, courseKind, courseMeta, nutritionFor, phaseDays, phaseIndex, weekOf, type SkinKey } from '../lib/vip'
import { IconArrow, IconCheck, IconClock, IconLock, IconPlay, IconSpark } from './icons'
import { StartBar } from './Workout'
import { BackBtn, Empty, Media, useNav, useT } from './ui'
import { loc } from '../lib/content'

const nextDay = (p: Program, done: number[]) => Array.from({ length: p.days }, (_, i) => i + 1).find((d) => !done.includes(d)) ?? p.days
const openDay = (nav: ReturnType<typeof useNav>, p: Program, day: number) => nav.go(p.course?.kind === 'skin' ? { n: 'skin', id: p.id, day } : { n: 'preview', id: p.id, day })

function Seg({ items, value, onChange, label }: { items: { k: string; label: string }[]; value: string; onChange: (k: string) => void; label: string }) {
  const i = Math.max(0, items.findIndex((x) => x.k === value))
  return (
    <div className="seg vp-seg" role="radiogroup" aria-label={label} style={{ ['--n' as string]: items.length, ['--i' as string]: i }}>
      <i className="seg-thumb" aria-hidden />
      {items.map((x) => <button key={x.k} role="radio" aria-checked={x.k === value} onClick={() => onChange(x.k)}>{x.label}</button>)}
    </div>
  )
}

function Slot({ url, emoji, tall }: { url?: string; emoji: string; tall?: boolean }) {
  return <div className={`vp-slot${tall ? ' tall' : ''}`}>{url ? <Media url={url} className="hero-media" /> : <span aria-hidden>{emoji}</span>}</div>
}

function Ring({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const r = 34, c = 2 * Math.PI * r
  return (
    <div className="vp-ring" role="img" aria-label={`${label} ${Math.round(pct)} percent`}>
      <svg viewBox="0 0 84 84" aria-hidden><circle cx="42" cy="42" r={r} className="t" /><circle cx="42" cy="42" r={r} className="f" strokeDasharray={`${(Math.min(100, pct) / 100) * c} ${c}`} transform="rotate(-90 42 42)" /></svg>
      <b>{Math.round(pct)}%</b><span>{sub}</span>
    </div>
  )
}

function Meter({ label, value, text }: { label: string; value: number; text: string }) {
  return <div className="vp-meter"><div className="row between"><span className="caps">{label}</span><b className="num">{text}</b></div><div className="bar"><i style={{ width: `${Math.max(4, Math.min(100, value))}%` }} /></div></div>
}

/* ---------------- K1: Zero Fat dashboard ---------------- */
function FatPanel({ p, day }: { p: ProgramX; day: number }) {
  const ph = phaseFor(p, day); const idx = phaseIndex(p, day)
  const inPh = Math.min(100, ((day - ph.from + 1) / phaseDays(ph)) * 100)
  const maxMin = Math.max(...p.phases.map((x) => x.minutes))
  const burn = Math.round((ph.work / (ph.work + ph.rest)) * 100)
  const rest = isRestDay(p, day)
  const total = ph.rounds * (ph.work + ph.rest)
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="glass card vp-dash">
        <Ring pct={inPh} label="Phase progress" sub={`${ph.name}`} />
        <div className="col" style={{ gap: 10, flex: 1, minWidth: 0 }}>
          <Meter label="Burn meter" value={rest ? 8 : burn} text={rest ? 'Rest' : `${ph.work}:${ph.rest}`} />
          <Meter label="Energy" value={rest ? 10 : (ph.minutes / maxMin) * 100} text={rest ? 'Recover' : `${ph.minutes} min`} />
          <span className="muted" style={{ fontSize: 12 }}>Phase {idx + 1} of {p.phases.length}. Day {day} is week {weekOf(day)}.</span>
        </div>
      </div>
      <div className="vp-chips">
        <span className="vp-chip work"><IconSpark />Work {ph.work}s</span>
        <span className="vp-chip rest"><IconClock />Rest {ph.rest}s</span>
        <span className="vp-chip">{ph.rounds} rounds</span>
        <span className="vp-chip">{Math.round(total / 60)} min of intervals per circuit set</span>
      </div>
      <div className="glass card col vp-nut"><span className="caps">Today's nutrition note</span><p style={{ margin: 0, fontSize: 16 }}>{nutritionFor(day)}</p></div>
    </div>
  )
}

/* ---------------- K2: V-Shape split ---------------- */
function VPanel({ p, day }: { p: ProgramX; day: number }) {
  const s = useStore(); const ex = getExercises(s)
  const sess = useMemo(() => generateSession(p.id, day, s.level, ex), [p.id, day, s.level, s.remote]) // eslint-disable-line react-hooks/exhaustive-deps
  const main = sess.items.filter((i) => i.kind === 'main')
  const push = main.filter((i) => i.exId.startsWith('U')).length, pull = main.filter((i) => i.exId.startsWith('B')).length
  const label = sess.restDay ? 'Rest day' : push > pull ? 'Push focus' : pull > push ? 'Pull focus' : 'Push + Pull'
  const hot = (push ? 'p' : '') + (pull ? 'l' : '')
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="glass card col" style={{ gap: 10 }}>
        <div className="row between"><span className="caps">Day {day} split</span><b className="vp-tag">{label}</b></div>
        <div className="vp-tiles">
          {MUSCLE_TILES.map((m) => <div key={m.k} className={`vp-tile ${m.k}${!sess.restDay && ((m.push && hot.includes('p')) || (!m.push && hot.includes('l'))) ? ' hot' : ''}`}><i aria-hidden /><b>{m.name}</b><span>{m.cue}</span></div>)}
        </div>
      </div>
      {!sess.restDay && (
        <div className="glass card col" style={{ gap: 8 }}>
          <span className="caps">Sets x reps today</span>
          <table className="vp-tbl"><thead><tr><th>Move</th><th>Sets</th><th>Reps</th><th>Rest</th></tr></thead><tbody>
            {main.map((i, k) => <tr key={k}><td>{ex.get(i.exId)?.name.en ?? i.exId}</td><td>{i.sets}</td><td>{i.reps || `${i.seconds}s`}</td><td>{i.rest}s</td></tr>)}
          </tbody></table>
        </div>
      )}
      <div className="glass card col" style={{ gap: 8 }}>
        <span className="caps">Progressive overload, 3 phases</span>
        <table className="vp-tbl"><thead><tr><th>Phase</th><th>Days</th><th>Sets x reps</th><th>Tempo</th><th>Rest</th></tr></thead><tbody>
          {p.phases.map((ph) => { const t = VSHAPE_TEMPO[ph.name]; return <tr key={ph.name}><td>{ph.name}</td><td>{ph.from} to {ph.to}</td><td>{ph.sets ?? 3} x {ph.reps ?? 8}</td><td>{t?.tempo ?? '2-1-1'}</td><td>{t?.rest ?? `${ph.rest}s`}</td></tr> })}
        </tbody></table>
        <span className="muted" style={{ fontSize: 12 }}>Tempo = seconds down, pause, up, pause. Overload = one more rep, one more set or one slower second.</span>
      </div>
    </div>
  )
}

/* ---------------- K3 / Glass Skin lab ---------------- */
export function SkinLabView({ media, onType, type }: { media: Record<string, string>; onType?: (k: SkinKey) => void; type?: SkinKey }) {
  const s = useStore()
  const cur = (type ?? (SKIN_KEYS.includes(s.skinType as SkinKey) ? (s.skinType as SkinKey) : 'normal'))
  const [k, setK] = useState<SkinKey>(cur)
  const lab = SKIN_LAB[k]
  const pick = (x: string) => { setK(x as SkinKey); onType?.(x as SkinKey); setState({ skinType: x as SkinKey, profileUpdatedAt: Date.now() }) }
  const group = (when: 'am' | 'pm') => lab.steps.filter((x) => x.when === when).map((x) => (
    <div key={x.id} className="vp-step">
      <Slot url={media[`${k}:${x.id}`]} emoji={when === 'am' ? '🌤️' : '🌙'} />
      <div className="col" style={{ gap: 2, minWidth: 0 }}><b>{x.title}</b><span className="muted" style={{ fontSize: 13 }}>{x.how}</span><span className="vp-prod">{x.product}</span><span className="muted" style={{ fontSize: 12 }}>Tip: {x.tip}</span></div>
    </div>))
  return (
    <div className="col vp-skin" style={{ gap: 12 }}>
      <Seg label="Skin type" value={k} onChange={pick} items={SKIN_KEYS.map((x) => ({ k: x, label: SKIN_LAB[x].label }))} />
      <div key={k} className="col vp-swap" style={{ gap: 12 }}>
        <div className="vp-skinhero"><Slot url={media[`${k}:hero`]} emoji={lab.emoji} tall /><div className="vp-skinhero-t"><span className="caps">{lab.label} skin</span><p>{lab.summary}</p></div></div>
        <h3>Morning</h3>{group('am')}
        <h3>Evening</h3>{group('pm')}
        <h3>Ingredient cards</h3>
        <div className="vp-ings">{lab.ingredients.map((g) => <div key={g.name} className="glass card col" style={{ gap: 4 }}><b>{g.name}</b><span style={{ fontSize: 13 }}>{g.why}</span><span className="muted" style={{ fontSize: 12 }}>Careful: {g.caution}</span></div>)}</div>
        <div className="grid2">
          <div className="glass card col vp-do" style={{ gap: 6 }}><span className="caps">Do</span>{lab.dos.map((x) => <span key={x}>✓ {x}</span>)}</div>
          <div className="glass card col vp-dont" style={{ gap: 6 }}><span className="caps">Don't</span>{lab.donts.map((x) => <span key={x}>✕ {x}</span>)}</div>
        </div>
        <div className="glass card col" style={{ gap: 6 }}><span className="caps">Recommended product types</span><div className="vp-chips">{lab.products.map((x) => <span key={x} className="vp-chip">{x}</span>)}</div>
          {lab.tips.map((x) => <span key={x} className="muted" style={{ fontSize: 13 }}>• {x}</span>)}</div>
      </div>
      <SkinArticle media={media} />
    </div>
  )
}
function SkinArticle({ media }: { media: Record<string, string> }) {
  return (
    <article className="glass card col vp-article" style={{ gap: 10 }}>
      <Slot url={media['article:hero']} emoji="📖" tall />
      <span className="caps">{SKIN_ARTICLE.mins} min read</span><h2 style={{ fontSize: 24 }}>{SKIN_ARTICLE.title}</h2>
      {SKIN_ARTICLE.sections.map((x) => <section key={x.h}><h3>{x.h}</h3><p className="muted" style={{ margin: '4px 0 0', lineHeight: 1.55 }}>{x.p}</p></section>)}
      <span className="muted" style={{ fontSize: 12 }}>Educational content, not medical advice.</span>
    </article>
  )
}

/* ---------------- Overview blocks shared by all courses ---------------- */
function Facts({ p }: { p: ProgramX }) {
  const m = courseMeta(p)
  const list = (title: string, items: string[]) => <div className="glass card col" style={{ gap: 6 }}><span className="caps">{title}</span>{items.map((x) => <span key={x} style={{ fontSize: 14 }}>• {x}</span>)}</div>
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="glass card col" style={{ gap: 6 }}><span className="caps">The goal</span><p style={{ margin: 0 }}>{m.goal}</p></div>
      {list('Who it is for', m.who)}
      {list('What you need', m.need)}
      <div className="glass card col" style={{ gap: 6 }}><span className="caps">The science, casually</span><p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>{m.science}</p></div>
      {list('How a week looks', m.week)}
    </div>
  )
}

function PathView({ p, day, done }: { p: ProgramX; day: number; done: number[] }) {
  const m = courseMeta(p)
  return (
    <div className="vp-path">
      {p.phases.map((ph, i) => {
        const n = phaseDays(ph); const d = done.filter((x) => x >= ph.from && x <= ph.to).length; const cur = day >= ph.from && day <= ph.to
        const note = m.phaseNotes[ph.name]
        return (
          <div key={ph.name} className={`vp-node${cur ? ' cur' : ''}${d >= n ? ' done' : ''}`}>
            <i className="dot">{d >= n ? <IconCheck /> : i + 1}</i>
            <div className="glass card col" style={{ gap: 6 }}>
              <div className="row between"><b>{ph.name}</b><span className="muted" style={{ fontSize: 12 }}>Days {ph.from} to {ph.to} · Weeks {weekOf(ph.from)} to {weekOf(ph.to)}</span></div>
              <div className="bar"><i style={{ width: `${Math.max(3, (d / n) * 100)}%` }} /></div>
              {note && <><span style={{ fontSize: 14 }}>{note.focus}</span><span className="muted" style={{ fontSize: 13 }}>Progression: {note.progress}</span><span className="muted" style={{ fontSize: 13 }}>Effort: {note.effort}</span></>}
              {p.course?.kind !== 'skin' && <div className="vp-chips"><span className="vp-chip">{ph.minutes} min</span>{ph.work > 0 && <span className="vp-chip">{ph.work}s on / {ph.rest}s off</span>}{ph.sets && <span className="vp-chip">{ph.sets} x {ph.reps}</span>}<span className="vp-chip">{ph.rounds} rounds</span></div>}
            </div>
          </div>)
      })}
    </div>
  )
}

/* ---------------- Course home ---------------- */
export function CourseHome({ p }: { p: ProgramX }) {
  const s = useStore(); const nav = useNav(); const { lang } = useT()
  const c = p.course!
  const owned = s.owned.includes(c.productId)
  const done = s.courseDone[p.id] ?? []
  const next = nextDay(p, done)
  const finished = done.length >= p.days
  const [tab, setTab] = useState('overview'); const [sel, setSel] = useState(next)
  const kind = courseKind(p)
  const pct = Math.round((done.length / p.days) * 100)
  const cta = finished ? 'Finish screen' : done.length ? `Continue · Day ${next}` : `Open · Day ${next}`
  const go = () => (finished ? nav.go({ n: 'coursedone', id: p.id }) : openDay(nav, p, next))
  const m = courseMeta(p)
  return (
    <div className="screen vp-home"><div className="topbar"><BackBtn onClick={nav.back} /></div><div className="col stagger" style={{ gap: 14 }}>
      <div className="hero vp-hero" style={{ ['--a' as string]: c.art[0], ['--b' as string]: c.art[1] }}>
        {p.coverUrl ? <Media url={p.coverUrl} className="hero-media" /> : <span className="course-num big">{p.days}</span>}
        <div className="course-shade" />
        <div className="hero-body"><span className="vp-vip">VIP</span><span className="caps" style={{ color: 'rgba(255,255,255,.8)' }}>{c.tagline}</span><h1 style={{ fontSize: 30, color: '#fff' }}>{loc(p.title, lang)}</h1></div>
      </div>
      <p className="muted" style={{ margin: 0 }}>{loc(p.blurb, lang)}</p>
      {owned ? (
        <div className="glass card row between vp-prog"><div className="col" style={{ gap: 6, flex: 1 }}><span className="caps">Your progress</span><div className="bar"><i style={{ width: `${Math.max(3, pct)}%` }} /></div><span className="muted" style={{ fontSize: 13 }}>{done.length} of {p.days} days · {finished ? 'complete' : `next is day ${next}`}</span></div><b className="num" style={{ fontSize: 28 }}>{pct}%</b></div>
      ) : (
        <div className="glass card col" style={{ gap: 12 }}>
          <div className="row between"><div><span className="caps">VIP</span><div className="num" style={{ fontSize: 26 }}>Pro Yearly</div></div><span className="muted" style={{ textAlign: 'end', fontSize: 13 }}>Included with the yearly plan.<br />All {p.days} days unlock.</span></div>
          <button className="btn primary block" onClick={() => nav.go({ n: 'upgrade', id: 'y' })}>Get Pro Yearly</button>
        </div>
      )}
      {owned && <StartBar><button className="btn primary block lgstart wk-start" onClick={go}><IconPlay />{cta}</button></StartBar>}
      {p.introVideoUrl && <div className="vp-intro"><Media url={p.introVideoUrl} className="hero-media" /></div>}
      <Seg label="Course sections" value={tab} onChange={setTab} items={[{ k: 'overview', label: 'Overview' }, { k: 'path', label: 'Path' }, { k: 'days', label: 'Days' }]} />
      {tab === 'overview' && (
        <div className="col vp-swap" key="o" style={{ gap: 12 }}>
          <Facts p={p} />
          {kind === 'fat' && <FatPanel p={p} day={next} />}
          {kind === 'vshape' && <VPanel p={p} day={next} />}
          {kind === 'skin' && <SkinLabView media={p.skinMedia} />}
        </div>
      )}
      {tab === 'path' && <div key="p" className="vp-swap"><PathView p={p} day={next} done={done} /></div>}
      {tab === 'days' && (
        <div key="d" className="col vp-swap" style={{ gap: 12 }}>
          <div className="cal small" role="list">{Array.from({ length: p.days }, (_, k) => k + 1).map((d) => {
            const lk = isProgramDayLocked(p, d, s.isPremium, s.owned); const isDone = done.includes(d)
            return <button key={d} role="listitem" aria-label={`Day ${d}`} className={`${next === d && owned ? 'cur' : ''} ${isDone ? 'done' : ''} ${sel === d ? 'sel' : ''} ${isRestDay(p, d) ? 'rest' : ''}`} onClick={() => setSel(d)}>{lk ? <IconLock /> : isDone ? <IconCheck /> : d}</button>
          })}</div>
          <DayCard p={p} day={sel} done={done.includes(sel)} locked={isProgramDayLocked(p, sel, s.isPremium, s.owned)} />
          <span className="muted" style={{ fontSize: 12 }}>{m.week[0]}</span>
        </div>
      )}
    </div></div>
  )
}

function DayCard({ p, day, done, locked }: { p: ProgramX; day: number; done: boolean; locked: boolean }) {
  const s = useStore(); const nav = useNav(); const ex = getExercises(s)
  const ph = phaseFor(p, day)
  const sess = p.course?.kind === 'skin' ? null : generateSession(p.id, day, s.level, ex)
  const sd = p.course?.kind === 'skin' ? skinDay(p, day) : null
  return (
    <div className="glass card col" style={{ gap: 8 }}>
      {p.dayMedia[String(day)] && <div className="vp-intro"><Media url={p.dayMedia[String(day)]} className="hero-media" /></div>}
      <div className="row between"><span className="caps">Day {day} · {ph.name}</span>{done && <b className="vp-tag">Done</b>}</div>
      <b style={{ fontSize: 18 }}>{sd ? sd.title : sess?.restDay ? 'Rest day' : sess?.title}</b>
      {sess && !sess.restDay && <span className="muted" style={{ fontSize: 13 }}>About {sess.minutes} min · {sess.items.filter((i) => i.kind === 'main').length} main moves</span>}
      {sd && <span className="muted" style={{ fontSize: 13 }}>About {sd.minutes} min · {sd.am.length + sd.pm.length} steps · 1 short read</span>}
      {p.id === 'K1' && <span className="muted" style={{ fontSize: 13 }}>🥗 {nutritionFor(day)}</span>}
      <button className="btn block" onClick={() => (locked ? nav.go({ n: 'upgrade', id: 'y' }) : openDay(nav, p, day))}>{locked ? 'Unlock with Pro Yearly' : done ? 'Do it again' : 'Open day'}</button>
    </div>
  )
}

/* ---------------- Finish screen ---------------- */
export function CourseFinish({ id }: { id: string }) {
  const s = useStore(); const nav = useNav()
  const p = mergedPrograms(s.remote).find((x) => x.id === id)
  if (!p?.course) return <div className="screen"><div className="topbar"><BackBtn onClick={nav.back} /></div><Empty title="Course not found" text="Let's get you back." action="Home" onAction={() => nav.tab('home')} /></div>
  const m = courseMeta(p); const done = s.courseDone[p.id] ?? []
  const mins = done.reduce((n, d) => n + (phaseFor(p, d).minutes || 0), 0)
  const all = done.length >= p.days
  return (
    <div className="screen vp-finish"><div className="topbar"><BackBtn onClick={() => nav.go({ n: 'program', id: p.id })} /></div>
      <div className="col stagger" style={{ gap: 14, textAlign: 'center', alignItems: 'center' }}>
        <div className="vp-medal" style={{ ['--a' as string]: p.course.art[0], ['--b' as string]: p.course.art[1] }}><IconCheck /></div>
        <span className="caps">{p.title.en}</span>
        <h1 style={{ fontSize: 30 }}>{all ? m.finish.title : `${done.length} of ${p.days} days done`}</h1>
        <p className="muted" style={{ margin: 0 }}>{all ? m.finish.text : 'Finish the remaining days to unlock your finish screen. No pressure, but also a little pressure.'}</p>
        <div className="grid2" style={{ width: '100%' }}><div className="glass card"><span className="caps">Days</span><div className="num" style={{ fontSize: 30 }}>{done.length}/{p.days}</div></div><div className="glass card"><span className="caps">Minutes</span><div className="num" style={{ fontSize: 30 }}>{mins}</div></div></div>
        {all && <div className="glass card col" style={{ gap: 6, textAlign: 'start', width: '100%' }}><span className="caps">What next</span>{m.finish.next.map((x) => <span key={x}>• {x}</span>)}</div>}
        <button className="btn primary block" onClick={() => nav.go({ n: 'program', id: p.id })}>Back to course</button>
        <button className="btn block" onClick={() => nav.tab('home')}>Home</button>
      </div></div>
  )
}

/* ---------------- Skin day (K3 and custom skin courses) ---------------- */
export function SkinDayScreen({ id, day }: { id: string; day: number }) {
  const s = useStore(); const nav = useNav()
  const p = mergedPrograms(s.remote).find((x) => x.id === id)!
  const d = skinDay(p, day)
  const [ticked, setTicked] = useState<string[]>([]); const [fin, setFin] = useState(false)
  const media = p.dayMedia[String(day)]
  const done = (s.courseDone[id] ?? []).includes(day)
  const key = (SKIN_KEYS.includes(s.skinType as SkinKey) ? s.skinType : 'normal') as SkinKey
  const lab = SKIN_LAB[key]
  const tick = (k: string) => setTicked((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]))
  const total = d.am.length + d.pm.length
  const list = (title: string, items: string[], pre: string) => { const off = pre === 'a' ? 0 : d.am.length; return (
    <div className="glass card col" style={{ gap: 6 }}><span className="caps">{title}</span>
      {items.map((x, i) => { const sm = p.stepMedia[`day-${day}-step-${off + i + 1}`]; return <div key={x} className="col" style={{ gap: 6 }}>{sm && <div className="vp-intro"><Media url={sm} className="hero-media" /></div>}<button className="check" aria-pressed={ticked.includes(pre + i)} onClick={() => tick(pre + i)}><i><IconCheck /></i><span>{x}</span></button></div> })}</div>) }
  const complete = () => { if (!done) saveWorkout({ title: `${p.title.en} · Day ${day}`, minutes: d.minutes, reps: 0, programId: id, day }); setFin(true) }
  if (fin) {
    const last = day >= p.days
    return (
      <div className="screen vp-finish"><div className="col stagger" style={{ gap: 14, textAlign: 'center', alignItems: 'center', paddingTop: 40 }}>
        <div className="vp-medal" style={{ ['--a' as string]: p.course!.art[0], ['--b' as string]: p.course!.art[1] }}><IconCheck /></div>
        <h1 style={{ fontSize: 28 }}>Day {day} done</h1><p className="muted" style={{ margin: 0 }}>{last ? 'That was the last one. Your finish screen is ready.' : `Your skin approves. Day ${day + 1} is: ${skinDay(p, day + 1).title}.`}</p>
        <button className="btn primary block" onClick={() => nav.go(last ? { n: 'coursedone', id } : { n: 'skin', id, day: day + 1 })}>{last ? 'See my finish' : 'Next day'}</button>
        <button className="btn block" onClick={() => nav.go({ n: 'program', id })}>Course home</button>
      </div></div>
    )
  }
  return (
    <div className="screen"><div className="topbar"><BackBtn onClick={nav.back} /></div><div className="col stagger" style={{ gap: 14 }}>
      <div><span className="caps">Day {d.day} of {p.days} · {d.phase}</span><h1 style={{ fontSize: 30 }}>{d.title}</h1><span className="muted">About {d.minutes} min, no timer · {ticked.length}/{total} steps</span></div>
      <div className="hero short" style={{ ['--a' as string]: p.course!.art[0], ['--b' as string]: p.course!.art[1] }}>
        {media ? <Media url={media} className="hero-media" /> : p.introVideoUrl ? <Media url={p.introVideoUrl} className="hero-media" /> : <span className="course-num big">{d.day}</span>}
        <div className="course-shade" /></div>
      {list('Morning', d.am, 'a')}
      {list('Evening', d.pm, 'p')}
      <div className="glass card col" style={{ gap: 6 }}><span className="caps">For your {lab.label.toLowerCase()} skin</span>{lab.steps.filter((x) => x.id === 'am-moist' || x.id === 'pm-treat').map((x) => <span key={x.id} style={{ fontSize: 14 }}><b>{x.title}:</b> {x.product}</span>)}<span className="muted" style={{ fontSize: 13 }}>{lab.tips[day % lab.tips.length]}</span></div>
      <div className="glass card col" style={{ gap: 8 }}><span className="caps">Read</span><h3>{d.read.title}</h3><p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>{d.read.body}</p></div>
      <div className="glass card row"><IconSpark /><span><b>Today's habit.</b> <span className="muted">{d.habit}.</span></span></div>
      <StartBar><button className="btn primary block lgstart" onClick={complete}>{done ? 'Mark done again' : day < p.days ? 'Complete day' : 'Complete the course'}<IconArrow /></button></StartBar>
    </div></div>
  )
}

/* ---------------- Themed header for the regular programs ---------------- */
const THEME: Record<string, { emoji: string; style: string; tips: string[] }> = {
  P1: { emoji: '✅', style: 'check', tips: ['Tick one box a day. That is it.', 'Form first, speed later.'] },
  P2: { emoji: '🔥', style: 'core', tips: ['Core is trained in every position, not just sit-ups.', 'Visible abs also depend on body fat. Training builds the muscle underneath.'] },
  P3: { emoji: '⚡', style: 'burn', tips: ['Intervals: hard for 40 s, easy for 20 s.', 'You should be able to say one short sentence.'] },
  P4: { emoji: '💪', style: 'upper', tips: ['Push and pull in the same week keeps shoulders happy.', 'More reps, same form, is progress.'] },
  P5: { emoji: '🍑', style: 'legs', tips: ['Knees follow toes. Always.', 'Heels down, chest up, brag later.'] },
  P6: { emoji: '🦸', style: 'super', tips: ['26 weeks is long. Rest days are part of it.', 'The Superman Test is at the end, no peeking.'] },
  P7: { emoji: '🧘', style: 'calm', tips: ['Breathe in for 4, out for 6.', 'Stretch to mild tension, never pain.'] },
}
export function ProgramTheme({ p }: { p: ProgramX }) {
  const t = THEME[p.id]
  const s = useStore()
  if (!t) return null
  const calm = t.style === 'calm'
  return (
    <div className={`glass card col vp-theme ${t.style}`} style={{ gap: 8 }}>
      <div className="row between"><span className="caps">{calm ? 'Calm flow' : t.style === 'check' ? 'Starter checklist' : 'Training focus'}</span><span style={{ fontSize: 24 }} aria-hidden>{t.emoji}</span></div>
      {t.tips.map((x) => <span key={x} style={{ fontSize: 14 }}>• {x}</span>)}
      {calm && <div className="vp-breath" aria-hidden><i /></div>}
      {t.style === 'check' && <div className="vp-chips">{['Warm up', 'Do the moves', 'Cool down', 'Drink water'].map((x) => <span key={x} className="vp-chip">☐ {x}</span>)}</div>}
      <span className="muted" style={{ fontSize: 12 }}>{p.phases.length} phases · {s.activeProgram === p.id ? 'your active program' : 'tap Make this my program to follow it'}</span>
    </div>
  )
}
