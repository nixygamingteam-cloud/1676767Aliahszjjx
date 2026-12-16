import { createFileRoute } from '@tanstack/react-router'
import { page } from '@whop/cli/pages'
import { useCallback, useEffect, useState } from 'react'
import { LazyVideo } from '../components/ui'
import { adminCreateCourse, adminDeleteCourse, adminLogin, adminLogout, adminUsers, getSite } from '../lib/api'
import { getAuth } from '../lib/auth'
import { CATEGORY_NAMES, LANG_NAMES, type Lang } from '../lib/content'
import { DEFAULT_XP, LEVELS, generateSession } from '../lib/engine'
import { EQUIP, FOCUS, GOALS } from '../lib/plans'
import { ranks } from '../lib/ranks'
import { mergedExercises, mergedPrograms, mergedQuicks, normalizeRemote } from '../lib/remote'
import { applyRemote, useStore } from '../lib/store'
import { Media } from '../components/ui'
import { OrdersAdmin, StoreAdmin } from '../components/admin/learnAdmin'
import { Field, MediaSlot, VideoUpload, downscale, savePatch, uploadBlob, useSaver } from '../components/admin/kit'

export const Route = createFileRoute('/admin')({ staticData: page('pg_adm1nPanel01'), component: Admin, head: () => ({ meta: [{ title: 'Pulad Body Admin' }] }) })

const GROUPS: { title: string; items: string[] }[] = [
  { title: 'Dashboard', items: ['Dashboard'] },
  { title: 'Workout management', items: ['Exercise Library', 'Media Status', 'Bulk upload'] },
  { title: 'My Needs', items: ['Store', 'Orders'] },
  { title: 'Content', items: ['Courses', 'Programs', 'Quick Workouts', 'Levels and XP'] },
  { title: 'Users', items: ['Users'] },
  { title: 'System', items: ['Branding and Settings', 'Messages'] },
]

let pendingFocus: string | null = null
function Admin() {
  const [sec, setSec] = useState('Dashboard'); const [open, setOpen] = useState(false)
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [open])
  const [auth, setAuth] = useState<null | { signedIn: boolean; isAdmin: boolean; email?: string; failed?: boolean }>(null)
  const check = useCallback(() => {
    setAuth(null)
    Promise.race([getAuth(), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))]).then((a) => { setAuth(a); if (a.isAdmin) void getSite().then(applyRemote).catch(() => undefined) }).catch(() => setAuth({ signedIn: false, isAdmin: false, failed: true }))
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = localStorage.getItem('pulad_admin_theme') ?? 'light'; check() }, [check])
  if (!auth) return <p style={{ padding: 24 }} className="muted">Checking access…</p>
  if (!auth.isAdmin) return <Gate failed={auth.failed} onDone={check} />
  const flip = () => { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; localStorage.setItem('pulad_admin_theme', n) }
  const pick = (x: string) => { setSec(x); setOpen(false); window.scrollTo({ top: 0 }) }
  return (
    <div className="adm">
      <header className="adm-bar">
        <button className="adm-menu" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><span /><span /><span /></button>
        <b>{sec}</b>
        <a className="muted" href="/" style={{ fontSize: 13 }}>Open app</a>
      </header>
      <div className={`adm-overlay ${open ? 'on' : ''}`} onClick={() => setOpen(false)} aria-hidden />
      <nav className={`adm-drawer ${open ? 'on' : ''}`} aria-label="Admin" aria-hidden={!open}>
        <div className="row between" style={{ padding: '0 8px 8px' }}><h2>Pulad Admin</h2><button className="icon-btn sm" aria-label="Close menu" onClick={() => setOpen(false)}>✕</button></div>
        {GROUPS.map((g) => <div key={g.title} className="col" style={{ gap: 2 }}><span className="caps" style={{ padding: '10px 12px 4px' }}>{g.title}</span>{g.items.map((x) => <button key={x} tabIndex={open ? 0 : -1} aria-current={sec === x ? 'page' : undefined} onClick={() => pick(x)}>{x}</button>)}</div>)}
        <div className="col" style={{ gap: 2, marginTop: 12 }}><button tabIndex={open ? 0 : -1} onClick={flip}>Light / dark</button><button tabIndex={open ? 0 : -1} onClick={() => void adminLogout().then(() => location.reload())}>Sign out</button></div>
      </nav>
      <main className="adm-main col" key={sec}>
        {sec === 'Dashboard' ? <Dash /> : sec === 'Exercise Library' ? <Exercises /> : sec === 'Media Status' ? <MediaStatus go={(id) => { pendingFocus = id; pick('Exercise Library') }} /> : sec === 'Store' ? <StoreAdmin /> : sec === 'Orders' ? <OrdersAdmin /> : sec === 'Bulk upload' ? <Bulk /> : sec === 'Programs' ? <Programs /> : sec === 'Courses' ? <Courses /> : sec === 'Quick Workouts' ? <Quicks /> : sec === 'Levels and XP' ? <Levels /> : sec === 'Users' ? <Users /> : sec === 'Branding and Settings' ? <Branding /> : <Messages />}
      </main>
    </div>
  )
}

type UsersData = Awaited<ReturnType<typeof adminUsers>>
function useUsers() {
  const [d, setD] = useState<UsersData | null>(null); const [err, setErr] = useState('')
  const load = useCallback(() => { setErr(''); adminUsers().then(setD).catch(() => setErr('Could not load users. Retry in a moment.')) }, [])
  useEffect(load, [load])
  return { d, err, load }
}

function Dash() {
  const s = useStore(); const { d, err, load } = useUsers()
  const ex = [...mergedExercises(s.remote).values()]
  const stat = (l: string, v: string | number) => <div className="glass card"><span className="caps">{l}</span><div className="num" style={{ fontSize: 34 }}>{v}</div></div>
  return <><h1>Dashboard</h1>
    <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>
      {stat('Users', d?.total ?? '…')}{stat('Active, last 7 days', d?.active7 ?? '…')}{stat('Trained today', d?.workoutsToday ?? '…')}{stat('Pro members', d ? (d.premium ?? '—') : '…')}
      {stat('Exercises missing video', `${ex.filter((e) => !e.videoUrl).length} / ${ex.length}`)}</div>
    {err && <div role="alert" className="glass card row between"><span>{err}</span><button className="btn" onClick={load}>Retry</button></div>}</>
}

