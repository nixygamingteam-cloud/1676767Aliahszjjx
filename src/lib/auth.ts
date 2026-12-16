import { createServerFn } from '@tanstack/react-start'

export const getAuth = createServerFn({ method: 'GET' }).handler(async () => {
  const { authState } = await import('./session')
  return authState()
})
export type LoginMethod = 'google' | 'email'
export const loginUrl = (to = '/', method?: LoginMethod) => `/api/oauth/login?redirect_to=${encodeURIComponent(to)}${method ? `&method=${method}` : ''}`
