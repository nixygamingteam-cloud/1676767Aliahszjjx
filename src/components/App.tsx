import { useEffect, useMemo, useRef, useState } from 'react'
import { loc } from '../lib/content'
import { LEVELS, dayKey, generateSession, isProgramDayLocked, isRestDay, quickSession, type Session } from '../lib/engine'
import { getAuth, loginUrl } from '../lib/auth'
import { checkNotifications } from '../lib/notify'
import { softTap } from '../lib/haptic'
import { PlanDetail, PlanHub, TodayPlans, plansOf, startPlanFlow } from './Plans'
import { Coach, JourneyHome } from './Journey'
import { GlassArticle, GlassSkin } from './Glass'
import { planKey, planSession, kindTitle } from '../lib/plans'
import { getSite } from '../lib/api'
import { PLUS_PLANS, type PlusKey } from '../lib/config'
import { Pay } from './Pay'
import { applyRemote, getCourses, getExercises, getPrograms, getQuicks, setResume, setState, syncProgress, useStore } from '../lib/store'
import { mergedPrograms, type ProgramX } from '../lib/remote'
import { Onboarding } from './Onboarding'
import { HomeHeader, PageHeader } from './Header'
import { Profile, Settings } from './Profile'
import { Rank } from './Rank'
import { Progress } from './Progress'
import { CartPage, CheckoutPage, Needs, OrderResult, OrdersPage, ProductPage } from './Needs'
import { StartBar, WorkoutPage } from './Workout'
import { Particles } from './Particles'
import { Player, Video } from './Player'
import { AuthButtons, BackBtn, Empty, LangCtx, LockBadge, Media, NavCtx, Sheet, Thumb, useNav, useT, type Nav, type Route } from './ui'
import { IconArrow, IconCart, IconChart, IconCheck, IconClock, IconDumbbell, IconGrid, IconRepeat, IconHome, IconLock, IconPlay, IconTrophy, IconUser, LevelIcon } from './icons'
import { ArcRing, DotsPager, EnergyCapsule, LoadingPill, PullRefresh, Segmented } from './widgets'
import { HScroll } from './hscroll'
import { CourseFinish, CourseHome, ProgramTheme, SkinDayScreen } from './Vip'

export async function refreshAuth() {
  try {
    const a = await getAuth()
    setState((st) => ({ signedIn: a.signedIn, isPremium: a.isPremium, isAdmin: a.isAdmin, owned: a.owned, email: a.signedIn ? a.email : st.email, name: st.name || a.name }))
  } catch { /* offline: keep last known state */ }
}
const TABS = ['home', 'needs', 'progress', 'rank', 'you']
const TAB_ICON: Record<string, () => React.JSX.Element> = { home: IconHome, programs: IconGrid, needs: IconCart, progress: IconChart, rank: IconTrophy, you: IconUser }

function useDark() {
  const s = useStore()
  const [sys, setSys] = useState(false)
  useEffect(() => { const m = window.matchMedia('(prefers-color-scheme: dark)'); setSys(m.matches); const h = () => setSys(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h) }, [])
  return s.theme === 'dark' || (s.theme === 'system' && sys)
}