const DIFF = ['beginner', 'intermediate', 'advanced'] as const
function Exercises() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [diff, setDiff] = useState(''); const [missing, setMissing] = useState('')
  const [sel, setSel] = useState<string | null>(() => { const f = pendingFocus; pendingFocus = null; return f })
  const [draft, setDraft] = useState<Record<string, any>>({})
  const ex = mergedExercises(s.remote)
  const list = [...ex.values()].filter((e) => (!q || (e.id + e.name.en).toLowerCase().includes(q.toLowerCase())) && (!cat || e.category === cat) && (!diff || e.difficulty === diff)
    && (!missing || (missing === 'video' ? !e.videoUrl : missing === 'thumb' ? !e.posterUrl : !e.videoUrl || !e.posterUrl)))
  const cur = sel ? ex.get(sel) : null
  const open = (id: string) => {
    const e = ex.get(id)!
    setSel(id); setDraft({ name: e.name.en ?? '', cue: e.cue.en ?? '', tip: e.tip.en ?? '', category: e.category, type: e.type, difficulty: e.difficulty ?? '', equipment: e.equipment ?? '', targets: e.targets ?? '', sets: e.defaults.sets, reps: e.defaults.reps, seconds: e.defaults.seconds, rest: e.defaults.rest, order: e.order })
    window.scrollTo({ top: 0 })
  }
  useEffect(() => { if (sel && ex.get(sel) && draft.name === undefined) open(sel) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const create = async () => {
    const id = `X${Date.now().toString(36).toUpperCase()}`
    const ok = await save({ exercises: { [id]: { name: { en: 'New exercise' }, cue: { en: '' }, tip: { en: '' }, type: 'R', category: cat || 'C', defaults: { sets: 3, reps: 12, seconds: 30, rest: 30 } } } })
    if (ok) { const m = mergedExercises(normalizeRemote({ ...s.remote, exercises: { ...s.remote.exercises, [id]: { name: { en: 'New exercise' } } } })); if (m.has(id)) { setSel(id); setDraft({ name: 'New exercise', cue: '', tip: '', category: cat || 'C', type: 'R', difficulty: '', equipment: '', targets: '', sets: 3, reps: 12, seconds: 30, rest: 30, order: 1000 }) } }
  }
  const dup = async () => {
    if (!cur) return
    const id = `X${Date.now().toString(36).toUpperCase()}`
    await save({ exercises: { [id]: { name: { en: `${cur.name.en} copy` }, cue: { en: cur.cue.en ?? '' }, tip: { en: cur.tip.en ?? '' }, type: cur.type, category: cur.category, defaults: cur.defaults, difficulty: cur.difficulty, equipment: cur.equipment, targets: cur.targets } } })
    setSel(id); setDraft({ ...draft, name: `${cur.name.en} copy` })
  }
  const remove = async () => {
    if (!cur) return
    if (cur.custom) { if (confirm(`Delete "${cur.name.en}"? Its video and thumbnail records are removed with it.`)) { await save({ exercises: { [cur.id]: null } }); setSel(null) } }
    else if (confirm(`"${cur.name.en}" is a built-in exercise used by generated plans, so it cannot be deleted. Reset its edits and media instead?`)) { await save({ exercises: { [cur.id]: null } }); setSel(null) }
  }
  const dirty = !!cur && JSON.stringify(draft) !== JSON.stringify({ name: cur.name.en ?? '', cue: cur.cue.en ?? '', tip: cur.tip.en ?? '', category: cur.category, type: cur.type, difficulty: cur.difficulty ?? '', equipment: cur.equipment ?? '', targets: cur.targets ?? '', sets: cur.defaults.sets, reps: cur.defaults.reps, seconds: cur.defaults.seconds, rest: cur.defaults.rest, order: cur.order })
  const saveInfo = () => cur && save({ exercises: { [cur.id]: { name: { en: String(draft.name).trim() || cur.name.en }, cue: { en: draft.cue }, tip: { en: draft.tip }, category: draft.category, type: draft.type, difficulty: draft.difficulty || null, equipment: draft.equipment || null, targets: draft.targets || null, order: Number(draft.order), defaults: { sets: Number(draft.sets), reps: Number(draft.reps), seconds: Number(draft.seconds), rest: Number(draft.rest) } } } })
  const set = (k: string, v: unknown) => setDraft({ ...draft, [k]: v })
  if (cur) return <>
    <div className="row between"><button className="btn" onClick={() => setSel(null)}>← All exercises</button>{note}</div>
    <h1>{cur.name.en} <span className="muted" style={{ fontSize: 14 }}>{cur.id}</span></h1>
    <section className="glass card col" key={`i-${cur.id}`}><h3>1. Basic information</h3>
      <Field label="Exercise name"><input className="input" value={draft.name ?? ''} onChange={(e) => set('name', e.target.value)} /></Field>
      <Field label="Instructions"><textarea className="input" style={{ minHeight: 90 }} value={draft.cue ?? ''} onChange={(e) => set('cue', e.target.value)} /></Field>
      <Field label="Common mistake"><textarea className="input" style={{ minHeight: 64 }} value={draft.tip ?? ''} onChange={(e) => set('tip', e.target.value)} /></Field>
      <div className="adm-grid">
        <Field label="Muscle group"><select className="input" value={draft.category} onChange={(e) => set('category', e.target.value)}>{Object.entries(CATEGORY_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Difficulty"><select className="input" value={draft.difficulty} onChange={(e) => set('difficulty', e.target.value)}><option value="">Not set</option>{DIFF.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
        <Field label="Measured by"><select className="input" value={draft.type} onChange={(e) => set('type', e.target.value)}><option value="R">Repetitions</option><option value="T">Time</option></select></Field>
        <Field label="Equipment"><input className="input" value={draft.equipment} placeholder="None, dumbbells…" onChange={(e) => set('equipment', e.target.value)} /></Field>
        <Field label="Target muscles"><input className="input" value={draft.targets} placeholder="Chest, triceps…" onChange={(e) => set('targets', e.target.value)} /></Field>
        <Field label="Display order"><input className="input num" type="number" value={draft.order} onChange={(e) => set('order', e.target.value)} /></Field>
        {(['sets', 'reps', 'seconds', 'rest'] as const).map((k) => <Field key={k} label={k === 'seconds' ? 'Seconds' : k === 'rest' ? 'Rest (s)' : k[0].toUpperCase() + k.slice(1)}><input className="input num" type="number" min={0} value={draft[k]} onChange={(e) => set(k, e.target.value)} /></Field>)}
      </div>
      <div className="row" style={{ flexWrap: 'wrap' }}><button className="btn primary" disabled={!dirty} onClick={saveInfo}>Save information</button>{dirty && <span className="muted">Unsaved changes</span>}</div>
    </section>
    <section className="glass card col" key={`v-${cur.id}`}><h3>2. Exercise video</h3>
      <MediaSlot kind="video" label="Demonstration video (MP4)" url={cur.videoUrl} name={cur.id} hint="MP4 H.264, 720×900 (4:5), 4 to 8 s, no audio, ideally under 1 MB."
        onSave={async (u, m) => { await save({ exercises: { [cur.id]: { videoUrl: u, videoSize: m.size } } }) }} onRemove={async () => { await save({ exercises: { [cur.id]: { videoUrl: null, videoSize: null } } }) }} /></section>
    <section className="glass card col" key={`t-${cur.id}`}><h3>3. Exercise thumbnail</h3>
      <MediaSlot kind="image" label="Thumbnail (WebP)" url={cur.posterUrl} name={cur.id} hint="WebP, 4:5, 20 to 80 KB. Shown before the video loads and if it fails."
        onSave={async (u) => { await save({ exercises: { [cur.id]: { posterUrl: u } } }) }} onRemove={async () => { await save({ exercises: { [cur.id]: { posterUrl: null } } }) }} /></section>
    <section className="glass card col"><h3>4. How users see it</h3>
      <div style={{ width: '100%', maxWidth: 300, aspectRatio: '4/5', borderRadius: 16, overflow: 'hidden', background: 'var(--line)' }}>
        {cur.videoUrl ? <LazyVideo url={cur.videoUrl} poster={cur.posterUrl} className="adm-prev" /> : cur.posterUrl ? <img src={cur.posterUrl} alt="" className="adm-prev" /> : null}</div>
      <b>{cur.name.en}</b><span className="muted">{cur.cue.en}</span>
      {!cur.videoUrl && <span role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>⚠ No video. Users will see a blank screen for this exercise.</span>}
      {!cur.posterUrl && <span role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>⚠ No thumbnail. There is no fallback while the video loads.</span>}
    </section>
    <div className="row" style={{ flexWrap: 'wrap' }}><button className="btn" onClick={dup}>Duplicate</button><button className="btn" style={{ color: 'var(--red)' }} onClick={remove}>{cur.custom ? 'Delete exercise' : 'Reset edits and media'}</button></div>
  </>
  return <><div className="row between"><h1>Exercise Library</h1><button className="btn primary" onClick={create}>+ New</button></div>
    {note}
    <div className="adm-filters">
      <input className="input" placeholder="Search by name or ID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Muscle group"><option value="">All muscle groups</option>{Object.entries(CATEGORY_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select className="input" value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Difficulty"><option value="">Any difficulty</option>{DIFF.map((d) => <option key={d} value={d}>{d}</option>)}</select>
      <select className="input" value={missing} onChange={(e) => setMissing(e.target.value)} aria-label="Media"><option value="">All media</option><option value="video">Missing video</option><option value="thumb">Missing thumbnail</option><option value="any">Missing any media</option></select>
    </div>
    <span className="muted">{list.length} of {ex.size} exercises</span>
    <div className="adm-cards">{list.map((e) => (
      <button key={e.id} className="glass adm-ex" onClick={() => open(e.id)}>
        <div className="adm-th">{e.posterUrl ? <img src={e.posterUrl} alt="" loading="lazy" /> : <span>{e.id}</span>}</div>
        <div className="col" style={{ gap: 2, minWidth: 0, textAlign: 'start' }}><b className="adm-name">{e.name.en}</b><span className="muted" style={{ fontSize: 12 }}>{CATEGORY_NAMES[e.category]} · {e.type === 'R' ? 'Reps' : 'Timed'}</span>
          <span style={{ fontSize: 12 }}><i style={{ color: e.videoUrl ? 'green' : 'var(--red)', fontStyle: 'normal' }}>{e.videoUrl ? '● Video' : '○ Video'}</i>{'  '}<i style={{ color: e.posterUrl ? 'green' : 'var(--red)', fontStyle: 'normal' }}>{e.posterUrl ? '● Thumb' : '○ Thumb'}</i></span></div>
      </button>))}</div>
    {!list.length && <p className="muted">Nothing matches these filters.</p>}</>
}

function MediaStatus({ go }: { go: (id: string) => void }) {
  const s = useStore(); const all = [...mergedExercises(s.remote).values()]
  const noV = all.filter((e) => !e.videoUrl), noT = all.filter((e) => !e.posterUrl)
  const row = (e: typeof all[number]) => <button key={e.id} className="glass adm-ex" onClick={() => go(e.id)}><b className="adm-name">{e.name.en}</b><span className="muted" style={{ fontSize: 12 }}>{e.id}</span></button>
  return <><h1>Media Status</h1>
    <div className="adm-grid"><div className="glass card"><span className="caps">With video</span><div className="num" style={{ fontSize: 30 }}>{all.length - noV.length} / {all.length}</div></div><div className="glass card"><span className="caps">With thumbnail</span><div className="num" style={{ fontSize: 30 }}>{all.length - noT.length} / {all.length}</div></div></div>
    <h3>Missing video ({noV.length})</h3><div className="adm-cards">{noV.map(row)}</div>
    <h3>Missing thumbnail ({noT.length})</h3><div className="adm-cards">{noT.map(row)}</div></>
}

function Bulk() {
  const s = useStore()
  const [rows, setRows] = useState<{ file: string; id: string; state: string }[]>([]); const [busy, setBusy] = useState(false)
  const run = async (files: FileList | null) => {
    if (!files?.length) return
    const ids = mergedExercises(s.remote)
    setBusy(true)
    const list = [...files].map((f) => ({ f, id: f.name.replace(/\.[^.]+$/, '').toUpperCase() }))
    setRows(list.map((x) => ({ file: x.f.name, id: x.id, state: ids.has(x.id) ? 'waiting' : 'No exercise with this ID' })))
    let remote = s.remote
    for (const [i, x] of list.entries()) {
      if (!ids.has(x.id)) continue
      const upd = (state: string) => setRows((r) => r.map((y, j) => (j === i ? { ...y, state } : y)))
      try {
        upd('uploading…'); const url = await uploadBlob(x.f, `${x.id}.${x.f.name.split('.').pop()}`, (p) => upd(`uploading ${Math.round(p * 100)}%`))
        const patch = { exercises: { [x.id]: { videoUrl: url } } }; await savePatch(remote, patch); remote = { ...remote, exercises: { ...remote.exercises, [x.id]: { ...remote.exercises[x.id], videoUrl: url } } }
        upd('done ✓')
      } catch (e) { upd(`failed: ${(e as Error).message}`) }
    }
    setBusy(false)
  }
  return <><h1>Bulk upload</h1><p className="muted" style={{ margin: 0 }}>Choose many MP4 files at once. Each file name must be the exercise ID, for example <b>C04.mp4</b> or <b>L01.mp4</b>.</p>
    <div className="glass card col"><input type="file" accept="video/*" multiple disabled={busy} onChange={(e) => { void run(e.target.files); e.target.value = '' }} /></div>
    {rows.length > 0 && <div className="glass card" style={{ padding: 8 }}><table className="tbl"><thead><tr><th>File</th><th>Exercise</th><th>Status</th></tr></thead><tbody>{rows.map((r) => <tr key={r.file}><td>{r.file}</td><td>{r.id}</td><td>{r.state}</td></tr>)}</tbody></table></div>}</>
}

function Programs() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const progs = mergedPrograms(s.remote); const ex = mergedExercises(s.remote)
  const [pid, setPid] = useState('P2'); const [day, setDay] = useState(1); const [lvl, setLvl] = useState(0); const [tab] = useState<Lang>('en')
  const p = progs.find((x) => x.id === pid)!
  const [d, setD] = useState({ title: '', blurb: '' })
  useEffect(() => setD({ title: p.title[tab] ?? '', blurb: p.blurb[tab] ?? '' }), [pid, tab, s.remote]) // eslint-disable-line react-hooks/exhaustive-deps
  const sess = generateSession(pid, Math.min(day, p.days), lvl, ex)
  const nv = (v: string) => (v.trim() ? v : null)
  return <><h1>Programs</h1>
    <div className="glass card" style={{ padding: 8, overflow: 'auto' }}><table className="tbl"><thead><tr><th>Program</th><th>Days</th><th>Access</th><th>Live</th><th>Intro video</th></tr></thead><tbody>
      {progs.filter((x) => !x.course).map((x) => <tr key={x.id} onClick={() => { setPid(x.id); setDay(1) }} style={{ cursor: 'pointer', background: pid === x.id ? 'var(--line)' : undefined }}><td>{x.title.en}</td><td>{x.days}</td><td>{x.isFree ? 'Free' : x.freeDays ? `${x.freeDays} days free` : 'Paid'}</td><td>{x.published ? 'Yes' : 'Hidden'}</td><td>{x.introVideoUrl ? '✓' : '—'}</td></tr>)}</tbody></table></div>
    <div className="glass card col"><h3>Edit {p.title.en}</h3>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <label className="row"><input type="checkbox" checked={p.isFree} onChange={(e) => save({ programs: { [p.id]: { isFree: e.target.checked } } })} /> Entirely free</label>
        <label className="row"><input type="checkbox" checked={p.published} onChange={(e) => save({ programs: { [p.id]: { published: e.target.checked } } })} /> Published</label>
        <label className="row">Free days <input className="input num" style={{ width: 90, minHeight: 44 }} type="number" min={0} max={p.days} defaultValue={p.freeDays} key={p.id + p.freeDays} onBlur={(e) => save({ programs: { [p.id]: { freeDays: Math.max(0, Math.min(p.days, Number(e.target.value))) } } })} /></label>{note}</div>
      <VideoUpload label="Program intro / tutorial video" url={p.introVideoUrl} poster={p.introPosterUrl} name={`intro-${p.id}`} onSave={async (u, po) => { await save({ programs: { [p.id]: { introVideoUrl: u, introPosterUrl: po } } }) }} onRemove={async () => { await save({ programs: { [p.id]: { introVideoUrl: null, introPosterUrl: null } } }) }} />
      <MediaPanel p={p} save={save} />
      <Field label={`Title (${tab})`}><input className="input" value={d.title} placeholder={p.title.en} onChange={(e) => setD({ ...d, title: e.target.value })} /></Field>
      <Field label={`Description (${tab})`}><textarea className="input" style={{ padding: 12, minHeight: 70 }} value={d.blurb} placeholder={p.blurb.en} onChange={(e) => setD({ ...d, blurb: e.target.value })} /></Field>
      <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={() => save({ programs: { [p.id]: { title: { [tab]: nv(d.title) }, blurb: { [tab]: nv(d.blurb) } } } })}>Save {LANG_NAMES[tab]} text</button></div>
    <h3>Preview a generated session</h3>
    <div className="row" style={{ flexWrap: 'wrap' }}>
      <input className="input num" style={{ maxWidth: 110 }} type="number" min={1} max={p.days} value={day} onChange={(e) => setDay(Number(e.target.value) || 1)} aria-label="Day" />
      <select className="input" style={{ maxWidth: 160 }} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} aria-label="Level">{LEVELS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></div>
    <div className="glass card"><b>{sess.title} · {sess.minutes} min</b><ol>{sess.items.map((i, k) => <li key={k}>{ex.get(i.exId)?.name.en} — {i.sets} × {i.reps ? `${i.reps} reps` : `${i.seconds}s`} <span className="muted">({i.kind})</span></li>)}</ol></div></>
}

type SaveFn = (patch: Record<string, unknown>) => Promise<boolean>
/** Cover image, per-day media, per-step media and Glass Skin skin-type images for one program or course. All text is built in. */
function MediaPanel({ p, save }: { p: ReturnType<typeof mergedPrograms>[number]; save: SaveFn }) {
  const [day, setDay] = useState(1); const [skin, setSkin] = useState('oily'); const [slot, setSlot] = useState('hero')
  const isSkin = p.course?.kind === 'skin'
  const slots = ['hero', 'article:hero', ...['am-clean', 'am-hydrate', 'am-moist', 'am-spf', 'pm-clean', 'pm-treat', 'pm-moist']]
  const skinKey = `${skin}:${slot}`
  return <div className="col" style={{ gap: 14 }}>
    <MediaSlot kind="image" label="Cover image (course home and cards)" url={p.coverUrl} name={`cover-${p.id}`} hint="Wide image, JPG or WebP under 5 MB." onSave={async (u) => { await save({ programs: { [p.id]: { coverUrl: u } } }) }} onRemove={async () => { await save({ programs: { [p.id]: { coverUrl: null } } }) }} />
    <div className="col"><span className="caps">Image or video for a single day</span>
      <div className="row" style={{ flexWrap: 'wrap' }}><input className="input num" style={{ maxWidth: 100 }} type="number" min={1} max={p.days} value={day} onChange={(e) => setDay(Math.min(p.days, Math.max(1, Number(e.target.value) || 1)))} aria-label="Day" /><span className="muted">Days with media: {Object.keys(p.dayMedia).sort((a, b) => +a - +b).join(', ') || 'none yet'}</span></div>
      <MediaSlot kind="video" label={`Day ${day} media`} url={p.dayMedia[String(day)]} name={`day-${p.id}-${day}`} hint="Image, GIF or short video." onSave={async (u) => { await save({ programs: { [p.id]: { dayMedia: { [String(day)]: u } } } }) }} onRemove={async () => { await save({ programs: { [p.id]: { dayMedia: { [String(day)]: null } } } }) }} /></div>
    <div className="col"><span className="caps">Media for a single step or move (key, e.g. day-3-step-2)</span>
      <StepKeyEditor p={p} save={save} /></div>
    {isSkin && <div className="col"><span className="caps">Skin type images (Glass Skin lab)</span>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <select className="input" style={{ maxWidth: 170 }} value={skin} onChange={(e) => setSkin(e.target.value)} aria-label="Skin type">{['oily', 'dry', 'combination', 'sensitive', 'normal'].map((k) => <option key={k}>{k}</option>)}</select>
        <select className="input" style={{ maxWidth: 190 }} value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="Slot">{slots.map((k) => <option key={k}>{k}</option>)}</select></div>
      <MediaSlot kind="image" label={`${skin} / ${slot}`} url={p.skinMedia[skinKey]} name={`skin-${p.id}-${skin}-${slot}`} hint="Photo for this skin type and step." onSave={async (u) => { await save({ programs: { [p.id]: { skinMedia: { [skinKey]: u } } } }) }} onRemove={async () => { await save({ programs: { [p.id]: { skinMedia: { [skinKey]: null } } } }) }} />
      <span className="muted">Filled slots: {Object.keys(p.skinMedia).join(', ') || 'none yet'}</span></div>}
  </div>
}
function StepKeyEditor({ p, save }: { p: ReturnType<typeof mergedPrograms>[number]; save: SaveFn }) {
  const [k, setK] = useState('day-1-step-1')
  const key = k.trim()
  return <div className="col" style={{ gap: 8 }}><input className="input" value={k} onChange={(e) => setK(e.target.value)} aria-label="Step key" />
    <MediaSlot kind="video" label={`Step media: ${key || '(enter key)'}`} url={key ? p.stepMedia[key] : undefined} name={`step-${p.id}-${key}`} hint="Image, GIF or short video." onSave={async (u) => { if (key) await save({ programs: { [p.id]: { stepMedia: { [key]: u } } } }) }} onRemove={async () => { if (key) await save({ programs: { [p.id]: { stepMedia: { [key]: null } } } }) }} />
    <span className="muted">Filled: {Object.keys(p.stepMedia).join(', ') || 'none yet'}</span></div>
}

const COURSE_NAMES = (r: ReturnType<typeof mergedPrograms>) => r.filter((p) => p.course)
function Courses() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const list = COURSE_NAMES(mergedPrograms(s.remote))
  const [id, setId] = useState('K1'); const [, setDay] = useState(1); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const p = list.find((x) => x.id === id) ?? list[0]
  const put = async (file: File | undefined, patch: (url: string) => Record<string, unknown>) => {
    if (!file) return
    setErr(''); setBusy(true)
    try { const url = await uploadBlob(file, `${p.id}-${Date.now()}.${file.name.split('.').pop() || 'mp4'}`); await save(patch(url)) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const [nc, setNc] = useState({ title: '', blurb: '', price: '9.99', days: '30', tagline: '', a: '#3d7bff', b: '#c77be0' }); const [creating, setCreating] = useState(false); const [cErr, setCErr] = useState('')
  const create = async () => {
    setCErr(''); setCreating(true)
    try {
      const c = await adminCreateCourse({ data: { title: nc.title, blurb: nc.blurb, price: Number(nc.price), days: Number(nc.days), tagline: nc.tagline, art: [nc.a, nc.b] } })
      applyRemote(await getSite()); setId(c.id); setNc({ ...nc, title: '', blurb: '', tagline: '' })
    } catch (e) { setCErr((e as Error).message) } finally { setCreating(false) }
  }
  const remove = async () => { if (!confirm(`Remove ${p.title.en} from the app? Customers who bought it keep their purchase in Whop.`)) return; await adminDeleteCourse({ data: { id: p.id } }); applyRemote(await getSite()); setId('K1') }
  return <><h1>Courses</h1>
    <div className="glass card col"><h3>Add a course</h3><p className="muted" style={{ margin: 0 }}>This creates a real product in Whop with a one-time price, and lists it in the app.</p>
      <div className="grid2"><Field label="Title"><input className="input" value={nc.title} onChange={(e) => setNc({ ...nc, title: e.target.value })} placeholder="e.g. 21-Day Mobility" /></Field><Field label="Tagline (on the card)"><input className="input" value={nc.tagline} onChange={(e) => setNc({ ...nc, tagline: e.target.value })} placeholder="21 days · mobility" /></Field></div>
      <Field label="Description"><textarea className="input" style={{ padding: 12, minHeight: 60 }} value={nc.blurb} onChange={(e) => setNc({ ...nc, blurb: e.target.value })} /></Field>
      <div className="row" style={{ flexWrap: 'wrap' }}><Field label="Price (USD)"><input className="input num" style={{ width: 120 }} type="number" min={1} step="0.01" value={nc.price} onChange={(e) => setNc({ ...nc, price: e.target.value })} /></Field><Field label="Days"><input className="input num" style={{ width: 100 }} type="number" min={1} max={365} value={nc.days} onChange={(e) => setNc({ ...nc, days: e.target.value })} /></Field>
        <Field label="Colour A"><input type="color" value={nc.a} onChange={(e) => setNc({ ...nc, a: e.target.value })} style={{ width: 64, height: 48 }} /></Field><Field label="Colour B"><input type="color" value={nc.b} onChange={(e) => setNc({ ...nc, b: e.target.value })} style={{ width: 64, height: 48 }} /></Field></div>
      <div className="row"><button className="btn primary" disabled={creating || !nc.title.trim()} onClick={create}>{creating ? 'Creating…' : 'Create course'}</button>{cErr && <span role="alert" style={{ color: 'var(--red)' }}>{cErr}</span>}</div></div>
    <p className="muted" style={{ margin: 0 }}>Each course is sold on its own and unlocks after purchase. Add a background (image, GIF or short video) for its card and detail page. Glass Skin days can each carry their own photo or video.</p>
    <div className="glass card" style={{ padding: 8 }}><table className="tbl"><thead><tr><th>Course</th><th>Live</th><th>Background</th></tr></thead><tbody>
      {list.map((x) => <tr key={x.id} onClick={() => { setId(x.id); setDay(1) }} style={{ cursor: 'pointer', background: p.id === x.id ? 'var(--line)' : undefined }}><td>{x.title.en}</td><td>{x.published ? 'Yes' : 'Hidden'}</td><td>{x.coverUrl ? '✓' : '—'}</td></tr>)}</tbody></table></div>
    <div className="glass card col"><h3>{p.title.en}</h3>
      <div className="row" style={{ flexWrap: 'wrap' }}><label className="row"><input type="checkbox" checked={p.published} onChange={(e) => save({ programs: { [p.id]: { published: e.target.checked } } })} /> Published</label>
        <span className="muted">${p.course?.price.toFixed(2)} · {p.days} days · plan {p.course?.planId}</span>{p.id.startsWith('X') && <button className="btn" style={{ minHeight: 40 }} onClick={remove}>Delete course</button>}</div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ width: 160, height: 100, borderRadius: 16, overflow: 'hidden', background: 'var(--line)', flex: 'none' }}>{p.coverUrl ? <Media url={p.coverUrl} className="hero-media" /> : <span className="muted" style={{ display: 'grid', placeItems: 'center', height: '100%', fontSize: 12 }}>Default art</span>}</div>
        <div className="col" style={{ gap: 8 }}><span className="caps">Card and page background</span>
          <label className="btn" style={{ minHeight: 44 }}>{busy ? 'Uploading…' : 'Upload image, GIF or video'}<input type="file" accept="image/*,video/*" hidden disabled={busy} onChange={(e) => { void put(e.target.files?.[0], (url) => ({ programs: { [p.id]: { coverUrl: url } } })); e.target.value = '' }} /></label>
          {p.coverUrl && <button className="btn" style={{ minHeight: 40 }} onClick={() => save({ programs: { [p.id]: { coverUrl: null } } })}>Remove background</button>}</div></div>
      <VideoUpload label="Course intro / tutorial video" url={p.introVideoUrl} poster={p.introPosterUrl} name={`intro-${p.id}`} onSave={async (u, po) => { await save({ programs: { [p.id]: { introVideoUrl: u, introPosterUrl: po } } }) }} onRemove={async () => { await save({ programs: { [p.id]: { introVideoUrl: null, introPosterUrl: null } } }) }} />
      <MediaPanel p={p} save={save} />
      {note}{err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}</div></>
}

function Quicks() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const qs = mergedQuicks(s.remote); const ex = mergedExercises(s.remote)
  const [id, setId] = useState('Q1'); const q = qs.find((x) => x.id === id)!
  return <><h1>Quick Workouts</h1>
    <div className="glass card" style={{ padding: 8 }}><table className="tbl"><thead><tr><th>Title</th><th>Min</th><th>Access</th><th>Live</th><th>Video</th></tr></thead><tbody>
      {qs.map((x) => <tr key={x.id} onClick={() => setId(x.id)} style={{ cursor: 'pointer', background: id === x.id ? 'var(--line)' : undefined }}><td>{x.title.en}</td><td>{x.minutes}</td><td>{x.isFree ? 'Free' : 'Paid'}</td><td>{x.published ? 'Yes' : 'Hidden'}</td><td>{x.videoUrl ? '✓' : '—'}</td></tr>)}</tbody></table></div>
    <div className="glass card col"><h3>{q.title.en}</h3><span className="muted">{q.exercises.map((e) => ex.get(e)?.name.en).join(' · ')}</span>
      <div className="row" style={{ flexWrap: 'wrap' }}><label className="row"><input type="checkbox" checked={q.isFree} onChange={(e) => save({ quicks: { [q.id]: { isFree: e.target.checked } } })} /> Free</label>
        <label className="row"><input type="checkbox" checked={q.published} onChange={(e) => save({ quicks: { [q.id]: { published: e.target.checked } } })} /> Published</label>{note}</div>
      <VideoUpload label="Tutorial video for this workout" url={q.videoUrl} poster={q.posterUrl} name={`quick-${q.id}`} onSave={async (u, p) => { await save({ quicks: { [q.id]: { videoUrl: u, posterUrl: p } } }) }} onRemove={async () => { await save({ quicks: { [q.id]: { videoUrl: null, posterUrl: null } } }) }} /></div></>
}

function Levels() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const [c, setC] = useState(s.xpConfig); useEffect(() => setC(s.xpConfig), [s.xpConfig])
  const num = (k: 'base' | 'perMinute' | 'cap' | 'missPenalty' | 'comeback') => <Field key={k} label={{ base: 'Base XP per session', perMinute: 'XP per active minute', cap: 'Session XP cap', missPenalty: 'Missed day penalty', comeback: 'Comeback bonus' }[k]}><input className="input num" type="number" value={c[k]} onChange={(e) => setC({ ...c, [k]: Number(e.target.value) })} /></Field>
  return <><h1>Levels and XP</h1>
    <RankEditor />
    <OptionImages />
    <div className="glass card col"><span className="caps">Level thresholds</span><div className="grid2" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>{LEVELS.map((l, i) => <Field key={l} label={l}><input className="input num" type="number" disabled={i === 0} value={c.thresholds[i]} onChange={(e) => setC({ ...c, thresholds: c.thresholds.map((t, j) => (j === i ? Number(e.target.value) : t)) })} /></Field>)}</div></div>
    <div className="glass card grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>{(['base', 'perMinute', 'cap', 'missPenalty', 'comeback'] as const).map(num)}
      <Field label="Streak bonus per full week (%)"><input className="input num" type="number" value={Math.round(c.streakBonusPerWeek * 100)} onChange={(e) => setC({ ...c, streakBonusPerWeek: Number(e.target.value) / 100 })} /></Field>
      <Field label="Streak bonus max (%)"><input className="input num" type="number" value={Math.round(c.streakBonusMax * 100)} onChange={(e) => setC({ ...c, streakBonusMax: Number(e.target.value) / 100 })} /></Field></div>
    <div className="row"><button className="btn primary" onClick={() => save({ settings: { xpConfig: c } })}>Save XP rules</button>
      <button className="btn" onClick={() => confirm('Reset XP rules to defaults?') && save({ settings: { xpConfig: DEFAULT_XP } })}>Reset to defaults</button>{note}</div></>
}

function Users() {
  const { d, err, load } = useUsers()
  return <><div className="row between"><h1>Users</h1><button className="btn" onClick={load}>Refresh</button></div>
    {err && <div role="alert" className="glass card">{err}</div>}
    <div className="glass card" style={{ padding: 8, overflow: 'auto' }}><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Level</th><th>XP</th><th>Streak</th><th>Workouts</th><th>Last active</th></tr></thead><tbody>
      {d?.rows.map((u) => <tr key={u.id}><td>{u.name || '—'}</td><td>{u.email || '—'}</td><td>{LEVELS[u.level]}</td><td>{u.xp}</td><td>{u.streak}</td><td>{u.workouts}</td><td>{u.lastActive || '—'}</td></tr>)}</tbody></table>
      {d && !d.rows.length && <p className="muted" style={{ padding: 16 }}>No signed-in users yet. Progress syncs here once someone signs in with Whop.</p>}</div>
    <p className="muted">Pro access comes from Whop memberships. To grant, refund or cancel, manage the member in your Whop dashboard.</p></>
}

function Branding() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const [d, setD] = useState({ appName: st.appName ?? '', welcomeTitle: st.welcomeTitle ?? '', welcomeText: st.welcomeText ?? '', supportEmail: st.supportEmail ?? '', privacyUrl: st.privacyUrl ?? '', termsUrl: st.termsUrl ?? '', accent: st.accent ?? '#e5362f', accent2: st.accent2 ?? '#ffb347' })
  const [err, setErr] = useState('')
  const nv = (v: string) => (v.trim() ? v.trim() : null)
  const f = (k: keyof typeof d, label: string, ph = '') => <Field label={label}><input className="input" value={d[k]} placeholder={ph} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></Field>
  const logo = async (file?: File) => { if (!file) return; setErr(''); try { const url = await uploadBlob(file, `logo-${Date.now()}.${file.name.split('.').pop()}`); await save({ settings: { logoUrl: url } }) } catch (e) { setErr((e as Error).message) } }
  return <><h1>Branding and Settings</h1>
    <div className="glass card col"><h3>Look and wording</h3>
      <div className="row">{st.logoUrl ? <img src={st.logoUrl} alt="Logo" width={64} height={64} style={{ borderRadius: 16, objectFit: 'cover' }} /> : <span className="muted">No logo</span>}
        <label className="btn" style={{ minHeight: 44 }}>Upload logo<input type="file" accept="image/*" hidden onChange={(e) => void logo(e.target.files?.[0])} /></label>
        {st.logoUrl && <button className="btn" style={{ minHeight: 44 }} onClick={() => save({ settings: { logoUrl: null } })}>Remove</button>}{err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}</div>
      {f('appName', 'App name', 'PULAD BODY')}{f('welcomeTitle', 'Welcome headline', "Hey. Glad you're here.")}{f('welcomeText', 'Welcome line', 'No equipment, no excuses, no judgment.')}
      <div className="row"><Field label="Accent (red)"><input type="color" value={d.accent} onChange={(e) => setD({ ...d, accent: e.target.value })} style={{ width: 80, height: 48 }} /></Field><Field label="Accent 2 (amber)"><input type="color" value={d.accent2} onChange={(e) => setD({ ...d, accent2: e.target.value })} style={{ width: 80, height: 48 }} /></Field>
        <button className="btn" onClick={() => { setD({ ...d, accent: '#e5362f', accent2: '#ffb347' }); void save({ settings: { accent: null, accent2: null } }) }}>Reset colors</button></div></div>
    <ThemeCard />
    <HomeLook />
    <AppMedia />
    <div className="glass card col"><h3>Support and legal</h3>{f('supportEmail', 'Support email')}{f('privacyUrl', 'Privacy policy link', 'https://')}{f('termsUrl', 'Terms link', 'https://')}</div>
    <div className="row"><button className="btn primary" onClick={() => save({ settings: { appName: nv(d.appName), welcomeTitle: nv(d.welcomeTitle), welcomeText: nv(d.welcomeText), supportEmail: nv(d.supportEmail), privacyUrl: nv(d.privacyUrl), termsUrl: nv(d.termsUrl), accent: d.accent === '#e5362f' ? null : d.accent, accent2: d.accent2 === '#ffb347' ? null : d.accent2 } })}>Save settings</button>{note}</div></>
}

