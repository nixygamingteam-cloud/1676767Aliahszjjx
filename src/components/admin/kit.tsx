import { useRef, useState, type ReactNode } from 'react'
import { createUpload, fileStatus, adminPatch } from '../../lib/api'
import { applyRemote } from '../../lib/store'
import { normalizeRemote, type Remote } from '../../lib/remote'

type Obj = Record<string, any>
export function deepMerge(a: Obj, b: Obj): Obj {
  const out: Obj = { ...a }
  for (const [k, v] of Object.entries(b)) {
    if (v === null) delete out[k]
    else if (typeof v === 'object' && !Array.isArray(v) && typeof out[k] === 'object' && out[k] && !Array.isArray(out[k])) out[k] = deepMerge(out[k], v)
    else out[k] = v
  }
  return out
}
/** Saves to the Whop database, then applies the change locally so the admin sees it at once. */
export async function savePatch(current: Remote, patch: Obj) {
  await adminPatch({ data: { patch } })
  applyRemote(normalizeRemote(deepMerge(current as Obj, patch)))
}

export function useSaver(current: Remote) {
  const [status, setStatus] = useState<'' | 'saving' | 'saved' | string>('')
  const save = async (patch: Obj) => {
    setStatus('saving')
    try { await savePatch(current, patch); setStatus('saved'); setTimeout(() => setStatus((s) => (s === 'saved' ? '' : s)), 2500); return true }
    catch { setStatus('Could not save. Check your connection and that you are signed in as admin, then try again.'); return false }
  }
  const note = status === 'saving' ? <span className="muted" role="status">Saving…</span> : status === 'saved' ? <span role="status" style={{ color: 'green' }}>Saved ✓</span> : status ? <span role="alert" style={{ color: 'var(--red)' }}>{status}</span> : null
  return { save, note }
}

export async function uploadBlob(blob: Blob, filename: string, onProgress?: (p: number) => void): Promise<string> {
  const up = await createUpload({ data: { filename } })
  if (!up.uploadUrl) throw new Error('Whop did not return an upload address.')
  await new Promise<void>((res, rej) => {
    const x = new XMLHttpRequest(); x.open('PUT', up.uploadUrl)
    Object.entries(up.headers).forEach(([k, v]) => x.setRequestHeader(k, String(v)))
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    x.onload = () => (x.status < 300 ? res() : rej(new Error(`Upload failed (${x.status}).`)))
    x.onerror = () => rej(new Error('Network error during upload.'))
    x.send(blob)
  })
  for (let i = 0; i < 50; i++) {
    const f = await fileStatus({ data: { id: up.id } })
    if (f.status === 'ready' && f.url) return f.url
    if (f.status === 'failed') throw new Error('Whop could not process the file.')
    await new Promise((r) => setTimeout(r, 1500))
  }
  throw new Error('Processing is taking too long. Try again in a minute.')
}

export type Probe = { duration: number; width: number; height: number; poster: Blob | null }
export function probeVideo(file: File): Promise<Probe> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const v = document.createElement('video')
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url
    v.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as a video.')) }
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2) }
    v.onseeked = () => {
      const c = document.createElement('canvas'); const w = 360; c.width = w; c.height = Math.round((w * v.videoHeight) / v.videoWidth) || 640
      c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height)
      c.toBlob((poster) => { URL.revokeObjectURL(url); resolve({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, poster }) }, 'image/jpeg', 0.82)
    }
  })
}
export function checkVideo(f: File, p: Probe): string[] {
  const w: string[] = []
  const r = p.width / p.height
  if (r < 0.52 || r > 0.6) w.push(`Shape is ${p.width}×${p.height}. The app expects vertical 9:16.`)
  if (p.duration < 4 || p.duration > 10.5) w.push(`Length is ${p.duration.toFixed(1)} s. Aim for 4 to 10 s.`)
  if (f.size > 40 * 1048576) w.push(`File is ${(f.size / 1048576).toFixed(0)} MB. Under 40 MB loads faster.`)
  if (!/mp4|quicktime|webm/.test(f.type)) w.push('Use an MP4 (H.264) file for the best playback.')
  return w
}

