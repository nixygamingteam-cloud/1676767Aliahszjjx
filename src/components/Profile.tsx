import { useEffect, useState } from 'react'
import { generateSession } from '../lib/engine'
import { enableNotifications } from '../lib/notify'
import { clearDownloads, downloadVideos, storageMb } from '../lib/offline'
import { ranks } from '../lib/ranks'
import { getExercises, resetAll, setState, useStore } from '../lib/store'
import { mergedPrograms } from '../lib/remote'
import { PageHeader } from './Header'
import { IconBell, IconChart, IconChevron, IconCrown, IconDownload, IconEdit, IconGear, IconHelp, IconTarget, IconTrophy, LevelIcon } from './icons'
import { AuthButtons, BackBtn, Sheet, useNav } from './ui'
import { Segmented } from './widgets'

/** Centre-crops any picture to a 1:1 JPEG of 320px. */
async function squarePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = url })
    const side = Math.min(img.naturalWidth, img.naturalHeight); const c = document.createElement('canvas'); c.width = c.height = 320
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 320, 320)
    return c.toDataURL('image/jpeg', 0.85)
  } finally { URL.revokeObjectURL(url) }
}

export function Avatar({ size = 72 }: { size?: number }) {
  const s = useStore()
  const R = ranks(s.remote.settings, s.xpConfig.thresholds)[Math.min(s.level, 5)]
  return (
    <span className="avatar" data-lv={Math.min(s.level, 5)} style={{ width: size, height: size, ['--rk' as string]: R.color }}>
      {s.avatarUrl ? <img className="avatar-in" src={s.avatarUrl} alt="" style={{ objectFit: 'cover', width: '100%', height: '100%', borderRadius: '50%' }} /> : <span className="avatar-in" style={{ fontSize: size * 0.4 }}>{(s.name || 'P').slice(0, 1).toUpperCase()}</span>}
      <span className="avatar-badge"><LevelIcon level={s.level} size={Math.round(size * 0.34)} /></span>
    </span>
  )
}

