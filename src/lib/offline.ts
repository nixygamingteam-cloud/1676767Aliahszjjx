const CACHE = 'pulad-videos-v1'
export async function downloadVideos(urls: string[]) {
  if (typeof caches === 'undefined') return 0
  const c = await caches.open(CACHE); let n = 0
  for (const u of urls.filter(Boolean)) { try { await c.add(u); n++ } catch { /* skip unreachable file */ } }
  return n
}
export async function storageMb() {
  try { const e = await navigator.storage?.estimate?.(); return Math.round(((e?.usage ?? 0) / 1048576) * 10) / 10 } catch { return 0 }
}
export async function clearDownloads() { if (typeof caches !== 'undefined') await caches.delete(CACHE) }