export function VideoUpload({ label, url, poster, name, onSave, onRemove }: { label: string; url?: string; poster?: string; name: string; onSave: (url: string, poster: string) => Promise<void>; onRemove: () => Promise<void> }) {
  const [warn, setWarn] = useState<string[]>([]); const [pending, setPending] = useState<{ file: File; probe: Probe } | null>(null)
  const [prog, setProg] = useState<number | null>(null); const [err, setErr] = useState(''); const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const pick = async (f?: File) => {
    if (!f) return
    setErr(''); setWarn([]); setPending(null)
    try { const probe = await probeVideo(f); const w = checkVideo(f, probe); if (w.length) { setWarn(w); setPending({ file: f, probe }) } else await go(f, probe) } catch (e) { setErr((e as Error).message) }
  }
  const go = async (file: File, probe: Probe) => {
    setProg(0); setPending(null); setWarn([])
    try {
      const base = name.replace(/\W+/g, '-')
      const videoUrl = await uploadBlob(file, `${base}.${file.name.split('.').pop() || 'mp4'}`, setProg)
      const posterUrl = probe.poster ? await uploadBlob(probe.poster, `${base}-poster.jpg`) : ''
      await onSave(videoUrl, posterUrl)
    } catch (e) { setErr((e as Error).message) } finally { setProg(null) }
  }
  return (
    <div className="col" style={{ gap: 10 }}>
      <label className="caps">{label}</label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ width: 96, aspectRatio: '9/16', borderRadius: 14, overflow: 'hidden', background: 'var(--line)', display: 'grid', placeItems: 'center', flex: 'none' }}>
          {url ? <video src={url} poster={poster || undefined} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="muted" style={{ fontSize: 12, textAlign: 'center' }}>No video</span>}
        </div>
        <div className="col" style={{ flex: 1, gap: 8 }}>
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]) }}
            style={{ border: `2px dashed ${drag ? 'var(--red)' : 'var(--line)'}`, borderRadius: 16, padding: 14, textAlign: 'center' }}>
            <span className="muted">Drop a 9:16 MP4 here, or </span><button type="button" className="chip" style={{ minHeight: 40 }} onClick={() => input.current?.click()}>choose file</button>
            <input ref={input} type="file" accept="video/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
          </div>
          {prog !== null && <div className="bar" role="progressbar" aria-valuenow={Math.round(prog * 100)}><i style={{ width: `${Math.max(4, prog * 100)}%` }} /></div>}
          {warn.length > 0 && pending && <div className="glass card col" style={{ padding: 12, gap: 6 }}>{warn.map((w) => <span key={w} style={{ fontSize: 13 }}>⚠ {w}</span>)}<div className="row"><button type="button" className="btn" style={{ minHeight: 40 }} onClick={() => go(pending.file, pending.probe)}>Upload anyway</button><button type="button" className="btn" style={{ minHeight: 40 }} onClick={() => { setPending(null); setWarn([]) }}>Cancel</button></div></div>}
          {err && <span role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>{err}</span>}
          {url && <button type="button" className="btn" style={{ minHeight: 40, alignSelf: 'flex-start' }} onClick={() => confirm('Remove this video?') && onRemove()}>Remove video</button>}
        </div>
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="col" style={{ gap: 4 }}><span className="caps">{label}</span>{children}</label> }

