export const COMPANY_ID = 'biz_YbWciM2AhToJnt'
export const PREMIUM_PRODUCT_ID = 'prod_1eUFlCp3MqPtv'
export const PLAN_MONTHLY = 'plan_jeyzfmSc1xev7'
export const PLAN_YEARLY = 'plan_4SthpdBlySP2J'
export const APP_ID = 'app_r4BmNfIL7uXtIC'

export type PlusKey = 'm' | 'h' | 'y'
export const PLUS_PLANS: Record<PlusKey, { plan: string; label: string; price: number; months: number; short: string }> = {
  m: { plan: 'plan_jeyzfmSc1xev7', label: '1 month', price: 9.99, months: 1, short: '1 mo' },
  h: { plan: 'plan_Qnwwl2qyFB62G', label: '6 months', price: 29.99, months: 6, short: '6 mo' },
  y: { plan: 'plan_4SthpdBlySP2J', label: '12 months', price: 49.99, months: 12, short: '12 mo' },
}

/** Accounts that get Pro (and VIP) without a purchase, for testing. */
export const PRO_TEST_EMAILS = [] as string[]
