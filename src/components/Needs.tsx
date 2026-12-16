import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import '../styles/needs.css'
import { myOrders, planLive, verifyOrder } from '../lib/api'
import { money, needsCtx, publishedProducts, when, type Live, type OrderRow, type ProductIcon, type ProductRec } from '../lib/learn'
import { setState, useStore } from '../lib/store'
import { AuthButtons, BackBtn, useNav } from './ui'
import { IconBookmark, IconCart, IconCheck } from './icons'
import { Pay } from './Pay'

// ---------- data helpers ----------
const liveCache = new Map<string, { at: number; v: Live }>()
/** Real price and stock from the server, cached for a minute. */
export function useLive(planIds: string[]) {
  const key = [...new Set(planIds.filter(Boolean))].sort().join(',')
  const [live, setLive] = useState<Record<string, Live>>(() => Object.fromEntries([...liveCache].map(([k, v]) => [k, v.v])))
  const [state, setStateL] = useState<'loading' | 'ready' | 'error'>(key ? 'loading' : 'ready')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!key) { setStateL('ready'); return }
    const ids = key.split(',').filter((id) => !liveCache.has(id) || Date.now() - liveCache.get(id)!.at > 60000)
    if (!ids.length) { setLive(Object.fromEntries(key.split(',').map((id) => [id, liveCache.get(id)!.v]))); setStateL('ready'); return }
    let off = false; setStateL('loading')
    planLive({ data: { ids } }).then((r) => { if (off) return; Object.entries(r).forEach(([k, v]) => liveCache.set(k, { at: Date.now(), v })); setLive((p) => ({ ...p, ...r })); setStateL('ready') }).catch(() => { if (!off) setStateL('error') })
    return () => { off = true }
  }, [key, tick])
  return { live, state, retry: () => setTick((t) => t + 1) }
}
const track = (name: string, props?: Record<string, unknown>) => { try { (window as unknown as { whop?: { track?: (n: string, p?: unknown) => void } }).whop?.track?.(name, props) } catch { /* analytics unavailable */ } }
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [id, ...list])
const seen = (id: string) => setState((s) => ({ viewed: [id, ...s.viewed.filter((x) => x !== id)].slice(0, 20) }), true)
const planIdsOf = (p: ProductRec) => (p.variants.length ? p.variants.map((v) => v.planId) : [p.planId]).filter(Boolean)
const hasPlan = (p: ProductRec) => planIdsOf(p).length > 0
/** Live price when Whop answered, otherwise the seed price. */
const priceOf = (p: ProductRec, l?: Live) => (l?.ok ? money(l.amount, l.currency) : p.price ? money(p.price, 'usd') : 'Price soon')
const stockText = (p: ProductRec, l?: Live) => {
  if (l?.ok) return l.inStock ? 'In stock' : 'Out of stock'
  if (p.kind === 'digital') return 'Instant download'
  if (p.stock == null) return 'Stock info soon'
  return p.stock === 0 ? 'Out of stock' : p.stock < 15 ? `Only ${p.stock} left` : 'In stock'
}