const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/** One independent media slot (video or thumbnail) for one record. Validates, shows progress, and can retry or remove. */
export function MediaSlot({ kind, label, url, name, hint, square, prep, onSave, onRemove }: {
  kind: 'video' | 'image' | 'audio'; label: string; url?: string; name: string; hint: string; square?: boolean; prep?: (f: File) => Promise<File>
  onSave: (url: string, meta: { size: number; file: string }) => Promise<void>; onRemove: () => Promise<void>
}) {
  const [prog, setProg] = useState<number | null>(null); const [err, setErr] = useState(''); const [warn, setWarn] = useState<string[]>([])
  const [last, setLast] = useState<File | null>(null); const [info, setInfo] = useState(''); const [ok, setOk] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const limit = kind === 'video' ? 40 * 1048576 : kind === 'audio' ? 15 * 1048576 : 5 * 1048576
  const send = async (f: File) => {
    setErr(''); setOk(false); setProg(0); setLast(f)
    try {
      const ext = (f.name.split('.').pop() || (kind === 'video' ? 'mp4' : 'webp')).toLowerCase()
      const u = await uploadBlob(f, `${name.replace(/\W+/g, '-')}-${kind}-${Date.now()}.${ext}`, setProg)
      await onSave(u, { size: f.size, file: f.name }); setLast(null); setOk(true)
    } catch (e) { setErr((e as Error).message || 'Upload failed.') } finally { setProg(null) }
  }
  const pick = async (f?: File) => {
    if (!f) return
    setErr(''); setWarn([]); setInfo('')
    if (kind === 'video' && !/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm)$/i.test(f.name)) return setErr('Choose a video file, preferably MP4 (H.264).')
    if (kind === 'image' && !/^image\//.test(f.type)) return setErr('Choose an image file, preferably WebP.')
    if (kind === 'audio' && !/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name)) return setErr('Choose an audio file (MP3, M4A, WAV or OGG).')
    if (f.size > limit) return setErr(`File is ${fmtSize(f.size)}. The limit is ${fmtSize(limit)}.`)
    const w: string[] = []
    try {
      if (kind === 'video') {
        const p = await probeVideo(f); setInfo(`${p.width}×${p.height}, ${p.duration.toFixed(1)} s, ${fmtSize(f.size)}`)
        if (Math.abs(p.width / p.height - 0.8) > 0.05) w.push(`Shape is ${p.width}×${p.height}. 4:5 (720×900) is recommended.`)
        if (p.duration > 10.5) w.push(`Length is ${p.duration.toFixed(1)} s. Aim for 4 to 8 s.`)
        if (f.size > 1048576) w.push(`${fmtSize(f.size)}. Under 1 MB loads fastest on phones.`)
        if (!/mp4/.test(f.type)) w.push('MP4 (H.264) plays everywhere. Other formats may not.')
      } else if (kind === 'audio') {
        setInfo(fmtSize(f.size))
      } else {
        const dim = await new Promise<string>((res) => { const i = new Image(); i.onload = () => { if (Math.abs(i.width / i.height - 0.8) > 0.05) w.push('4:5 is recommended for thumbnails.'); res(`${i.width}×${i.height}`) }; i.onerror = () => res(''); i.src = URL.createObjectURL(f) })
        setInfo(`${dim ? dim + ', ' : ''}${fmtSize(f.size)}`)
        if (f.size > 200 * 1024) w.push('Over 200 KB. A WebP of 20 to 80 KB is ideal.')
      }
    } catch { return setErr('This file could not be read.') }
    setWarn(w); await send(prep ? await prep(f).catch(() => f) : f)
  }
  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="row between"><label className="caps">{label}</label><span className="muted" style={{ fontSize: 12 }}>{prog !== null ? 'Uploading' : url ? 'Uploaded' : 'Missing'}</span></div>
      {kind === 'audio' ? (url ? <audio key={url} src={url} controls style={{ width: '100%' }} /> : <span className="muted" style={{ fontSize: 13 }}>No audio file</span>) : (
        <div style={{ width: '100%', maxWidth: 300, aspectRatio: square ? '1/1' : '4/5', borderRadius: 16, overflow: 'hidden', background: 'var(--line)', display: 'grid', placeItems: 'center' }}>
          {url ? (kind === 'video' ? <video key={url} src={url} autoPlay loop muted playsInline controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : <span className="muted" style={{ fontSize: 13 }}>No {kind === 'video' ? 'video' : 'image'}</span>}
        </div>)}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="btn primary" disabled={prog !== null} onClick={() => input.current?.click()}>{url ? 'Replace' : 'Upload'} {kind === 'video' ? 'video' : kind === 'audio' ? 'audio' : 'image'}</button>
        {url && <button type="button" className="btn" disabled={prog !== null} onClick={() => confirm('Remove this file?') && void onRemove()}>Delete</button>}
        <input ref={input} type="file" accept={kind === 'video' ? 'video/mp4,video/*' : kind === 'audio' ? 'audio/*' : 'image/webp,image/*'} hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      <span className="muted" style={{ fontSize: 12 }}>{hint}</span>
      {info && <span className="muted" style={{ fontSize: 12 }}>{info}</span>}
      {prog !== null && <div className="bar" role="progressbar" aria-valuenow={Math.round(prog * 100)}><i style={{ width: `${Math.max(4, prog * 100)}%` }} /></div>}
      {warn.map((w) => <span key={w} style={{ fontSize: 12 }}>⚠ {w}</span>)}
      {ok && <span role="status" style={{ color: 'green', fontSize: 13 }}>Saved ✓</span>}
      {err && <div role="alert" className="col" style={{ gap: 6 }}><span style={{ color: 'var(--red)', fontSize: 13 }}>{err}</span>{last && <button type="button" className="btn" onClick={() => void send(last)}>Retry upload</button>}</div>}
    </div>
  )
}

/** Shrinks a large picture to at most `max` pixels on its long side, as JPEG, so screens never download a huge image. */
export async function downscale(file: File, max = 1600): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = url })
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    if (k === 1 && file.size < 600 * 1024) return file
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82))
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
  } finally { URL.revokeObjectURL(url) }
}