function AppInner() {
  const s = useStore()
  const dark = useDark()
  const [stack, setStack] = useState<Route[]>([{ n: 'home' }])
  const [sheet, setSheet] = useState<'' | 'level' | 'upgrade'>('')
  const [mounted, setMounted] = useState(false)
  const ys = useRef<number[]>([])
  const [authErr, setAuthErr] = useState(false)
  useEffect(() => {
    setMounted(true)
    const q = new URLSearchParams(location.search)
    if (q.get('error') === 'auth_failed') setAuthErr(true)
    const bought = q.get('bought'); const order = q.get('order'); const orderStart = q.get('order_start')
    if (q.get('upgrade') === '1' || q.get('upgraded') === '1') setStack([{ n: 'home' }, { n: 'upgrade', id: q.get('plan') ?? undefined }])
    if (bought) setStack([{ n: 'home' }, { n: 'program', id: bought }])
    if (order) setStack([{ n: 'needs' }, { n: 'order', id: order, from: q.get('from') ?? undefined }])
    if (orderStart) setStack([{ n: 'needs' }, { n: 'product', id: orderStart }])
    if (q.toString()) history.replaceState(null, '', location.pathname)
    void getSite().then(applyRemote).catch(() => undefined)
    void refreshAuth().then(syncProgress)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.lang = 'en'; root.dir = 'ltr'
    const st = s.remote.settings
    for (const v of ['--accent', '--c-accent', '--c-accent-ink', '--red']) { if (st.accent) root.style.setProperty(v, st.accent); else root.style.removeProperty(v) }
    if (st.accent2) root.style.setProperty('--amber', st.accent2); else root.style.removeProperty('--amber')
    if (st.appName) document.title = st.appName
    let tag = document.getElementById('remote-theme') as HTMLStyleElement | null
    if (!tag) { tag = document.createElement('style'); tag.id = 'remote-theme'; document.head.appendChild(tag) }
    const css: string[] = []
    if (st.bgLight || st.bgLight2) css.push(`:root{${st.bgLight ? `--bg1:${st.bgLight};` : ''}${st.bgLight2 ? `--bg2:${st.bgLight2};` : ''}}`)
    if (st.bgDark || st.bgDark2) css.push(`:root[data-theme='dark']{${st.bgDark ? `--bg1:${st.bgDark};` : ''}${st.bgDark2 ? `--bg2:${st.bgDark2};` : ''}}`)
    if (st.radius) css.push(`:root{--rc:${st.radius}px}`)
    tag.textContent = css.join('\n')
  }, [dark, s.remote.settings])
  useEffect(() => {
    const h = (e: MouseEvent) => { if ((e.target as HTMLElement | null)?.closest?.('.opt, .chip, .dtab, .seg button, .tile, .btn, .rbtn, .icon-btn, .planbtn-main')) softTap() }
    document.addEventListener('click', h, true); return () => document.removeEventListener('click', h, true)
  }, [])
  useEffect(() => { checkNotifications(); const t = window.setInterval(checkNotifications, 30000); return () => window.clearInterval(t) }, [])
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined) }, [])
  useEffect(() => {
    const h = () => { const y = ys.current.pop() ?? 0; setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)); [60, 250, 700].forEach((ms) => window.setTimeout(() => window.scrollTo({ top: y }), ms)) }
    window.addEventListener('popstate', h); return () => window.removeEventListener('popstate', h)
  }, [])

  // Touch ripple on buttons and rows.
  useEffect(() => {
    const h = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.btn, .opt, .chip, .icon-btn, .pf-row, .wk-row') as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 1.6
      const i = document.createElement('i'); i.className = 'rip'
      i.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`
      el.appendChild(i); window.setTimeout(() => i.remove(), 650)
    }
    document.addEventListener('pointerdown', h, { passive: true }); return () => document.removeEventListener('pointerdown', h)
  }, [])
  useEffect(() => { const f = () => { document.documentElement.dataset.scrolled = window.scrollY > 32 ? '1' : '0' }; const t = window.setTimeout(f, 60); const t2 = window.setTimeout(f, 400); window.addEventListener('pageshow', f); return () => { window.clearTimeout(t); window.clearTimeout(t2); window.removeEventListener('pageshow', f) } }, [stack])
  const refresh = useMemo(() => async () => { applyRemote(await getSite()); await refreshAuth(); await syncProgress() }, [])

  // Scroll-linked state: the page title swaps between large and small with a little hysteresis so it never flickers at the threshold.
  useEffect(() => {
    const root = document.documentElement
    let raf = 0
    const apply = () => {
      raf = 0
      const y = Math.max(0, window.scrollY)
      const on = root.dataset.scrolled === '1'
      if (!on && y > 32) root.dataset.scrolled = '1'
      else if (on && y < 12) root.dataset.scrolled = '0'
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(apply) }
    root.dataset.scrolled = '0'; apply()
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); if (raf) cancelAnimationFrame(raf) }
  }, [])

  const nav: Nav = useMemo(() => ({
    route: stack[stack.length - 1],
    go: (r) => { ys.current.push(window.scrollY); history.pushState(null, ''); window.scrollTo({ top: 0 }); setStack((st) => [...st, r]) },
    back: () => { if (stack.length > 1) history.back() },
    tab: (n) => { ys.current = []; window.scrollTo({ top: 0 }); setStack([{ n }]) },
    openLevel: () => setSheet('level'), openUpgrade: () => setSheet('upgrade'),
  }), [stack])

  if (!mounted) return <div className="phone" />
  if (!s.onboarded) return <LangCtx.Provider value="en"><div className="phone"><Onboarding onDone={() => setState({ onboarded: true })} /></div></LangCtx.Provider>

  const r = nav.route
  const inPlayer = r.n === 'player' || r.n === 'planrun'
  const bg = s.remote.settings.appBgOn !== false ? s.remote.settings.appBg : ''
  const hideBar = inPlayer || r.n === 'upgrade' || r.n === 'buy' || r.n === 'preview' || r.n === 'plan' || ['product', 'cart', 'checkout', 'orders', 'order', 'wizard'].includes(r.n)
  return (
    <LangCtx.Provider value="en"><NavCtx.Provider value={nav}>
      <div className="phone">
        {bg && !inPlayer && !['article', 'glassarticle'].includes(r.n) && <div className="app-bg" aria-hidden style={{ backgroundImage: `url("${bg.replace(/"/g, '%22')}")`, backgroundPosition: s.remote.settings.appBgFocus || 'center', ['--bg-dim' as string]: String(s.remote.settings.appBgDim ?? 0.55) }} />}
        {!inPlayer && <PullRefresh onRefresh={refresh} />}
        {!inPlayer && s.remote.settings.particles !== false && <div className="bgp"><Particles kind="white" color="#ffffff" count={8} seed={7} /></div>}
        {!inPlayer && <div className="topfade" aria-hidden />}
        {!inPlayer && <div id="ph-slot" className="ph-slot" />}
        {!inPlayer && r.n === 'home' && <HomeHeader />}
        <div key={`${r.n}-${r.id ?? ''}-${r.day ?? ''}`} className="route"><Screen r={r} /></div>
        {!hideBar && <TabBar cur={stack[0].n} onTab={nav.tab} />}
        {authErr && <Sheet label="Sign-in" onClose={() => setAuthErr(false)}><h3>Sign-in didn't go through</h3><p className="muted" style={{ margin: 0 }}>No harm done. You can try again, or keep using the app as a guest.</p><AuthButtons /></Sheet>}
        {sheet === 'level' && <LevelSheet onClose={() => setSheet('')} />}
        {sheet === 'upgrade' && <UpgradeSheet onClose={() => setSheet('')} onMore={() => { setSheet(''); nav.go({ n: 'upgrade' }) }} />}
      </div>
    </NavCtx.Provider></LangCtx.Provider>
  )
}