export function Profile() {
  const s = useStore(); const nav = useNav()
  const R = ranks(s.remote.settings, s.xpConfig.thresholds)
  const cur = R[Math.min(s.level, 5)]
  const cover = s.remote.settings.profileCover
  const [edit, setEdit] = useState(false); const [nm, setNm] = useState(s.name); const [photo, setPhoto] = useState(s.avatarUrl); const [photoErr, setPhotoErr] = useState('')
  const rowsList: { icon: React.ReactNode; label: string; hint?: string; on: () => void }[] = [
    { icon: <IconEdit />, label: 'Edit profile', hint: s.name || undefined, on: () => { setNm(s.name); setPhoto(s.avatarUrl); setPhotoErr(''); setEdit(true) } },
    { icon: <IconGear />, label: 'Settings', on: () => nav.go({ n: 'settings' }) },
    { icon: <IconChart />, label: 'My statistics', hint: `${s.workouts.length} workouts`, on: () => nav.tab('progress') },
    { icon: <IconTarget />, label: 'My plans', hint: `${s.plans.length} saved`, on: () => nav.go({ n: 'today' }) },
    { icon: <IconTrophy />, label: 'My rank', hint: `${cur.name} · ${s.xp} XP`, on: () => nav.tab('rank') },
    { icon: <IconCrown />, label: s.isPremium ? 'Pro member' : 'Get Pro', hint: s.isPremium ? 'Active' : 'More plans, offline', on: () => nav.go({ n: 'upgrade' }) },
  ]
  return (
    <>
      <div className="screen pf-screen">
        <div className="pf-cover" style={cover ? { backgroundImage: `url("${cover.replace(/"/g, '%22')}")` } : undefined}>
          <svg className="pf-wave" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden><path d="M0 60V28C60 4 110 4 170 24s120 26 230 -6V60z" /></svg>
        </div>
        <div className="pf-avatar"><Avatar size={104} /></div>
        <div className="col stagger" style={{ gap: 12, alignItems: 'stretch', marginTop: 8 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="pf-name">{s.name || 'You'}</div>
            <button className="rank-chip" style={{ color: cur.color, borderColor: `${cur.color}55` }} onClick={() => nav.tab('rank')}>{s.isPremium ? 'PRO · ' : ''}{cur.name}</button>
          </div>
          <div className="col" style={{ gap: 8, marginTop: 6 }}>
            {rowsList.map((r) => (
              <button key={r.label} className="glass pf-row" onClick={r.on}>
                <i className="pf-ico">{r.icon}</i><span className="pf-lbl">{r.label}{r.hint && <small className="muted">{r.hint}</small>}</span><IconChevron />
              </button>))}
            <div className="glass pf-row"><i className="pf-ico"><IconBell /></i><span className="pf-lbl">Notifications<small className="muted">Up to 3 nudges a day</small></span>
              <input type="checkbox" className="switch" aria-label="Reminders" checked={s.reminders} onChange={(e) => { if (e.target.checked) void enableNotifications(); else setState({ reminders: false }) }} /></div>
            {s.remote.settings.supportEmail && <a className="glass pf-row" href={`mailto:${s.remote.settings.supportEmail}`}><i className="pf-ico"><IconHelp /></i><span className="pf-lbl">Help</span><IconChevron /></a>}
          </div>
        </div>
      </div>
      {edit && <Sheet label="Edit profile" onClose={() => setEdit(false)}><h3>Edit profile</h3>
        <div className="col" style={{ alignItems: 'center', gap: 10 }}>
          <span className="avatar" style={{ width: 112, height: 112 }}>{photo ? <img src={photo} alt="Your photo" style={{ objectFit: 'cover', width: '100%', height: '100%', borderRadius: '50%' }} /> : <span className="avatar-in" style={{ fontSize: 44 }}>{(nm || 'P').slice(0, 1).toUpperCase()}</span>}</span>
          <div className="row" style={{ gap: 8 }}><label className="btn sm">Choose photo<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setPhotoErr(''); try { setPhoto(await squarePhoto(f)) } catch { setPhotoErr('That picture could not be read. Try another one.') } }} /></label>{photo && <button className="btn sm" onClick={() => setPhoto('')}>Remove</button>}</div>
          <span className="muted" style={{ fontSize: 12 }}>Your photo is cropped to a square (1:1).</span>{photoErr && <span role="alert" style={{ color: 'var(--c-danger)', fontSize: 13 }}>{photoErr}</span>}
        </div>
        <label className="col" style={{ gap: 6 }}><span className="caps">Name</span><input className="input" value={nm} autoComplete="given-name" onChange={(e) => setNm(e.target.value)} /></label>
        <button className="btn primary block" disabled={!nm.trim()} onClick={() => { setState({ name: nm.trim(), avatarUrl: photo, profileUpdatedAt: Date.now() }); setEdit(false) }}>Save</button></Sheet>}
    </>
  )
}

const Row = ({ label, children, hint }: { label: string; children?: React.ReactNode; hint?: string }) => (
  <div className="srow"><div style={{ flex: 1, minWidth: 0 }}><div>{label}</div>{hint && <div className="muted" style={{ fontSize: 12 }}>{hint}</div>}</div>{children}</div>
)

