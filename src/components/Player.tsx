import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loc } from '../lib/content'
import { LEVELS, type Session, type SessionItem } from '../lib/engine'
import { getExercises, saveWorkout, setResume, useStore } from '../lib/store'
import '../styles/workout.css'
import { Sheet, useNav, useT } from './ui'
import { IconMoon, IconMusic, IconMusicOff, IconPause, IconPlay } from './icons'
import { GuideLoader, SuccessMark } from './widgets'

type Phase = 'ready' | 'work' | 'rest' | 'done'
type Meta = { programId?: string; day?: number; planId?: string; resumeKey?: string }

const GUIDE_LINES = [
  'Listen to your body. Stop if something hurts.', 'Breathe out on the effort, in on the way back.', 'Quality reps beat fast reps.', 'Keep your core tight and your neck long.',
  'You showed up. That is the hard part.', 'Move slowly through the tough part.', 'Drink some water when you can.', 'Small steps today, big change later.',
  'Form first, speed later.', 'Soft knees, steady breath, calm mind.', 'Stay relaxed in your shoulders.', 'Every rep is a vote for who you are becoming.',
]

export function Player({ session, meta, onExit }: { session: Session; meta: Meta; onExit: () => void }) {
  const s = useStore()
  const st = s.remote.settings
  const { t, lang } = useT()
  const nav = useNav()
  const [sum, setSum] = useState<{ minutes: number; sets: number; exercises: number }>({ minutes: 0, sets: 0, exercises: 0 })
  const exs = useMemo(() => getExercises(s), [s])
  const [items, setItems] = useState<SessionItem[]>(session.items)
  const flat = useMemo(() => items.flatMap((it, i) => Array.from({ length: it.sets }, (_, k) => ({ i, set: k + 1 }))), [items])
  const [pos, setPos] = useState(() => { const r = meta.resumeKey ? s.resume[meta.resumeKey] : undefined; return r ? Math.min(r.pos, session.items.reduce((n, it) => n + it.sets, 0) - 1) : 0 })
  const [intro, setIntro] = useState(true)
  const [guide] = useState(() => GUIDE_LINES[Math.floor(Math.random() * GUIDE_LINES.length)])
  const [phase, setPhase] = useState<Phase>('ready')
  const [restSecs, setRestSecs] = useState(30)
  const [reps, setReps] = useState(0)
  const [doneReps, setDoneReps] = useState(0)
  const [paused, setPaused] = useState(false)
  const paused_ref = useRef(false); paused_ref.current = paused
  const [sheet, setSheet] = useState<'' | 'stop' | 'restart' | 'info'>('')
  const [, force] = useState(0)
  const [result, setResult] = useState<null | { gained: number; comeback: number; leveledUp: boolean; level: number; xp: number; streak: number }>(null)
  const ref = useRef({ total: 0, step: 0, last: 0 })
  const touch = useRef(0)
  const [music, setMusic] = useState(st.musicOn !== false)
  const musicEl = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    if (!st.musicUrl) return
    const a = new Audio(st.musicUrl); a.loop = true; a.volume = Math.min(1, Math.max(0, st.musicVolume ?? 0.5)); musicEl.current = a
    return () => { a.pause(); musicEl.current = null }
  }, [st.musicUrl, st.musicVolume])
  useEffect(() => {
    const a = musicEl.current; if (!a) return
    if (music && !paused_ref.current) void a.play().catch(() => { window.addEventListener('pointerdown', () => void musicEl.current?.play().catch(() => undefined), { once: true }) })
    else a.pause()
  }, [music, st.musicUrl, st.musicVolume])
  const saved = useRef(false)

  const step = flat[Math.min(pos, flat.length - 1)]
  const item = items[step.i]
  const ex = exs.get(item.exId)
  const timed = ex?.type === 'T'
  const target = timed ? item.seconds : item.reps
  const running = !paused && !sheet && !intro && phase !== 'done'

  const stepMs = ref.current.step
  const countdownMs = phase === 'ready' ? 3000 : phase === 'rest' ? restSecs * 1000 : timed ? item.seconds * 1000 : 0
  const remaining = Math.max(0, countdownMs - stepMs)
  const reached = phase === 'work' && (timed ? remaining <= 0 : reps >= target)

  const gv = Math.min(1, Math.max(0, st.guideVolume ?? 1))
  const playFile = useCallback((url: string) => { try { const a = new Audio(url); a.volume = gv; void a.play().catch(() => undefined) } catch { /* audio unavailable */ } }, [gv])
  const audio = useRef<AudioContext | null>(null)
  const lastTick = useRef(-1)
  const beep = useCallback((final: boolean) => {
    if (final ? st.restEndSoundUrl : st.timerSoundUrl) { playFile((final ? st.restEndSoundUrl : st.timerSoundUrl)!); return }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audio.current ??= new AC()
      const ctx = audio.current; if (ctx.state === 'suspended') void ctx.resume()
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
      o.type = 'sine'; o.frequency.value = final ? 523 : 740
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((final ? 0.16 : 0.09) * Math.max(0.05, gv), t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + (final ? 0.5 : 0.22))
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (final ? 0.55 : 0.25))
    } catch { /* audio unavailable */ }
  }, [st.restEndSoundUrl, st.timerSoundUrl, playFile, gv])
  const toWork = useCallback((p: number) => { setPos(p); setPhase('work'); setReps(0); ref.current.step = 0 }, [])
  const advance = useCallback(() => {
    if (pos >= flat.length - 1) { setDoneReps((d) => d + reps); setPhase('done'); return }
    setDoneReps((d) => d + reps)
    const rest = item.rest
    if (rest > 0) { setRestSecs(rest); setPhase('rest'); setPos(pos + 1); ref.current.step = 0 } else toWork(pos + 1)
  }, [pos, flat.length, reps, item.rest, toWork])

  // clock
  useEffect(() => {
    if (!running) { ref.current.last = 0; return }
    let id = 0
    const loop = (now: number) => {
      const r = ref.current
      if (r.last) { const d = Math.min(100, now - r.last); r.total += d; r.step += d }
      r.last = now
      force((x) => x + 1)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [running])

  // phase transitions driven by the clock
  useEffect(() => {
    if (phase === 'ready' && remaining <= 0) toWork(pos)
    if (phase === 'rest' && remaining <= 0 && countdownMs > 0) toWork(pos)
  })
  const secsLeft = Math.ceil(remaining / 1000)
  const warn = running && ((phase === 'work' && timed) || phase === 'rest') && remaining > 0 && secsLeft <= 5
  useEffect(() => {
    const active = running && ((phase === 'work' && timed) || phase === 'rest') && remaining > 0 && secsLeft <= 5
    if (!active) { lastTick.current = -1; return }
    if (lastTick.current !== secsLeft) { lastTick.current = secsLeft; beep(secsLeft === 1); navigator.vibrate?.(10) }
  })
  // browsers only allow sound after a touch, so unlock the audio on the first one
  useEffect(() => {
    const unlock = () => { try { const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; audio.current ??= new AC(); void audio.current.resume() } catch { /* no audio */ } }
    window.addEventListener('pointerdown', unlock, { once: true }); unlock()
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])
  // timed moves roll straight on to the next move
  useEffect(() => { if (phase === 'work' && timed && reached && running) advance() })
  // remember exactly where the person is, so the app can resume there
  useEffect(() => {
    if (!meta.resumeKey || phase === 'done') return
    setResume(meta.resumeKey, { pos, item: step.i, total: items.length })
  }, [pos]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (reached) navigator.vibrate?.([20, 40, 20]) }, [reached])

  // wake lock
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    navigator.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => undefined)
    return () => { lock?.release().catch(() => undefined) }
  }, [])

  const tap = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, .sheet-back')) return
    if (phase !== 'work' || timed || paused || reached) return
    setReps((r) => r + 1); navigator.vibrate?.(12)
  }
  const toggleRest = () => {
    if (phase === 'work') { setRestSecs(item.rest || 30); setPhase('rest'); ref.current.step = 0 }
    else if (phase === 'rest') toWork(pos)
  }
  const finish = (save: boolean) => {
    if (saved.current) return
    saved.current = true
    if (!save) { onExit(); return }
    const minutes = Math.max(1, Math.round(ref.current.total / 60000))
    const sets = phase === 'done' ? flat.length : pos; const exercises = phase === 'done' ? items.length : step.i
    const r = saveWorkout({ title: session.title, minutes, reps: doneReps + (phase === 'done' ? 0 : reps), sets, exercises, ...meta })
    setSum({ minutes, sets, exercises }); setResult(r); setSheet(''); setPhase('done')
  }
  useEffect(() => { if (phase === 'done' && !result && !saved.current) finish(true) })

  const swap = (id?: string) => { if (!id) return; setItems((arr) => arr.map((it, i) => (i === step.i ? { ...it, exId: id } : it))); setReps(0); setSheet('') }

  const [dir, setDir] = useState<'up' | 'down'>('up')
  const goItem = (idx: number) => {
    if (idx < 0) return
    setDir(idx > step.i ? 'up' : 'down')
    if (idx >= items.length) { setDoneReps((d) => d + reps); setPhase('done'); return }
    const p = flat.findIndex((f) => f.i === idx)
    if (p >= 0) toWork(p)
  }
  const goRef = useRef(goItem); goRef.current = goItem
  useEffect(() => {
    let lock = 0
    const go = (d: number) => { const n = Date.now(); if (n - lock < 600) return; lock = n; goRef.current(stepRef.current + d) }
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > 30) go(e.deltaY > 0 ? 1 : -1) }
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowDown') go(1); if (e.key === 'ArrowUp') go(-1) }
    window.addEventListener('wheel', wheel, { passive: true }); window.addEventListener('keydown', key)
    return () => { window.removeEventListener('wheel', wheel); window.removeEventListener('keydown', key) }
  }, [])
  const stepRef = useRef(0); stepRef.current = step.i

  if (phase === 'done') {
    const lvl = LEVELS[s.level]
    return (
      <div className="player" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div className="col stagger" style={{ alignItems: 'center', gap: 20 }}>
          <SuccessMark />
          <span className="caps">{session.title}</span>
          <h2>{meta.resumeKey?.startsWith('Q') ? 'Quick session. Real progress.' : 'Session complete. Nice work!'}</h2>
          <p className="muted" style={{ margin: 0, maxWidth: 300 }}>You showed up, put in the work, and moved one step forward.</p>
          <div className="glass card" style={{ width: 300 }}>
            <div className="row between"><span className="muted">Duration</span><b>{sum.minutes} min</b></div>
            <div className="row between"><span className="muted">Exercises completed</span><b>{sum.exercises}</b></div>
            <div className="row between"><span className="muted">Sets completed</span><b>{sum.sets}</b></div>
            <div className="row between"><span className="muted">XP earned</span><b>+{result?.gained ?? 0}</b></div>
            <div className="row between"><span className="muted">{lvl}</span><span className="num">{s.xp} XP</span></div>
          </div>
          <p style={{ margin: 0, maxWidth: 300 }}>
            {result?.leveledUp ? `You just reached ${lvl}.` : s.streak > 1 ? `${s.streak} days in a row.` : 'That one counts. Come back tomorrow.'}
            {result?.comeback ? ` Welcome back, +${result.comeback} XP comeback bonus.` : ''}
          </p>
          {meta.planId || meta.programId ? <button className="btn primary" style={{ minWidth: 220 }} onClick={onExit}>Back to My Plan</button> : <button className="btn primary" style={{ minWidth: 220 }} onClick={() => nav.tab('home')}>Do Another Workout</button>}
          <button className="btn" style={{ minWidth: 220 }} onClick={() => nav.tab('home')}>{meta.resumeKey?.startsWith('Q') ? 'Back to Home' : 'Return Home'}</button>
        </div>
      </div>
    )
  }

  const shown = phase === 'ready' ? Math.max(1, Math.ceil(remaining / 1000)) : phase === 'rest' ? Math.ceil(remaining / 1000) : timed ? Math.ceil(remaining / 1000) : reps
  const label = phase === 'ready' ? 'GET READY' : phase === 'rest' ? t('rest').toUpperCase() : `${t('set').toUpperCase()} ${step.set} / ${item.sets}`
  const next = phase === 'work' && reached

  const nextEx = items[Math.min(step.i + 1, items.length - 1)]
  const total = doneReps + (phase === 'work' ? reps : 0)
  const svg = (d: React.ReactNode) => <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
  return (
    <div className="reel" onClick={tap}
      onTouchStart={(e) => { touch.current = e.touches[0].clientY }}
      onTouchEnd={(e) => { const d = touch.current - e.changedTouches[0].clientY; if (d > 70) goItem(step.i + 1); else if (d < -70) goItem(step.i - 1) }}>
      {intro && <GuideLoader text={guide} onDone={() => setIntro(false)} />}
      <div className={`reel-slide ${dir}`} key={step.i}>
        {ex?.videoUrl ? <video className="reel-video" src={ex.videoUrl} poster={ex.posterUrl} autoPlay loop muted playsInline /> : <div className="reel-video reel-empty" />}
        <div className="reel-shade" />
      </div>
      <div className="pl-top">
        <button className="pl-btn" aria-label="Back" onClick={onExit}>{svg(<path d="m15 5-7 7 7 7" />)}</button>
        <span className="pl-pill" aria-live="polite">{label}</span>
        <span className="pl-pill pl-count-pill"><span className="num">{step.i + 1}</span>/{items.length}</span>
      </div>
      <div className={`pl-count num ${warn ? 'warn' : ''}`} aria-hidden>{shown}</div>
      <div className="pl-rail" role="group" aria-label="Workout controls">
        <div className="pl-item"><button className="pl-btn" onClick={toggleRest} aria-label={t('rest')} aria-pressed={phase === 'rest'} data-on={phase === 'rest' ? '1' : undefined}><IconMoon /></button><span>Rest</span></div>
        <div className="pl-item"><span className="pl-btn pl-total num" role="status" aria-label={`${t('total')} reps ${total}`}>{total}</span><span>Reps</span></div>
        <div className="pl-item"><button className="pl-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? t('resume') : 'Pause'} data-on={paused ? '1' : undefined}>{paused ? <IconPlay /> : <IconPause />}</button><span>{paused ? 'Resume' : 'Pause'}</span></div>
        {st.musicUrl && <div className="pl-item"><button className="pl-btn" aria-label={music ? 'Mute music' : 'Play music'} aria-pressed={music} onClick={() => setMusic((m) => !m)}>{music ? <IconMusic /> : <IconMusicOff />}</button><span>Music</span></div>}
        <div className="pl-item"><button className="pl-btn" aria-label="Restart this workout" onClick={() => setSheet('restart')}>{svg(<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>)}</button><span>Restart</span></div>
        <div className="pl-item"><button className="pl-btn" aria-label="Stop workout" onClick={() => setSheet('stop')}><i className="pl-stop" /></button><span>Stop</span></div>
      </div>
      <div className="reel-info">
        <button className="exname" onClick={() => setSheet('info')}>{ex ? loc(ex.name, lang) : item.exId}</button>
        <span className="reel-sub">{`Exercise ${step.i + 1} of ${items.length}${phase === 'work' ? ` · Set ${step.set}/${item.sets}` : ''} · `}{phase === 'work' ? (timed ? `${item.seconds}s` : `${target} reps · tap anywhere to count`) : phase === 'rest' ? `Rest · up next: ${(exs.get(nextEx.exId) ? loc(exs.get(nextEx.exId)!.name, lang) : '')}` : 'Get ready'}</span>
        {phase === 'rest' && <span className="row" style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}><button className="btn primary sm" onClick={() => toWork(pos)}>Skip Rest</button><button className="btn sm" onClick={() => setRestSecs((r) => r + 15)}>Add 15 Seconds</button></span>}
        {phase === 'work' && !timed && <button className="btn primary sm" onClick={advance}>Complete Set</button>}
        {phase === 'work' && timed && next && <button className="btn primary sm" onClick={advance}>{t('next')} ›</button>}
        {step.i > 0 && phase !== 'ready' && <button className="btn sm" onClick={() => goItem(step.i - 1)} aria-label="Previous exercise">‹ Previous</button>}
      </div>

      {sheet === 'stop' && (
        <Sheet label="Leaving Already?" onClose={() => setSheet('')}>
          <h3>Leaving Already?</h3>
          <p className="muted" style={{ margin: 0 }}>Your progress in this session may be incomplete. You can resume later.</p>
          <button className="btn primary block" onClick={() => setSheet('')}>Keep Training</button>
          <button className="btn block" onClick={() => finish(false)}>Exit Workout</button>
        </Sheet>
      )}
      {sheet === 'restart' && (
        <Sheet label="Restart workout" onClose={() => setSheet('')}>
          <h3>Start this workout over?</h3>
          <p className="muted" style={{ margin: 0 }}>Your place in this workout goes back to the first move.</p>
          <button className="btn red block" onClick={() => { if (meta.resumeKey) setResume(meta.resumeKey, null); setPos(0); setPhase('ready'); setReps(0); setDoneReps(0); ref.current.step = 0; ref.current.total = 0; setSheet('') }}>Yes, restart</button>
        </Sheet>
      )}
      {sheet === 'info' && ex && (
        <Sheet label={loc(ex.name, lang)} onClose={() => setSheet('')}>
          <h3>{loc(ex.name, lang)}</h3>
          <Video url={ex.videoUrl} poster={ex.posterUrl} />
          <p style={{ margin: 0 }}>{loc(ex.cue, lang)}</p>
          <p className="muted" style={{ margin: 0 }}>Common mistake: {loc(ex.tip, lang)}</p>
          <div className="grid2">
            <button className="btn" disabled={!ex.easierId} onClick={() => swap(ex.easierId)}>Easier</button>
            <button className="btn" disabled={!ex.harderId} onClick={() => swap(ex.harderId)}>Harder</button>
          </div>
        </Sheet>
      )}
      {paused && !sheet && <div style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}><span className="glass pill caps">Paused</span></div>}
    </div>
  )
}

export function Video({ url, poster }: { url?: string; poster?: string }) {
  return (
    <div style={{ width: 'min(60vw, 220px)', aspectRatio: '9/16', margin: '0 auto', borderRadius: 24, overflow: 'hidden', background: 'linear-gradient(160deg, rgba(229,54,47,.14), rgba(255,179,71,.22))', display: 'grid', placeItems: 'center' }}>
      {url ? <video src={url} poster={poster} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
    </div>
  )
}