function TabBar({ cur, onTab }: { cur: string; onTab: (n: string) => void }) {
  const { t } = useT()
  // Each tab sits in its own round glass circle; the active circle is lit.
  return (
    <nav className="dock" aria-label="Main" style={{ ['--n' as string]: TABS.length }}>
      {TABS.map((k) => { const Ic = TAB_ICON[k]; const on = cur === k; return <button key={k} className="dtab" aria-label={t(k)} aria-current={on ? 'page' : undefined} data-active={on ? '1' : undefined} onClick={() => onTab(k)}><Ic /></button> })}
    </nav>
  )
}

function Screen({ r }: { r: Route }) {
  const s = useStore()
  const course = r.id ? mergedPrograms(s.remote).find((p) => p.id === r.id)?.course : undefined
  const locked = !!course && !s.owned.includes(course.productId)
  switch (r.n) {
    case 'home': return <Home />
    case 'programs': return <Programs />
    case 'program': return <ProgramDetail id={r.id!} />
    case 'buy': return <Buy id={r.id!} />
    case 'preview': return locked ? <Buy id={r.id!} /> : <Preview r={r} />
    case 'skin': return locked ? <Buy id={r.id!} /> : <SkinDayView id={r.id!} day={r.day ?? 1} />
    case 'player': return locked ? <Buy id={r.id!} /> : <Run r={r} />
    case 'planrun': return <RunPlan r={r} />
    case 'coursedone': return <CourseFinish id={r.id ?? ''} />
    case 'glass': return <GlassSkin />
    case 'glassarticle': return <GlassArticle id={r.id ?? ''} />
    case 'journey': return <JourneyHome kind={r.id === 'home' ? 'home' : 'gym'} />
    case 'hub': return <PlanHub kind={r.id === 'home' ? 'home' : 'gym'} />
    case 'wizard': return <Coach kind={r.id === 'home' ? 'home' : 'gym'} />
    case 'plan': return <PlanDetail id={r.id!} />
    case 'today': return <TodayPlans initial={r.id} />
    case 'progress': return <Progress />
    case 'needs': return <Needs />
    case 'product': return <ProductPage id={r.id ?? ''} />
    case 'checkout': return <CheckoutPage id={r.id ?? ''} plan={r.from} />
    case 'cart': return <CartPage />
    case 'orders': return <OrdersPage />
    case 'order': return <OrderResult id={r.id ?? ''} from={r.from} />
    case 'rank': return <Rank />
    case 'you': return <Profile />
    case 'settings': return <Settings />
    case 'upgrade': return <Upgrade initial={r.id} />
    default: return <div className="screen"><Empty title="Nothing here" text="That page doesn't exist." action="Go home" onAction={() => history.go(0)} /></div>
  }
}

function Top({ back }: { back?: boolean }) {
  const nav = useNav()
  return back ? <div className="topbar"><BackBtn onClick={nav.back} /></div> : null
}

function sessionFor(r: Route, level: number, ex: ReturnType<typeof getExercises>): Session {
  return r.id!.startsWith('Q') ? quickSession(r.id!) : generateSession(r.id!, r.day ?? 1, level, ex)
}

const nextCourseDay = (p: ProgramX, done: number[]) => Array.from({ length: p.days }, (_, i) => i + 1).find((d) => !done.includes(d)) ?? p.days
const openCourseDay = (nav: Nav, p: ProgramX, day: number) => nav.go(p.course?.kind === 'skin' ? { n: 'skin', id: p.id, day } : { n: 'preview', id: p.id, day })

function ArcArt({ t }: { t: number }) {
  const x = (1 - t) * (1 - t) * -10 + 2 * (1 - t) * t * 100 + t * t * 210
  const y = (1 - t) * (1 - t) * 110 + 2 * (1 - t) * t * -10 + t * t * 110
  return (
    <svg className="arc-art" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d="M-10 110Q100 -10 210 110" className="a-track" pathLength={100} />
      <path d="M-10 110Q100 -10 210 110" className="a-fill" pathLength={100} strokeDasharray={`${Math.max(1, t * 100)} 100`} />
      <circle cx={x} cy={y} r="14" className="a-glow" /><circle cx={x} cy={y} r="8" className="a-orb" />
    </svg>
  )
}