function AppMedia() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const img = (key: 'homeLogo' | 'workoutHero' | 'profileCover' | 'loginBg', label: string, hint: string, square = false) => (
    <MediaSlot key={key} kind="image" label={label} url={st[key]} name={key} hint={hint} square={square}
      onSave={async (u) => { await save({ settings: { [key]: u } }) }} onRemove={async () => { await save({ settings: { [key]: null } }) }} />)
  const snd = (key: 'musicUrl' | 'timerSoundUrl' | 'restEndSoundUrl', label: string, hint: string) => (
    <MediaSlot key={key} kind="audio" label={label} url={st[key]} name={key} hint={hint}
      onSave={async (u) => { await save({ settings: { [key]: u } }) }} onRemove={async () => { await save({ settings: { [key]: null } }) }} />)
  return <>
    <div className="glass card col"><h3>Images</h3>
      {img('homeLogo', 'Home logo (replaces the PB circle)', 'Square PNG or WebP, at least 128×128.', true)}
      {img('workoutHero', 'Workout page picture', 'Shown at the top of every workout page. Tall or square, bright background works best.')}
      {img('loginBg', 'Login page background', 'Tall picture (portrait). A glass login card sits on top of it.')}
      {img('profileCover', 'Profile cover picture', 'Wide picture behind the profile avatar.')}</div>
    <div className="glass card col"><h3>App background image</h3>
      <MediaSlot kind="image" label="Background" url={st.appBg} name="appBg" hint="Any picture, up to 5 MB. It is shrunk to 1600 px before it is stored. Without one, the navy background is used." prep={(f) => downscale(f, 1600)}
        onSave={async (u) => { await save({ settings: { appBg: u, appBgOn: true } }) }} onRemove={async () => { await save({ settings: { appBg: null } }) }} />
      <label className="row"><input type="checkbox" checked={st.appBgOn !== false} onChange={(e) => save({ settings: { appBgOn: e.target.checked } })} /> Show the background image</label>
      <Field label={`Dark overlay (${Math.round((st.appBgDim ?? 0.55) * 100)}%) keeps text readable`}><input type="range" min={20} max={90} defaultValue={Math.round((st.appBgDim ?? 0.55) * 100)} onPointerUp={(e) => save({ settings: { appBgDim: Number((e.target as HTMLInputElement).value) / 100 } })} onKeyUp={(e) => save({ settings: { appBgDim: Number((e.target as HTMLInputElement).value) / 100 } })} /></Field>
      <Field label="Focus"><select className="input" value={st.appBgFocus ?? 'center'} onChange={(e) => save({ settings: { appBgFocus: e.target.value } })}>{['center', 'top', 'bottom', 'left', 'right'].map((x) => <option key={x}>{x}</option>)}</select></Field>
      <span className="muted" style={{ fontSize: 12 }}>Not shown on the workout player or on article pages.</span></div>
    <div className="glass card col"><h3>Workout sound</h3>
      {snd('musicUrl', 'Workout music', 'Plays on a loop during workouts. Users can mute it from the player.')}
      <label className="row" style={{ flexWrap: 'wrap' }}><input type="checkbox" checked={st.musicOn !== false} onChange={(e) => save({ settings: { musicOn: e.target.checked } })} /> Music starts on when a workout begins</label>
      <Field label={`Music volume (${Math.round((st.musicVolume ?? 0.5) * 100)}%)`}><input type="range" min={0} max={100} defaultValue={Math.round((st.musicVolume ?? 0.5) * 100)} onPointerUp={(e) => save({ settings: { musicVolume: Number((e.target as HTMLInputElement).value) / 100 } })} onKeyUp={(e) => save({ settings: { musicVolume: Number((e.target as HTMLInputElement).value) / 100 } })} /></Field>
      {snd('timerSoundUrl', 'Timer sound', 'Plays each second of the last 5 seconds. Leave empty for the built-in tick.')}
      {snd('restEndSoundUrl', 'Rest-over sound', 'Plays when the final countdown second hits. Leave empty for the built-in beep.')}
      <Field label={`Workout guide volume (${Math.round((st.guideVolume ?? 1) * 100)}%)`}><input type="range" min={0} max={100} defaultValue={Math.round((st.guideVolume ?? 1) * 100)} onPointerUp={(e) => save({ settings: { guideVolume: Number((e.target as HTMLInputElement).value) / 100 } })} onKeyUp={(e) => save({ settings: { guideVolume: Number((e.target as HTMLInputElement).value) / 100 } })} /></Field>
      <span className="muted" style={{ fontSize: 12 }}>Guide volume sets how loud the timer and rest-over cues are.</span>{note}</div>
  </>
}