// ---------- art ----------
const GLYPH: Record<ProductIcon, ReactNode> = {
  tub: <><rect x="20" y="22" width="24" height="30" rx="5" /><rect x="22" y="14" width="20" height="8" rx="3" /><path d="M26 34h12M26 41h8" /></>,
  dumbbell: <><rect x="8" y="24" width="8" height="16" rx="2" /><rect x="48" y="24" width="8" height="16" rx="2" /><rect x="16" y="20" width="6" height="24" rx="2" /><rect x="42" y="20" width="6" height="24" rx="2" /><path d="M22 32h20" /></>,
  kettlebell: <><path d="M22 28a10 10 0 0 1 20 0" /><circle cx="32" cy="40" r="14" /></>,
  bands: <><path d="M10 40c0-14 10-22 22-22s22 8 22 22" /><path d="M16 44c0-10 7-16 16-16s16 6 16 16" /><path d="M8 44h8M48 44h8" /></>,
  rope: <><path d="M16 18v10M48 18v10" /><rect x="13" y="26" width="6" height="14" rx="3" /><rect x="45" y="26" width="6" height="14" rx="3" /><path d="M16 40c0 16 32 16 32 0" /></>,
  mat: <><rect x="14" y="14" width="22" height="36" rx="4" /><path d="M36 20c8 0 14 3 14 8s-6 8-14 8" /><path d="M20 22h10M20 30h10" /></>,
  bar: <><path d="M10 22h44" /><path d="M14 22v22M50 22v22" /><path d="M26 22v8M38 22v8" /></>,
  wheel: <><circle cx="32" cy="34" r="16" /><circle cx="32" cy="34" r="4" /><path d="M12 34h8M44 34h8" /></>,
  roller: <><rect x="10" y="22" width="44" height="20" rx="10" /><path d="M22 22v20M32 22v20M42 22v20" /></>,
  bottle: <><rect x="22" y="22" width="20" height="30" rx="6" /><rect x="26" y="12" width="12" height="10" rx="3" /><path d="M22 34h20" /></>,
  gloves: <><path d="M20 50V28a3 3 0 0 1 6 0v-6a3 3 0 0 1 6 0v-2a3 3 0 0 1 6 0v6a3 3 0 0 1 6 0v16c0 6-4 10-10 10h-4c-6 0-10-4-10-10z" /></>,
  straps: <><path d="M12 22c10-8 30-8 40 0" /><path d="M12 36c10-8 30-8 40 0" /><path d="M12 22v14M52 22v14" /></>,
  book: <><path d="M12 14h18a4 4 0 0 1 4 4v32a4 4 0 0 0-4-4H12z" /><path d="M52 14H34v36a4 4 0 0 1 4-4h14z" /></>,
  tube: <><path d="M22 14h20l-2 34H24z" /><path d="M26 48v6h12v-6" /></>,
  pills: <><rect x="10" y="24" width="30" height="14" rx="7" transform="rotate(-30 25 31)" /><circle cx="44" cy="42" r="8" /></>,
  drop: <><path d="M32 12c10 14 16 22 16 30a16 16 0 0 1-32 0c0-8 6-16 16-30z" /><path d="M24 42a8 8 0 0 0 8 8" /></>,
  sun: <><circle cx="32" cy="32" r="10" /><path d="M32 10v6M32 48v6M10 32h6M48 32h6M16 16l4 4M44 44l4 4M48 16l-4 4M20 44l-4 4" /></>,
}
export function ProductArt({ p, small, big }: { p: ProductRec; small?: boolean; big?: boolean }) {
  const [a, b] = p.tone ?? ['#b7b0ff', '#7b6cff']
  if (p.images[0]) return <span className="nd-art" style={{ backgroundImage: `url("${p.images[0]}")` }} role="img" aria-label={p.name} />
  return (
    <span className="nd-art" style={{ background: `linear-gradient(145deg, ${a}, ${b})` }} role="img" aria-label={p.name}>
      <svg viewBox="0 0 64 64" width={small ? 26 : big ? 120 : 56} height={small ? 26 : big ? 120 : 56} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{GLYPH[p.icon ?? 'tub']}</svg>
    </span>
  )
}

// ---------- cards ----------
function ProductCard({ p, live }: { p: ProductRec; live?: Live }) {
  const nav = useNav(); const s = useStore(); const saved = s.savedProducts.includes(p.id)
  return (
    <div className="nd-card">
      <div className="nd-tile">
        <button className="nd-open" aria-label={`Open ${p.name}`} onClick={() => nav.go({ n: 'product', id: p.id })}><ProductArt p={p} /></button>
        <button className="nd-save" aria-label={saved ? 'Remove from saved' : 'Save product'} aria-pressed={saved} onClick={() => { setState({ savedProducts: toggle(s.savedProducts, p.id) }); if (!saved) track('product_saved', { id: p.id }) }}><IconBookmark /></button>
      </div>
      <span className="nd-name">{p.name}</span>
      <b className="nd-price">{priceOf(p, live)}</b>
      <button className="nd-go" onClick={() => nav.go({ n: 'product', id: p.id })}>Continue</button>
    </div>
  )
}
const Empty2 = ({ title, text, action, on }: { title: string; text: string; action?: string; on?: () => void }) => <div className="glass card col" style={{ gap: 6, textAlign: 'center', alignItems: 'center' }}><b>{title}</b><span className="muted" style={{ fontSize: 14 }}>{text}</span>{action && <button className="btn sm" onClick={on}>{action}</button>}</div>
const LiveNote = ({ state, retry }: { state: string; retry: () => void }) => (state === 'error' ? <div role="alert" className="glass card row between"><span style={{ fontSize: 13 }}>Live prices could not be loaded. Showing list prices.</span><button className="btn sm" onClick={retry}>Try again</button></div> : null)
const CartBtn = () => {
  const nav = useNav(); const s = useStore()
  return <button className="icon-btn" aria-label={`Cart, ${s.cart.length} items`} onClick={() => nav.go({ n: 'cart' })} style={{ position: 'relative', flex: 'none' }}><IconCart />{s.cart.length > 0 && <i className="nd-badge">{s.cart.length}</i>}</button>
}