function CourseCard({ p, variant, onClick }: { p: ProgramX; variant: 'wide' | 'narrow' | 'square' | 'hd'; onClick?: () => void }) {
  const s = useStore(); const nav = useNav(); const { lang } = useT()
  const c = p.course!
  const owned = s.owned.includes(c.productId)
  const done = (s.courseDone[p.id] ?? []).length
  return (
    <button className={`course frame ${variant}`} style={{ ['--a' as string]: c.art[0], ['--b' as string]: c.art[1] }} onClick={onClick ?? (() => nav.go({ n: 'program', id: p.id }))}>
      <div className="inner">
        {p.coverUrl ? <Media url={p.coverUrl} className="course-cover" /> : <ArcArt t={owned ? Math.max(0.05, done / p.days) : 0.05} />}
        <div className="course-shade" />
        <span className="ctitle">{loc(p.title, lang)}</span>
        <span className="csub">{c.tagline}</span>
        <span className="cmeta">{owned ? `${done}/${p.days}` : 'VIP'}</span>
        <span className="go go-open">Open<IconArrow /></span>
      </div>
    </button>
  )
}

/** Perspective carousel: the centre card is large, its neighbours tilt back, and it turns by itself. */
function Coverflow({ items }: { items: ProgramX[] }) {
  const nav = useNav()
  const n = items.length
  const [idx, setIdx] = useState(0)
  const hold = useRef(0)
  const prevD = useRef<Record<string, number>>({})
  const drag = useRef<{ x: number; swiped: boolean } | null>(null)
  useEffect(() => {
    if (n < 2) return
    const t = window.setInterval(() => { if (Date.now() > hold.current) setIdx((i) => (i + 1) % n) }, 3200)
    return () => window.clearInterval(t)
  }, [n])
  if (!n) return null
  const turn = (d: number) => { hold.current = Date.now() + 7000; setIdx((i) => (i + d + n) % n) }
  const half = Math.floor(n / 2)
  return (
    <div>
      <div className="cf cf-full" onPointerEnter={() => { hold.current = Date.now() + 4000 }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, swiped: false } }}
        onPointerMove={(e) => { const d = drag.current; if (d && !d.swiped && Math.abs(e.clientX - d.x) > 36) { d.swiped = true; turn(e.clientX < d.x ? 1 : -1) } }}
        onPointerUp={() => { window.setTimeout(() => { drag.current = null }, 0) }} onPointerCancel={() => { drag.current = null }}>
        {items.map((p, i) => {
          const d = ((i - idx + n + half) % n) - half
          const a = Math.abs(d)
          const jump = prevD.current[p.id] !== undefined && Math.abs(prevD.current[p.id] - d) > 1.5
          prevD.current[p.id] = d
          return (
            <div key={p.id} className="cf-item" data-jump={jump ? '1' : undefined} data-active={d === 0 ? '1' : undefined} aria-hidden={a > 0 ? true : undefined}
              style={{ transform: `translateX(${Math.max(-1, Math.min(1, d)) * 100}%) scale(${a === 0 ? 1 : 0.92})`, opacity: a === 0 ? 1 : 0, zIndex: 10 - a, pointerEvents: a === 0 ? 'auto' : 'none', filter: 'none' }}>
              <CourseCard p={p} variant="hd" onClick={() => { if (drag.current?.swiped) return; nav.go({ n: 'program', id: p.id }) }} />
            </div>
          )
        })}
      </div>
      <DotsPager count={n} index={idx} />
    </div>
  )
}

function CourseRows() {
  const s = useStore()
  return <div className="col" style={{ gap: 12 }}>{getCourses(s).map((p) => <CourseCard key={p.id} p={p} variant="hd" />)}</div>
}

function QuickCards() {
  const s = useStore(); const nav = useNav(); const { lang } = useT()
  return <>{getQuicks(s).map((q) => { const lk = !s.isPremium && !q.isFree; return (
    <button key={q.id} className="quick" onClick={() => (lk ? nav.openUpgrade() : nav.go({ n: 'preview', id: q.id }))}>
      <b>{loc(q.title, lang)}</b>
      <EnergyCapsule value={Math.min(100, q.minutes * 10)} />
      {lk ? <LockBadge /> : <span className="mini-go"><IconPlay />Start</span>}
    </button>) })}</>
}
function QuickGrid() { return <div className="qgrid"><QuickCards /></div> }