function ThemeCard() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const [d, setD] = useState({ bgLight: st.bgLight ?? '#ffffff', bgLight2: st.bgLight2 ?? '#e9eaea', bgDark: st.bgDark ?? '#0a0a0b', bgDark2: st.bgDark2 ?? '#161618', radius: st.radius ?? 26, coursesTitle: st.coursesTitle ?? '', quickTitle: st.quickTitle ?? '' })
  const color = (k: 'bgLight' | 'bgLight2' | 'bgDark' | 'bgDark2', label: string) => <Field key={k} label={label}><input type="color" value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} style={{ width: 80, height: 48 }} /></Field>
  const nv = (v: string) => (v.trim() ? v.trim() : null)
  return <div className="glass card col"><h3>Theme and layout</h3>
    <div className="row" style={{ flexWrap: 'wrap' }}>{color('bgLight', 'Day background top')}{color('bgLight2', 'Day background bottom')}{color('bgDark', 'Night background top')}{color('bgDark2', 'Night background bottom')}</div>
    <Field label={`Card roundness (${d.radius}px)`}><input type="range" min={8} max={40} value={d.radius} onChange={(e) => setD({ ...d, radius: Number(e.target.value) })} /></Field>
    <div className="grid2"><Field label="Home: courses title"><input className="input" value={d.coursesTitle} placeholder="Courses" onChange={(e) => setD({ ...d, coursesTitle: e.target.value })} /></Field><Field label="Home: quick workouts title"><input className="input" value={d.quickTitle} placeholder="Quick workouts" onChange={(e) => setD({ ...d, quickTitle: e.target.value })} /></Field></div>
    <label className="row"><input type="checkbox" checked={st.showCourses !== false} onChange={(e) => save({ settings: { showCourses: e.target.checked } })} /> Show the courses carousel on Home</label>
    <label className="row"><input type="checkbox" checked={st.showQuick !== false} onChange={(e) => save({ settings: { showQuick: e.target.checked } })} /> Show quick workouts on Home</label>
    <div className="row"><button className="btn primary" onClick={() => save({ settings: { bgLight: d.bgLight === '#ffffff' ? null : d.bgLight, bgLight2: d.bgLight2 === '#e9eaea' ? null : d.bgLight2, bgDark: d.bgDark === '#0a0a0b' ? null : d.bgDark, bgDark2: d.bgDark2 === '#161618' ? null : d.bgDark2, radius: d.radius === 26 ? null : d.radius, coursesTitle: nv(d.coursesTitle), quickTitle: nv(d.quickTitle) } })}>Save theme</button>
      <button className="btn" onClick={() => { setD({ bgLight: '#ffffff', bgLight2: '#e9eaea', bgDark: '#0a0a0b', bgDark2: '#161618', radius: 26, coursesTitle: '', quickTitle: '' }); void save({ settings: { bgLight: null, bgLight2: null, bgDark: null, bgDark2: null, radius: null, coursesTitle: null, quickTitle: null } }) }}>Reset</button>{note}</div></div>
}