// ---------- hub ----------
const TABS = [['best', 'Best Sellers'], ['all', 'All Products'], ['saved', 'Saved'], ['orders', 'Orders']] as const
export function Needs() {
  const s = useStore()
  const [tab, setTabS] = useState(needsCtx.tab)
  const rowRef = useRef<HTMLDivElement>(null)
  const [ind, setInd] = useState({ x: 0, w: 0 })
  const setTab = (t: string) => { needsCtx.tab = t; setTabS(t) }
  useLayoutEffect(() => {
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)
    if (el) { setInd({ x: el.offsetLeft, w: el.offsetWidth }); el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }
  }, [tab])
  useEffect(() => { track('needs_shop_opened') }, [])
  const products = useMemo(() => publishedProducts(s.remote.products), [s.remote.products])
  const best = useMemo(() => products.filter((p) => p.best || p.featured), [products])
  const saved = useMemo(() => s.savedProducts.map((id) => products.find((p) => p.id === id)).filter((p): p is ProductRec => !!p), [s.savedProducts, products])
  const list = tab === 'best' ? (best.length ? best : products) : tab === 'saved' ? saved : products
  const { live, state, retry } = useLive(list.flatMap(planIdsOf))
  const heading = tab === 'best' ? 'Best Sellers' : tab === 'all' ? 'Products' : tab === 'saved' ? 'Saved' : 'Your orders'
  return (
    <div className="screen nd"><div className="col" style={{ gap: 14 }}>
      <div className="row between"><div><h1 style={{ fontSize: 28 }}>My Needs</h1><p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Fuel, gear and skin care for your routine.</p></div><CartBtn /></div>
      <div className="nd-tabs" role="tablist" aria-label="My Needs" ref={rowRef}>
        <span className="nd-ind" style={{ transform: `translateX(${ind.x}px)`, width: ind.w }} aria-hidden />
        {TABS.map(([k, l]) => <button key={k} data-tab={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div key={tab} className="col nd-pane" style={{ gap: 12 }}>
        <div className="row between"><h2 className="nd-h">{heading}</h2>{tab !== 'orders' && <span className="muted" style={{ fontSize: 13 }}>{list.length} items</span>}</div>
        {tab === 'orders' ? <OrdersView /> : <>
          <LiveNote state={state} retry={retry} />
          <div className="nd-grid">{list.map((p) => <ProductCard key={p.id} p={p} live={live[p.variants[0]?.planId ?? p.planId]} />)}</div>
          {!list.length && (tab === 'saved' ? <Empty2 title="Nothing saved yet" text="Tap the bookmark on a product to keep it here." action="Browse products" on={() => setTab('all')} /> : <Empty2 title="No products yet" text="Check back soon." />)}
        </>}
      </div>
    </div></div>
  )
}

// ---------- product ----------
export function ProductPage({ id }: { id: string }) {
  const nav = useNav(); const s = useStore()
  const p = useMemo(() => publishedProducts(s.remote.products).find((x) => x.id === id), [s.remote.products, id])
  const [vi, setVi] = useState(0)
  useEffect(() => { if (p) seen(id) }, [id, !!p]) // eslint-disable-line react-hooks/exhaustive-deps
  const { live, state, retry } = useLive(p ? planIdsOf(p) : [])
  const plan = p ? (p.variants[vi]?.planId ?? p.planId) : ''
  const l = live[plan]
  useEffect(() => { if (p) track('view_content', { product_id: p.productId, variant_id: plan, value: l?.ok ? l.amount : p.price, currency: 'usd' }) }, [id, plan]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <div className="screen"><div className="topbar"><BackBtn onClick={nav.back} /></div><Empty2 title="This product isn't available" text="It may have been removed." action="Back" on={() => nav.back()} /></div>
  const canBuy = !!plan && !!l?.ok && l.inStock
  const saved = s.savedProducts.includes(p.id)
  const inCart = s.cart.some((c) => c.pid === p.id)
  const addToCart = () => { if (!inCart) { setState({ cart: [...s.cart, { pid: p.id, variant: plan }] }); track('add_to_cart', { product_id: p.productId, variant_id: plan, value: l?.amount, currency: l?.currency }) } }
  const buyNow = () => { addToCart(); needsCtx.total = 1; needsCtx.step = 0; nav.go({ n: 'checkout', id: p.id, from: plan }) }
  const gallery = p.images.length > 1
  return (
    <div className="screen nobar nd"><div className="col" style={{ gap: 14 }}>
      <div className="row between"><BackBtn onClick={nav.back} /><div className="row" style={{ gap: 8 }}><CartBtn /><button className="btn sm" aria-pressed={saved} onClick={() => { setState({ savedProducts: toggle(s.savedProducts, p.id) }); if (!saved) track('product_saved', { id: p.id }) }}><IconBookmark />{saved ? 'Saved' : 'Save'}</button></div></div>
      {gallery ? <div className="nd-gallery">{p.images.map((u, i) => <img key={u} src={u} alt={`${p.name} ${i + 1}`} loading={i ? 'lazy' : undefined} />)}</div> : <div className="nd-hero"><ProductArt p={p} big /></div>}
      <div data-whop-product-id={p.productId || undefined} data-whop-variant-id={plan || undefined} data-whop-price={l?.ok ? l.amount : p.price} data-whop-currency="usd">
        <span className="caps">{p.kind === 'digital' ? 'Digital' : 'Physical'}</span><h1 style={{ fontSize: 26 }}>{p.name}</h1>
        <div style={{ fontSize: 20, marginTop: 6 }}><b>{priceOf(p, l)}</b><span className="muted" style={{ fontSize: 13 }}> · {stockText(p, l)}</span></div></div>
      <LiveNote state={state} retry={retry} />
      {p.variants.length > 0 && <div className="col" style={{ gap: 6 }}><span className="caps">Option</span><div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{p.variants.map((v, i) => <button key={v.planId} className="chip" aria-pressed={vi === i} onClick={() => setVi(i)}>{v.name}</button>)}</div></div>}
      {p.description && <p style={{ margin: 0, lineHeight: 1.55 }}>{p.description}</p>}
      {p.specs.length > 0 && <div className="glass card col" style={{ gap: 6 }}><span className="caps">Specifications</span>{p.specs.map((x) => <div key={x.k} className="row between"><span className="muted">{x.k}</span><b style={{ textAlign: 'end' }}>{x.v}</b></div>)}</div>}
      {p.shipping && <div className="glass card col" style={{ gap: 4 }}><span className="caps">Delivery</span><span>{p.shipping}</span>{p.kind !== 'digital' && <span className="muted" style={{ fontSize: 12 }}>Your shipping address is collected at checkout.</span>}</div>}
      <span className="muted" style={{ fontSize: 12 }}>Supplements are not medical treatments. Check labels and ask a professional if you have a health condition.</span>
      <div className="nd-bar">
        {!hasPlan(p) ? <button className="btn block" disabled>Coming soon</button>
          : canBuy ? <><button className="btn" onClick={() => { if (inCart) nav.go({ n: 'cart' }); else addToCart() }}>{inCart ? 'In cart, view' : 'Add to cart'}</button><button className="btn primary" onClick={buyNow}>Buy now</button></>
          : <button className="btn block" disabled>{state === 'loading' ? 'Checking availability…' : l?.ok && !l.inStock ? 'Out of stock' : 'Unavailable'}</button>}
      </div>
    </div></div>
  )
}

// ---------- cart ----------
export function CartPage() {
  const nav = useNav(); const s = useStore()
  const products = useMemo(() => publishedProducts(s.remote.products), [s.remote.products])
  const lines = s.cart.map((c) => ({ c, p: products.find((x) => x.id === c.pid) })).filter((x): x is { c: { pid: string; variant: string }; p: ProductRec } => !!x.p)
  const { live, state, retry } = useLive(lines.map((x) => x.c.variant))
  const total = lines.reduce((n, x) => n + (live[x.c.variant]?.ok ? live[x.c.variant].amount : x.p.price ?? 0), 0)
  const cur = lines.map((x) => live[x.c.variant]?.currency).find(Boolean) ?? 'usd'
  const ready = lines.filter((x) => live[x.c.variant]?.ok && live[x.c.variant].inStock)
  const remove = (pid: string, v: string) => { setState({ cart: s.cart.filter((c) => !(c.pid === pid && c.variant === v)) }); track('remove_from_cart', { id: pid }) }
  const changeVariant = (pid: string, from: string, to: string) => setState({ cart: s.cart.map((c) => (c.pid === pid && c.variant === from ? { ...c, variant: to } : c)).filter((c, i, arr) => arr.findIndex((d) => d.pid === c.pid && d.variant === c.variant) === i) })
  const start = (first: { c: { pid: string; variant: string } }) => { needsCtx.total = ready.length; needsCtx.step = 0; track('initiate_checkout', { value: total, currency: cur }); nav.go({ n: 'checkout', id: first.c.pid, from: first.c.variant }) }
  return (
    <div className="screen nobar nd"><div className="col" style={{ gap: 12 }}>
      <div className="row between"><BackBtn onClick={nav.back} /><button className="btn sm" onClick={() => nav.go({ n: 'orders' })}>My orders</button></div>
      <h1 style={{ fontSize: 28 }}>Cart</h1>
      {!s.signedIn && lines.length > 0 && <div className="glass card" style={{ fontSize: 13 }}>Your cart is saved on this device. Sign in to check out.</div>}
      <LiveNote state={state} retry={retry} />
      {lines.map(({ c, p }) => { const l = live[c.variant]; const ok = !!l?.ok && l.inStock; return (
        <div key={c.pid + c.variant} className="glass card col" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 12 }}><span className="nd-thumb"><ProductArt p={p} small /></span>
            <div style={{ flex: 1, minWidth: 0 }}><b>{p.name}</b><div><b>{priceOf(p, l)}</b><span className="muted" style={{ fontSize: 12 }}> · {stockText(p, l)}</span></div></div></div>
          {p.variants.length > 1 && <select className="input" value={c.variant} onChange={(e) => changeVariant(c.pid, c.variant, e.target.value)} aria-label="Option">{p.variants.map((v) => <option key={v.planId} value={v.planId}>{v.name}</option>)}</select>}
          {l && !ok && <span role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>{l.ok ? "This item is out of stock and can't be bought right now." : 'This item is no longer available.'}</span>}
          <div className="row" style={{ gap: 8 }}><button className="btn sm" onClick={() => nav.go({ n: 'product', id: p.id })}>Details</button><button className="btn sm" onClick={() => remove(c.pid, c.variant)}>Remove</button></div>
        </div>) })}
      {!lines.length && <Empty2 title="Your cart is empty" text="Products you add show up here." action="Continue shopping" on={() => { needsCtx.tab = 'all'; nav.tab('needs') }} />}
      {lines.length > 0 && <div className="glass card col" style={{ gap: 8 }}>
        <div className="row between"><span className="muted">Estimated total</span><b className="num">{money(total, cur)}</b></div>
        <span className="muted" style={{ fontSize: 12 }}>Whop checks out one product at a time. With several items you pay for them one after another, and the app shows which item you are on. Shipping and tax are calculated at checkout.</span>
        {!s.signedIn ? <AuthButtons to="/" /> : <button className="btn primary block" disabled={!ready.length} onClick={() => start(ready[0])}>{ready.length > 1 ? `Checkout, item 1 of ${ready.length}` : 'Checkout'}</button>}
      </div>}
      {s.cart.length > lines.length && <button className="btn" onClick={() => setState({ cart: lines.map((x) => x.c) })}>Remove unavailable items</button>}
    </div></div>
  )
}

// ---------- checkout ----------
export function CheckoutPage({ id, plan }: { id: string; plan?: string }) {
  const nav = useNav(); const s = useStore()
  const p = useMemo(() => publishedProducts(s.remote.products).find((x) => x.id === id), [s.remote.products, id])
  const planId = plan && /^plan_\w+$/.test(plan) ? plan : p ? planIdsOf(p)[0] ?? '' : ''
  const { live, state, retry } = useLive(planId ? [planId] : [])
  const l = live[planId]
  useEffect(() => { if (p && planId) track('initiate_checkout', { product_id: p.productId, variant_id: planId, value: l?.ok ? l.amount : p.price, currency: 'usd' }) }, [id, planId]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !planId) return <div className="screen"><div className="topbar"><BackBtn onClick={nav.back} /></div><Empty2 title="Nothing to check out" text="This item isn't available." action="Back to cart" on={() => nav.go({ n: 'cart' })} /></div>
  const ok = !!l?.ok && l.inStock
  const multi = needsCtx.total > 1
  return (
    <div className="screen nobar nd"><div className="col" style={{ gap: 12 }}>
      <div className="row between"><BackBtn onClick={nav.back} />{multi && <span className="nd-step">Item {Math.min(needsCtx.step + 1, needsCtx.total)} of {needsCtx.total}</span>}</div>
      <h1 style={{ fontSize: 28 }}>Checkout</h1>
      <div className="glass card row" style={{ gap: 12 }}><span className="nd-thumb"><ProductArt p={p} small /></span><div style={{ flex: 1, minWidth: 0 }}><b>{p.name}</b><div><b>{priceOf(p, l)}</b><span className="muted" style={{ fontSize: 12 }}> · {stockText(p, l)}</span></div></div></div>
      <LiveNote state={state} retry={retry} />
      {state === 'loading' && !l && <span className="muted" role="status">Checking availability…</span>}
      {l && !ok && <div role="alert" className="glass card col"><b>{l.ok ? 'Out of stock' : 'Unavailable'}</b><span className="muted">This item can't be bought right now.</span><button className="btn" onClick={() => nav.go({ n: 'cart' })}>Back to cart</button></div>}
      {ok && (s.signedIn
        ? <div><Pay key={planId} plan={planId} returnUrl={`${location.origin}/?order=${p.id}&plan=${planId}`} /><span className="muted" style={{ fontSize: 12 }}>Payment is processed by Whop. Your order is confirmed only after Whop reports the payment as paid.{p.kind !== 'digital' ? ' You enter your shipping address in the form above.' : ''}</span></div>
        : <div className="glass card col"><b>Sign in to pay</b><span className="muted">Your order is tied to your account so you can find it later.</span><AuthButtons to={`/?order_start=${p.id}`} /></div>)}
      <button className="btn block" onClick={() => nav.go({ n: 'cart' })}>Back to cart</button>
    </div></div>
  )
}

// ---------- orders ----------
const STATUS_TEXT: Record<string, string> = { paid: 'Paid', pending: 'Pending', open: 'Awaiting payment', void: 'Canceled', uncollectible: 'Failed', unresolved: 'Needs attention', authorized: 'Authorized' }
export function OrdersView() {
  const s = useStore()
  const [rows, setRows] = useState<OrderRow[] | null>(null); const [err, setErr] = useState(false); const [open, setOpen] = useState('')
  const load = useCallback(() => { setErr(false); setRows(null); myOrders().then(setRows).catch(() => setErr(true)) }, [])
  useEffect(() => { if (s.signedIn) load() }, [s.signedIn, load])
  return <>
    {!s.signedIn && <div className="glass card col"><b>Sign in to see your orders</b><AuthButtons to="/" /></div>}
    {s.signedIn && !rows && !err && <span className="muted" role="status">Loading your orders…</span>}
    {err && <div role="alert" className="glass card row between"><span>Orders could not be loaded.</span><button className="btn sm" onClick={load}>Try again</button></div>}
    {rows?.map((o) => (
      <button key={o.id} className="glass card col" style={{ gap: 4, textAlign: 'start' }} onClick={() => setOpen(open === o.id ? '' : o.id)}>
        <div className="row between"><b>{o.productTitle || 'Order'}</b><b>{money(o.amount, o.currency)}</b></div>
        <div className="row between"><span className="muted" style={{ fontSize: 13 }}>{when(Date.parse(o.createdAt))}</span><span style={{ fontSize: 13 }}>{STATUS_TEXT[o.status] ?? o.status}</span></div>
        {open === o.id && <div className="col" style={{ gap: 2, marginTop: 6, fontSize: 13 }}><span>Order {o.id}</span><span>Payment: {STATUS_TEXT[o.status] ?? o.status}</span><span>Shipping: {o.tracking === 'unknown' ? 'No tracking information yet.' : o.tracking.replace(/_/g, ' ')}</span></div>}
      </button>))}
    {rows && !rows.length && <Empty2 title="No orders yet" text="Your purchases from My Needs will appear here." />}
  </>
}
export function OrdersPage() {
  const nav = useNav()
  return <div className="screen nobar nd"><div className="col" style={{ gap: 12 }}><BackBtn onClick={nav.back} /><h1 style={{ fontSize: 28 }}>My orders</h1><OrdersView /></div></div>
}

export function OrderResult({ id }: { id: string; from?: string }) {
  const nav = useNav(); const s = useStore()
  const [res, setRes] = useState<null | { verified: boolean; order: OrderRow | null }>(null); const [err, setErr] = useState(false); const tries = useRef(0)
  const p = useMemo(() => publishedProducts(s.remote.products).find((x) => x.id === id), [s.remote.products, id])
  const check = useCallback(() => { setErr(false); verifyOrder({ data: { productId: p?.productId ?? id } }).then((r) => { setRes(r); if (r.verified) { track('payment_completed', { id }); setState((st) => ({ cart: st.cart.filter((c) => c.pid !== id) })) } }).catch(() => setErr(true)) }, [id, p?.productId])
  useEffect(() => { if (s.signedIn && (p || id)) check() }, [s.signedIn, check]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (res && !res.verified && tries.current < 4) { tries.current++; const t = window.setTimeout(check, 2500); return () => window.clearTimeout(t) } }, [res, check])
  const leftover = s.cart.filter((c) => c.pid !== id && publishedProducts(s.remote.products).some((x) => x.id === c.pid))
  const next = () => { needsCtx.step += 1; if (needsCtx.total < needsCtx.step + 1) needsCtx.total = needsCtx.step + leftover.length; nav.go({ n: 'checkout', id: leftover[0].pid, from: leftover[0].variant }) }
  const shop = () => { needsCtx.tab = 'all'; nav.tab('needs') }
  return (
    <div className="screen nobar nd"><div className="col" style={{ gap: 14, alignItems: 'center', textAlign: 'center', paddingTop: 30 }}>
      {!s.signedIn && <div className="glass card col"><b>Sign in to see your order</b><AuthButtons to="/" /></div>}
      {s.signedIn && !res && !err && <span className="muted" role="status">Confirming your payment…</span>}
      {err && <div role="alert" className="glass card col"><b>We couldn't confirm your payment yet.</b><span className="muted">Nothing is lost. Try again in a moment.</span><button className="btn primary" onClick={check}>Try again</button></div>}
      {res?.verified && res.order && <>
        <span className="nd-done"><IconCheck /></span>
        <h1 style={{ fontSize: 26 }}>Order confirmed</h1>
        <div className="glass card col" style={{ gap: 6, textAlign: 'start', width: '100%' }}>
          <div className="row between"><span className="muted">Order</span><b style={{ fontSize: 13 }}>{res.order.id}</b></div>
          <div className="row between"><span className="muted">Item</span><b>{res.order.productTitle || p?.name}</b></div>
          <div className="row between"><span className="muted">Payment</span><b>Paid</b></div>
          <div className="row between"><span className="muted">Total</span><b>{money(res.order.amount, res.order.currency)}</b></div>
          <span className="muted" style={{ fontSize: 13 }}>{res.order.tracking === 'unknown' ? 'Shipping updates will appear in My orders when the seller adds tracking.' : `Shipping: ${res.order.tracking.replace(/_/g, ' ')}`}</span>
        </div>
        {leftover.length > 0 && <button className="btn primary block" onClick={next}>Pay for next item ({leftover.length} left)</button>}
        <button className={`btn block ${leftover.length ? '' : 'primary'}`} onClick={shop}>Continue shopping</button>
        <button className="btn block" onClick={() => nav.go({ n: 'orders' })}>View my orders</button></>}
      {res && !res.verified && <div className="glass card col" style={{ width: '100%' }}><b>{res.order ? `Payment status: ${STATUS_TEXT[res.order.status] ?? res.order.status}` : 'No payment found yet'}</b><span className="muted">{res.order ? 'We only confirm an order after Whop reports it as paid.' : 'If you just paid, it can take a few seconds to appear.'}</span><button className="btn" onClick={check}>Check again</button><button className="btn" onClick={shop}>Back to shop</button></div>}
    </div></div>
  )
}