const GREETINGS = [
  'Look who showed up. 😏', 'Sweat now, flex later.', 'Your couch misses you.', 'Time to earn dinner. 🍕', 'Abs are made in kitchens.',
  'Let us make it sweaty. 💦', 'Gains do not nap. 😴', 'Rest day? Not today.', 'Bring the good energy. ⚡', 'One more rep, legend.',
  'Muscles loading, stand by.', 'Future you says thanks.', 'Skip excuses, not squats.', 'Warm up that charm. 🔥', 'Pain is just spicy gains.',
  'Water first, then iron. 💧', 'The mirror is waiting.', 'Be the plot twist. 🎬', 'Heavy breathing, good vibes.', 'Cardio is a love language.',
  'Shoes on, doubts off. 👟', 'Big day for small reps.', 'Let the pump begin. 💪', 'Treat yourself to sweat.', 'Show up, glow up. ✨',
  'Legs do not skip you.', 'Make today count, champ.', 'Your streak is watching.', 'Rise, grind, repeat. 🔁', 'Cheat days end here.',
]
let greetCache = ''
/** One line per app launch: the counter lives in localStorage and advances once per session. */
function launchGreeting() {
  if (greetCache) return greetCache
  let i = 0
  try {
    const ses = sessionStorage.getItem('pb_greet_s')
    if (ses !== null) i = Number(ses) || 0
    else { i = (parseInt(localStorage.getItem('pb_greet_i') || '0', 10) || 0) % GREETINGS.length; localStorage.setItem('pb_greet_i', String((i + 1) % GREETINGS.length)); sessionStorage.setItem('pb_greet_s', String(i)) }
  } catch { i = 0 }
  greetCache = GREETINGS[i % GREETINGS.length]
  return greetCache
}

function Home() {
  const s = useStore(); const nav = useNav(); const { t, lang } = useT()
  const gymPlan = plansOf(s.plans, 'gym')[0], homePlan = plansOf(s.plans, 'home')[0]
  const floor = s.xpConfig.thresholds[s.level], ceil = s.xpConfig.thresholds[s.level + 1]
  const pct = ceil ? Math.round(((s.xp - floor) / (ceil - floor)) * 100) : 100
  const doneToday = s.lastActiveDate === dayKey()
  const hb = s.remote.settings.homeBg
  return (
    <div className="screen home">
      {hb && <div className="home-bg" aria-hidden style={{ backgroundImage: `url("${hb.replace(/"/g, '%22')}")`, opacity: 1 - Math.min(0.9, Math.max(0, s.remote.settings.homeBgDim ?? 0.3)) }} />}
      {s.remote.settings.bannerOn && s.remote.settings.banner && <div className="glass banner">{s.remote.settings.banner}</div>}
      <div className="col stagger">
        <div><span className="caps">{new Date().toLocaleDateString(lang, { weekday: 'long' })}{s.name ? ` · ${s.name}` : ''}</span><h1 className="greet">{launchGreeting()}</h1></div>
        <div className="glass card row between">
          <div><span className="caps">{t('streak')}</span><div className="num" style={{ fontSize: 44, color: 'var(--amber-ink)' }}>{s.streak}</div></div>
          <ArcRing pct={pct} />
        </div>
        <div className="glass card col today">
          <span className="caps">{t('todaySession')}{doneToday ? ' · done ✓' : ''}</span>
          <div className="split">
            {(['gym', 'home'] as const).map((k) => { const p = k === 'gym' ? gymPlan : homePlan; return (
              <div key={k} className="half">
                <b>{kindTitle(k)}</b>
                <span className="muted" style={{ fontSize: 12 }}>{p ? `Session ${Math.min(p.done + 1, 99)} · tap to continue` : 'Build your plan'}</span>
                <button className={`btn primary sm ${p ? 'glow' : ''}`} onClick={() => startPlanFlow(nav, s.plans, k)}><IconPlay />{p ? 'Continue' : 'Start'}</button>
              </div>) })}
          </div>
          <button className="btn block sm" onClick={() => nav.go({ n: 'today' })}>{"Today's plan"}</button>
        </div>
        {s.remote.settings.showCourses !== false && <div><div className="sec-h"><h3>{s.remote.settings.coursesTitle || 'VIP'}</h3><span className="muted">Included with Pro Yearly</span></div><Coverflow items={getCourses(s)} /></div>}
        {s.remote.settings.showQuick !== false && <div><div className="sec-h"><h3>{s.remote.settings.quickTitle || t('quick')}</h3></div><QuickGrid /></div>}
        <div><div className="sec-h"><h3>Programs</h3><button className="muted" style={{ background: 'none', border: 0 }} onClick={() => nav.go({ n: 'programs' })}>See all</button></div><HScroll>{getPrograms(s).map((p) => <ProgramCard key={p.id} p={p} />)}</HScroll></div>
      </div>
    </div>
  )
}