function Messages() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const [t, setT] = useState(st.banner ?? '')
  return <><h1>Messages</h1><div className="glass card col"><span className="caps">Banner at the top of Home</span>
    <input className="input" value={t} onChange={(e) => setT(e.target.value)} placeholder="e.g. New program drops Friday" />
    <label className="row"><input type="checkbox" checked={!!st.bannerOn} onChange={(e) => save({ settings: { bannerOn: e.target.checked } })} /> Show the banner</label>
    <div className="row"><button className="btn primary" onClick={() => save({ settings: { banner: nv(t) } })}>Save banner</button>{note}</div></div>
    <p className="muted">Push notifications aren't available yet. The banner reaches everyone the next time they open the app.</p></>
}
const nv = (v: string) => (v.trim() ? v : null)

function Gate({ failed, onDone }: { failed?: boolean; onDone: () => void }) {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(failed ? "Couldn't reach the server. Try again." : ''); const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true); setErr('')
    try { const r = await adminLogin({ data: { password: pw } }); if (r.ok) onDone(); else setErr('Wrong password.') } catch { setErr("Couldn't reach the server. Try again.") } finally { setBusy(false) }
  }
  return (
    <form style={{ maxWidth: 380, margin: '16vh auto', padding: 24 }} className="glass card col" onSubmit={(e) => { e.preventDefault(); void go() }}>
      <h2>Admin</h2>
      <p className="muted" style={{ margin: 0 }}>Enter the admin password to manage the app.</p>
      <input className="input" type="password" autoComplete="current-password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      {err && <span role="alert" style={{ color: 'var(--red)', fontSize: 14 }}>{err}</span>}
      <button className="btn primary block" disabled={!pw || busy} type="submit">{busy ? 'Checking…' : 'Sign in'}</button>
      <a className="btn block" href="/">Back to the app</a>
    </form>
  )
}