export function Settings() {
  const s = useStore(); const nav = useNav()
  const [mb, setMb] = useState(0); const [msg, setMsg] = useState(''); const [del, setDel] = useState(false)
  useEffect(() => { void storageMb().then(setMb) }, [msg])
  const prog = mergedPrograms(s.remote).find((p) => p.id === s.activeProgram)
  const download = async () => {
    if (!prog) return
    const ex = getExercises(s); const sess = generateSession(prog.id, Math.min(s.programDay, prog.days), s.level, ex)
    const urls = [...new Set(sess.items.map((i) => ex.get(i.exId)?.videoUrl ?? ''))].filter(Boolean)
    setMsg(urls.length ? `Saved ${await downloadVideos(urls)} videos.` : 'No videos to download yet.')
  }
  const st = s.remote.settings
  return (
    <>
      <PageHeader title="Settings" right={<span />} />
      <div className="screen"><div className="col stagger" style={{ gap: 12 }}>
        <div className="topbar" style={{ margin: 0 }}><BackBtn onClick={nav.back} /></div>
        <div className="glass sgroup">
          <span className="caps">Appearance</span>
          <Segmented label="Theme" value={s.theme} onChange={(k) => { const r = document.documentElement; r.classList.add('theming'); window.setTimeout(() => r.classList.remove('theming'), 700); setState({ theme: k }) }} options={[{ k: 'dark', label: 'Dark' }, { k: 'light', label: 'Light' }, { k: 'system', label: 'Auto' }]} />
          <Segmented label="Units" value={s.units} onChange={(k) => setState({ units: k })} options={[{ k: 'metric', label: 'kg · cm' }, { k: 'imperial', label: 'lb · ft' }]} />
        </div>
        <div className="glass sgroup">
          <span className="caps">Notifications</span>
          <Row label="Reminders" hint="Up to 3 nudges a day"><input type="checkbox" className="switch" checked={s.reminders} onChange={(e) => { if (e.target.checked) void enableNotifications(); else setState({ reminders: false }) }} /></Row>
          <Row label="Best time"><select className="select" value={s.prefTime} onChange={(e) => setState({ prefTime: e.target.value })}><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></Row>
        </div>
        <div className="glass sgroup">
          <span className="caps">Training</span>
          <Row label="Plans" hint={`${s.plans.length} saved`}><button className="btn sm" onClick={() => nav.go({ n: 'today' })}>Open</button></Row>
          <Row label="Offline videos" hint={s.isPremium ? `${mb} MB stored` : 'Part of Pro'}>
            {s.isPremium ? <span className="row" style={{ gap: 6 }}><button className="btn sm" onClick={download}><IconDownload />Save</button><button className="btn sm" onClick={async () => { await clearDownloads(); setMsg('Deleted.') }}>Clear</button></span> : <button className="btn sm primary" onClick={() => nav.go({ n: 'upgrade' })}>Get PRO</button>}
          </Row>
          {msg && <span className="muted" role="status" style={{ fontSize: 13 }}>{msg}</span>}
        </div>
        <div className="glass sgroup">
          <span className="caps">Subscription</span>
          <Row label="Pro" hint={s.isPremium ? 'Active' : 'Free plan'}>{s.isPremium ? <a className="btn sm" href="https://whop.com/@me/settings/memberships/" target="_blank" rel="noreferrer">Manage</a> : <button className="btn sm primary" onClick={() => nav.go({ n: 'upgrade' })}>Upgrade</button>}</Row>
        </div>
        <div className="glass sgroup">
          <span className="caps">Account</span>
          <Row label={s.signedIn ? s.email || 'Signed in' : 'Guest'} hint={s.signedIn ? 'Your progress syncs to your account' : 'Saved on this device only'}>
            {s.signedIn ? <button className="btn sm" onClick={() => { location.href = '/api/oauth/logout' }}>Sign out</button> : null}
          </Row>
          {!s.signedIn && <AuthButtons />}
        </div>
        <div className="glass sgroup">
          <span className="caps">Help</span>
          {st.supportEmail && <Row label="Contact support"><a className="btn sm" href={`mailto:${st.supportEmail}`}>Email</a></Row>}
          {st.privacyUrl && <Row label="Privacy policy"><a className="btn sm" href={st.privacyUrl}>Open</a></Row>}
          {st.termsUrl && <Row label="Terms"><a className="btn sm" href={st.termsUrl}>Open</a></Row>}
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>Pulad Body is general fitness guidance, not medical advice. Listen to your body.</p>
        </div>
        <button className="btn sm red" onClick={() => setDel(true)}>Delete account and data</button>
      </div></div>
      {del && <Sheet label="Delete account" onClose={() => setDel(false)}><h3>Delete everything?</h3><p className="muted" style={{ margin: 0 }}>This removes your profile, plans and progress from this device. It can't be undone.</p><button className="btn red block" onClick={() => { resetAll(); setDel(false) }}>Yes, delete it</button></Sheet>}
    </>
  )
}