function ProgramCard({ p }: { p: ProgramX }) {
  const s = useStore(); const nav = useNav(); const { lang } = useT()
  const hue = (p.order * 53 + 200) % 360
  const tag = p.isFree ? 'Free' : p.freeDays ? `First ${p.freeDays} days free` : null
  return (
    <button className="pc course frame" style={{ ['--a' as string]: `hsl(${hue} 55% 34%)`, ['--b' as string]: `hsl(${(hue + 55) % 360} 70% 58%)` }} onClick={() => nav.go({ n: 'program', id: p.id })}>
      <div className="inner">
        <ArcArt t={0.12 + (p.order % 5) * 0.14} />
        <div className="course-shade" />
        <span className="pc-len">{p.unit === 'week' ? `${Math.round(p.days / 7)} weeks` : `${p.days} days`}</span>
        <span className="ctitle">{loc(p.title, lang)}</span>
        <span className="pc-blurb">{loc(p.blurb, lang)}</span>
        <span className="pc-foot">{tag ? <span className="pc-tag">{tag}</span> : !s.isPremium ? <LockBadge /> : <span className="pc-tag">Included</span>}<span className="go static">Open<IconArrow /></span></span>
      </div>
    </button>
  )
}

function Programs() {
  const s = useStore(); const nav = useNav(); const { t } = useT()
  return (
    <><PageHeader title={t('programs')} /><div className="screen">
      <div className="col stagger">
        <div><div className="sec-h"><h3>VIP</h3><span className="muted">Included with Pro Yearly</span></div><CourseRows /></div>
        <div><div className="sec-h"><h3>Glass Skin</h3><span className="muted">Free skincare guide</span></div><button className="glass card row between" onClick={() => nav.go({ n: 'glass' })}><span><b>Your daily routine</b><br /><span className="muted" style={{ fontSize: 13 }}>Morning and evening checklist, plus short lessons.</span></span><IconArrow /></button></div>
        <div><div className="sec-h"><h3>Programs</h3><span className="muted">Swipe for more</span></div><HScroll>{getPrograms(s).map((p) => <ProgramCard key={p.id} p={p} />)}</HScroll></div>
        <div><div className="sec-h"><h3>{t('quick')}</h3><span className="muted">Swipe for more</span></div><HScroll><QuickCards /></HScroll></div>
      </div></div></>
  )
}

function ProgramDetail({ id }: { id: string }) {
  const s = useStore(); const nav = useNav(); const { lang } = useT()
  const p = mergedPrograms(s.remote).find((x) => x.id === id)
  if (!p) return <div className="screen"><Top back /><Empty title="Program not found" text="Let's get you back." action="Programs" onAction={() => nav.tab('programs')} /></div>
  if (p.course) return <CourseHome p={p} />
  const c = p.course as ProgramX['course']
  const owned = !c || s.owned.includes(c.productId)
  const done = s.courseDone[p.id] ?? []
  const next = c ? nextCourseDay(p, done) : Math.min(s.programDay, p.days)
  const mins = p.phases[0]?.minutes
  return (
    <div className="screen"><Top back /><div className="col stagger">
      <div className="hero" style={c ? { ['--a' as string]: c.art[0], ['--b' as string]: c.art[1] } : undefined}>
        {p.coverUrl ? <Media url={p.coverUrl} className="hero-media" /> : <span className="course-num big">{p.days}</span>}
        <div className="course-shade" />
        <div className="hero-body"><span className="caps" style={{ color: 'rgba(255,255,255,.75)' }}>{p.days} {p.unit === 'week' ? 'days · weekly plan' : 'days'}{mins ? ` · about ${mins} min` : ''}</span><h1 style={{ fontSize: 30, color: '#fff' }}>{loc(p.title, lang)}</h1></div>
      </div>
      <p className="muted" style={{ margin: 0 }}>{loc(p.blurb, lang)}</p>
      <ProgramTheme p={p} />
      {c && !owned ? (
        <div className="glass card col" style={{ gap: 12 }}>
          <div className="row between"><div><span className="caps">VIP</span><div className="num" style={{ fontSize: 26 }}>Pro Yearly</div></div><span className="muted" style={{ textAlign: 'end', fontSize: 13 }}>Included with the yearly plan.<br />All {p.days} days unlock.</span></div>
          <button className="btn primary block" onClick={() => nav.go({ n: 'upgrade', id: 'y' })}>Get Pro Yearly</button>
        </div>
      ) : (
        <StartBar><button className="btn primary block wk-start" disabled={!owned && !c} onClick={() => (c ? openCourseDay(nav, p, next) : nav.go({ n: 'preview', id: p.id, day: next }))}><IconPlay />{c && done.length ? `Continue · Day ${next}` : `Start · Day ${next}`}</button></StartBar>
      )}
      {p.introVideoUrl && <Video url={p.introVideoUrl} poster={p.introPosterUrl} />}
      {p.phases.map((ph) => <div key={ph.name} className="glass card row between" style={{ padding: 16 }}><div><b>{ph.name}</b><div className="muted">Days {ph.from} to {ph.to}</div></div>{c?.kind !== 'skin' && <span className="muted">{ph.minutes} min</span>}</div>)}
      {!c && s.activeProgram !== p.id && !isProgramDayLocked(p, 1, s.isPremium) && <button className="btn block" onClick={() => setState({ activeProgram: p.id, programDay: 1 })}>Make this my program</button>}
      <h3>{c ? 'Your 30 days' : 'Calendar'}</h3>
      <div className="cal small" role="list">{Array.from({ length: p.days }, (_, k) => k + 1).map((d) => {
        const lk = isProgramDayLocked(p, d, s.isPremium, s.owned)
        const isDone = done.includes(d)
        return <button key={d} role="listitem" aria-label={`Day ${d}`} className={`${(c ? next === d && owned : s.activeProgram === p.id && s.programDay === d) ? 'cur' : ''} ${isDone ? 'done' : ''} ${isRestDay(p, d) ? 'rest' : ''}`}
          onClick={() => (lk ? (c ? nav.go({ n: 'upgrade', id: 'y' }) : nav.openUpgrade()) : c ? openCourseDay(nav, p, d) : nav.go({ n: 'preview', id: p.id, day: d }))}>{lk ? <IconLock /> : isDone ? <IconCheck /> : d}</button>
      })}</div></div></div>
  )
}