function HomeLook() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const pick = async (file?: File) => { if (!file) return; setErr(''); setBusy(true); try { const url = await uploadBlob(file, `home-bg-${Date.now()}.${file.name.split('.').pop()}`); await save({ settings: { homeBg: url } }) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) } }
  return <div className="glass card col"><h3>Home screen background</h3>
    <p className="muted" style={{ margin: 0 }}>A picture that fills the top of the Home page and fades into the background.</p>
    <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
      {st.homeBg ? <img src={st.homeBg} alt="" width={96} height={64} style={{ borderRadius: 12, objectFit: 'cover' }} /> : <span className="muted">None</span>}
      <label className="btn" style={{ minHeight: 44 }}>{busy ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} /></label>
      {st.homeBg && <button className="btn" onClick={() => save({ settings: { homeBg: null } })}>Remove</button>}
    </div>
    <Field label={`Dim the picture (${Math.round((st.homeBgDim ?? 0.3) * 100)}%)`}><input type="range" min={0} max={80} value={Math.round((st.homeBgDim ?? 0.3) * 100)} onChange={(e) => void save({ settings: { homeBgDim: Number(e.target.value) / 100 } })} /></Field>
    <label className="row"><input type="checkbox" checked={st.particles !== false} onChange={(e) => save({ settings: { particles: e.target.checked } })} /> Show the soft floating lights in the background</label>
    {err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}{note}</div>
}

