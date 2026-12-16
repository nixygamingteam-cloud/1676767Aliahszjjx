import { database } from 'whop-database/server'
import { EMPTY_REMOTE, normalizeRemote, type Remote } from './remote'

type SiteDoc = Partial<Remote>
export type UserDoc = { state: Record<string, any>; summary: { name: string; email: string; level: number; xp: number; streak: number; workouts: number; lastActive: string; updatedAt: number } }

export async function readSite(): Promise<Remote> {
  try { return normalizeRemote((await database().collection<SiteDoc>('content').get('site'))?.data) } catch (e) { console.error('[db] readSite', e); return EMPTY_REMOTE }
}
export async function patchSite(patch: Record<string, any>) {
  const c = database().collection<Record<string, any>>('content')
  const cur = await c.get('site')
  if (cur) await c.update('site', patch)
  else await c.insert(patch, { id: 'site' })
}
export const users = () => database().collection<UserDoc>('users')