function Buy({ id }: { id: string }) {
  const s = useStore(); const p = mergedPrograms(s.remote).find((x) => x.id === id)
  if (!p?.course) return <Upgrade initial="y" />
  return <Upgrade initial="y" />
}

function SkinDayView({ id, day }: { id: string; day: number }) {
  return <SkinDayScreen id={id} day={day} />
}

function Preview({ r }: { r: Route }) {
  const s = useStore(); const nav = useNav(); const { t, lang } = useT()
  const exs = getExercises(s)
  const sess = sessionFor(r, s.level, exs)
  const qv = r.id!.startsWith('Q') ? getQuicks(s).find((q) => q.id === r.id) : undefined
  const prog = mergedPrograms(s.remote).find((p) => p.id === r.id)
  const rkey = `${r.id}:${r.day ?? 0}`; const rs = s.resume[rkey]
  const begin = () => nav.go({ ...r, n: 'player' })
  const sets = sess.items.reduce((n, it) => n + it.sets, 0)
  return (
    <>
      <WorkoutPage title={sess.restDay ? t('restDay') : sess.title} sub={sess.phase ?? 'Quick workout'} img={prog?.coverUrl || qv?.posterUrl || undefined} onBack={nav.back}
        chips={[{ icon: <IconClock />, text: `${sess.minutes} ${t('minutes')}` }, { icon: <IconDumbbell />, text: `${sess.items.length} moves` }, { icon: <IconRepeat />, text: `${sets} sets` }]}
        startLabel={rs ? `Continue · move ${rs.item + 1} of ${rs.total}` : qv ? 'Start Quick Workout' : 'Start Workout'} onStart={begin}
        startNote={<>{qv && <div className="row" style={{ gap: 8, marginBottom: 12, flexWrap: 'wrap' }}><button className="btn sm" onClick={() => document.querySelector('.wk-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Preview Exercises</button><button className="btn sm" onClick={nav.back}>Back to Quick Workouts</button></div>}{qv?.videoUrl && <Video url={qv.videoUrl} poster={qv.posterUrl} />}{rs && <button className="btn block" style={{ marginBottom: 10 }} onClick={() => setResume(rkey, null)}>Reset my progress here</button>}</>}>
        {sess.items.map((it, k) => { const e = exs.get(it.exId); const done = rs ? k < rs.item : false; return (
          <div key={k} className="wk-row" style={{ opacity: done ? 0.55 : 1, animationDelay: `${Math.min(k, 8) * 45}ms` }}><Thumb url={e?.videoUrl} poster={e?.posterUrl} label={it.exId} />
            <div style={{ flex: 1, minWidth: 0 }}><b>{e ? loc(e.name, lang) : it.exId}</b><div className="muted wk-meta"><IconClock />{it.sets} × {it.reps ? `${it.reps} reps` : `${it.seconds}s`}</div></div>
            <span className="wk-play" aria-hidden>{done ? <IconCheck /> : <IconPlay />}</span></div>) })}
      </WorkoutPage>
    </>
  )
}

function Run({ r }: { r: Route }) {
  const s = useStore()
  const sess = useMemo(() => sessionFor(r, s.level, getExercises(s)), []) // eslint-disable-line react-hooks/exhaustive-deps
  return <Player session={sess} meta={{ ...(r.id!.startsWith('Q') ? {} : { programId: r.id, day: r.day }), resumeKey: `${r.id}:${r.day ?? 0}` }} onExit={() => history.back()} />
}

function RunPlan({ r }: { r: Route }) {
  const s = useStore()
  const plan = s.plans.find((p) => p.id === r.id)
  const n = r.day ?? 1
  const sess = useMemo(() => (plan ? planSession(plan, n, s.level, getExercises(s)) : null), []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!plan || !sess) return <div className="screen"><Empty title="Plan not found" text="It may have been deleted." action="Go home" onAction={() => history.go(0)} /></div>
  return <Player session={sess} meta={{ planId: plan.id, day: n, resumeKey: planKey(plan.id, n) }} onExit={() => history.back()} />
}

const PERKS: { t: string; hot?: boolean }[] = [
  { t: 'Every program, start to finish', hot: true },
  { t: 'All Quick Workouts' },
  { t: 'Offline mode with video downloads', hot: true },
  { t: 'Full progress history and charts' },
]
function Upgrade({ initial }: { initial?: string }) {
  const s = useStore(); const nav = useNav()
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState<PlusKey>(initial === 'm' || initial === 'h' || initial === 'y' ? initial : 'y')
  const [pay, setPay] = useState(false)
  useEffect(() => setPay(false), [plan])
  const P = PLUS_PLANS[plan]
  const perMonth = P.price / P.months
  const save = Math.round((1 - perMonth / PLUS_PLANS.m.price) * 100)
  const refresh = async () => { setBusy(true); await refreshAuth(); setBusy(false); setMsg('Status refreshed.') }
  const cont = () => {
    if (!s.signedIn) { location.href = loginUrl(`/?upgrade=1&plan=${plan}`); return }
    setPay(true)
    window.setTimeout(() => document.getElementById('pay')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }
  return (
    <div className="screen nobar"><Top back /><div className="col stagger">
      <div style={{ textAlign: 'center' }}>
        <span className="caps">Pro</span>
        <div className="price" key={plan}><sup>$</sup><span className="num">{P.price.toFixed(2)}</span></div>
        <div className="muted">for {P.label}{P.months > 1 ? ` · about $${perMonth.toFixed(2)} a month` : ''}</div>
        {save > 0 && <span className="save-chip" key={`s${plan}`}>Save {save}%</span>}
      </div>
      <Segmented label="Plan length" value={plan} onChange={setPlan} options={[{ k: 'm', label: '1 mo' }, { k: 'h', label: '6 mo' }, { k: 'y', label: '12 mo', badge: 'Most popular' }]} />
      <div className="glass card col perks" style={{ gap: 4 }}>
        {PERKS.map((b) => <div key={b.t} className={`perk ${b.hot ? 'hot' : ''}`}><i><IconCheck /></i><span>{b.t}</span></div>)}
        <span className="muted" style={{ fontSize: 12, marginTop: 6 }}>Courses are bought separately and stay yours.</span>
      </div>
      {s.isPremium ? <div className="glass card col"><b>You're on Pro ✓</b><a className="btn block" href="https://whop.com/@me/settings/memberships/" target="_blank" rel="noreferrer">Manage subscription</a></div>
        : <button className="btn primary block shine big" onClick={cont}><span>{s.signedIn ? `Continue · $${P.price.toFixed(2)}` : 'Sign in to continue'}</span></button>}
      {!s.isPremium && !s.signedIn && <span className="muted" style={{ textAlign: 'center', fontSize: 13 }}>Your plan attaches to your Whop account, so it works on every device.</span>}
      {pay && s.signedIn && !s.isPremium && <div id="pay" key={plan}><Pay plan={P.plan} returnUrl={`${location.origin}/?upgraded=1`} /></div>}
      {msg && <p className="muted" role="status" style={{ margin: 0 }}>{msg}</p>}
      {busy ? <LoadingPill text="Checking" /> : <button className="btn block" onClick={refresh}>Restore / refresh status</button>}
      <button className="btn block" onClick={nav.back}>Maybe later</button></div></div>
  )
}

function UpgradeSheet({ onClose, onMore }: { onClose: () => void; onMore: () => void }) {
  return <Sheet label="Pro" onClose={onClose}><h3>This one's part of Pro</h3><p className="muted" style={{ margin: 0 }}>Your free workouts stay free. Take a look whenever you like.</p><button className="btn primary block" onClick={onMore}>See what's included</button></Sheet>
}

function LevelSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const th = s.xpConfig.thresholds; const nextL = LEVELS[s.level + 1]
  const pct = th[s.level + 1] ? ((s.xp - th[s.level]) / (th[s.level + 1] - th[s.level])) * 100 : 100
  const freezeReady = !s.freezeLastUsed || (Date.now() - Date.parse(s.freezeLastUsed)) / 864e5 >= 7
  return <Sheet label="Level" onClose={onClose}>
    <span className="caps">Your level</span><div className="row" style={{ gap: 14 }}><LevelIcon level={s.level} size={44} /><h2 style={{ fontSize: 34 }}>{LEVELS[s.level]}</h2></div>
    <div className="bar"><i style={{ width: `${Math.max(2, pct)}%` }} /></div>
    <span className="muted">{nextL ? `${th[s.level + 1] - s.xp} XP to ${nextL}` : 'You are at the top.'}</span>
    <div className="row between"><span>{s.streak} day streak</span><span className="muted">Streak Freeze {freezeReady ? 'ready' : 'used this week'}</span></div>
    <p className="muted" style={{ margin: 0 }}>Streaks break. Comebacks are the real flex.</p>
  </Sheet>
}

export function App() {
  return <AppInner />
}