function RankEditor() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const st = s.remote.settings
  const imgs = st.rankImgs ?? {}
  const base = ranks(undefined, s.xpConfig.thresholds)
  const [cfg, setCfg] = useState<Record<string, { name?: string; color?: string; desc?: string; perks?: string }>>(st.rankCfg ?? {})
  const [err, setErr] = useState(''); const [busy, setBusy] = useState('')
  const put = async (i: number, url: string | null) => { const next = { ...imgs }; if (url) next[String(i)] = url; else delete next[String(i)]; await save({ settings: { rankImgs: Object.keys(next).length ? next : null } }) }
  const pick = async (i: number, file?: File) => {
    if (!file) return; setErr(''); setBusy(String(i))
    try { await put(i, await uploadBlob(file, `rank-${i}-${Date.now()}.${file.name.split('.').pop()}`)) } catch (e) { setErr((e as Error).message) } finally { setBusy('') }
  }
  const set = (i: number, k: 'name' | 'color' | 'desc' | 'perks', v: string) => setCfg((c) => ({ ...c, [String(i)]: { ...c[String(i)], [k]: v } }))
  return <div className="glass card col"><h3>Ranks</h3>
    <p className="muted" style={{ margin: 0 }}>Change each rank's picture (png, gif or jpg), name, color, description and perks. Leave a field empty to keep the default.</p>
    {base.map((b) => { const c = cfg[String(b.i)] ?? {}; return <div key={b.i} className="col" style={{ gap: 8, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
      <div className="row" style={{ gap: 12 }}>
        {imgs[String(b.i)] ? <img src={imgs[String(b.i)]} alt="" width={56} height={56} style={{ borderRadius: 12, objectFit: 'contain' }} /> : <span style={{ fontSize: 40 }}>{b.emoji}</span>}
        <b style={{ flex: 1 }}>Rank {b.i + 1}: {c.name || b.name}</b>
        <label className="btn" style={{ minHeight: 40 }}>{busy === String(b.i) ? 'Uploading…' : 'Picture'}<input type="file" accept="image/png,image/gif,image/jpeg,image/webp" hidden onChange={(e) => void pick(b.i, e.target.files?.[0])} /></label>
        {imgs[String(b.i)] && <button className="btn" style={{ minHeight: 40 }} onClick={() => void put(b.i, null)}>Remove</button>}
      </div>
      <div className="grid2"><Field label="Name"><input className="input" value={c.name ?? ''} placeholder={b.name} onChange={(e) => set(b.i, 'name', e.target.value)} /></Field>
        <Field label="Color"><input type="color" value={c.color ?? b.color} onChange={(e) => set(b.i, 'color', e.target.value)} style={{ width: 72, height: 44 }} /></Field></div>
      <Field label="How to reach it"><input className="input" value={c.desc ?? ''} placeholder={b.desc} onChange={(e) => set(b.i, 'desc', e.target.value)} /></Field>
      <Field label="Perks (one per line)"><textarea className="input" rows={3} value={c.perks ?? ''} placeholder={b.perks.join('\n')} onChange={(e) => set(b.i, 'perks', e.target.value)} style={{ paddingTop: 10 }} /></Field>
    </div> })}
    <div className="row"><button className="btn primary" onClick={() => save({ settings: { rankCfg: Object.keys(cfg).length ? cfg : null } })}>Save rank text and colors</button>{note}</div>
    {err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}</div>
}

function OptionImages() {
  const s = useStore(); const { save, note } = useSaver(s.remote); const imgs = s.remote.settings.optImgs ?? {}
  const [err, setErr] = useState(''); const [busy, setBusy] = useState('')
  const groups: [string, string, { k: string; label: string }[]][] = [['goal', 'Goal', GOALS], ['equip', 'Equipment', EQUIP], ['focus', 'Focus', FOCUS]]
  const put = async (key: string, url: string | null) => { const next = { ...imgs }; if (url) next[key] = url; else delete next[key]; await save({ settings: { optImgs: Object.keys(next).length ? next : null } }) }
  const pick = async (key: string, file?: File) => {
    if (!file) return; setErr(''); setBusy(key)
    try { await put(key, await uploadBlob(file, `opt-${key.replace(':', '-')}-${Date.now()}.${file.name.split('.').pop()}`)) } catch (e) { setErr((e as Error).message) } finally { setBusy('') }
  }
  return <div className="glass card col"><h3>Build My Plan option images</h3>
    <p className="muted" style={{ margin: 0 }}>Each option in the plan builder is a square tile. Upload a picture to use as its background.</p>
    {groups.flatMap(([g, name, list]) => list.map((o) => { const key = `${g}:${o.k}`; return <div key={key} className="row between" style={{ gap: 12 }}>
      <div style={{ flex: 1 }}><b>{o.label}</b><div className="muted" style={{ fontSize: 13 }}>{name}</div></div>
      {imgs[key] ? <img src={imgs[key]} alt="" width={48} height={48} style={{ borderRadius: 12, objectFit: 'cover' }} /> : <span className="muted">None</span>}
      <label className="btn" style={{ minHeight: 44 }}>{busy === key ? 'Uploading…' : 'Upload'}<input type="file" accept="image/*" hidden onChange={(e) => void pick(key, e.target.files?.[0])} /></label>
      {imgs[key] && <button className="btn" style={{ minHeight: 44 }} onClick={() => void put(key, null)}>Remove</button>}
    </div> }))}
    {err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}{note}</div>
}
