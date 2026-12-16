import { useCallback, useEffect, useState } from 'react'
import { adminCreateProduct, adminOrders, getSite, seedShopProducts } from '../../lib/api'
import { SEED_PRODUCTS, mergeProducts, money, when, type OrderRow, type ProductRec } from '../../lib/learn'
import { applyRemote, useStore } from '../../lib/store'
import { normalizeRemote } from '../../lib/remote'
import { Field, MediaSlot, useSaver } from './kit'
import { ProductArt } from '../Needs'

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function StoreAdmin() {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const [sel, setSel] = useState<string | null>(null); const [q, setQ] = useState('')
  const [seeding, setSeeding] = useState(false); const [msg, setMsg] = useState('')
  const all = mergeProducts(s.remote.products)
  const list = all.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
  const unlinked = SEED_PRODUCTS.filter((x) => !s.remote.products[x.id]?.planId).length
  if (sel) return <ProductEditor id={sel} onClose={() => setSel(null)} />
  const create = async () => { const id = uid('p'); const now = Date.now(); const rec: ProductRec = { id, name: 'New product', description: '', images: [], productId: '', planId: '', variants: [], specs: [], status: 'draft', kind: 'physical', price: 0, createdAt: now, updatedAt: now }; if (await save({ products: { [id]: rec } })) setSel(id) }
  const seed = async () => {
    setSeeding(true); setMsg(''); let made = 0; const failed: string[] = []
    try {
      for (let i = 0; i < 6; i++) {
        const r = await seedShopProducts(); made += r.created; failed.push(...r.failed)
        if (!r.remaining || (!r.created && r.failed.length)) break
      }
      applyRemote(normalizeRemote(await getSite()))
      setMsg(`Created ${made} product${made === 1 ? '' : 's'} on Whop.${failed.length ? ` Could not create: ${failed.join(', ')}.` : ''}`)
    } catch (e) { setMsg((e as Error).message || 'Could not create products on Whop.') } finally { setSeeding(false) }
  }
  return <><div className="row between"><h1>Shop</h1><button className="btn primary" onClick={create}>+ New product</button></div>{note}
    <section className="glass card col" style={{ gap: 8 }}><b>{unlinked ? `${unlinked} of ${SEED_PRODUCTS.length} starter products are not on Whop yet` : 'All starter products are on Whop'}</b>
      <span className="muted" style={{ fontSize: 13 }}>Creates a Whop product and a one-time price for every starter product that has no price link yet. Until then, shoppers see "Coming soon" instead of a Buy button.</span>
      <button className="btn" disabled={seeding || !unlinked} onClick={seed}>{seeding ? 'Creating…' : 'Create all products on Whop'}</button>
      {msg && <span role="status" style={{ fontSize: 13 }}>{msg}</span>}</section>
    <input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
    <div className="adm-cards">{list.map((p) => <button key={p.id} className="glass adm-ex" onClick={() => setSel(p.id)}><div className="adm-th"><ProductArt p={p} small /></div><div className="col" style={{ gap: 2, minWidth: 0, textAlign: 'start' }}><b className="adm-name">{p.name}</b><span className="muted" style={{ fontSize: 12 }}>{p.price ? money(p.price, 'usd') : 'No price'} · {p.status}</span><span className="muted" style={{ fontSize: 11 }}>{p.planId || p.variants.length ? 'Linked to Whop' : 'Not linked yet'}</span></div></button>)}</div>
    {!list.length && <p className="muted">No products yet.</p>}</>
}

function ProductEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore(); const { save, note } = useSaver(s.remote)
  const cur = mergeProducts(s.remote.products).find((p) => p.id === id)
  const [d, setD] = useState<ProductRec | null>(cur ?? null)
  const [vtxt, setVtxt] = useState((cur?.variants ?? []).map((v) => `${v.name} | ${v.planId}`).join('\n'))
  const [stxt, setStxt] = useState((cur?.specs ?? []).map((x) => `${x.k}: ${x.v}`).join('\n'))
  const [mk, setMk] = useState({ price: String(cur?.price ?? ''), physical: cur?.kind !== 'digital' }); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  if (!cur || !d) return <><button className="btn" onClick={onClose}>← Back</button><p className="muted">This product no longer exists.</p></>
  const set = (p: Partial<ProductRec>) => setD({ ...d, ...p })
  const parse = (): ProductRec => ({ ...d, variants: vtxt.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0] && /^plan_\w+$/.test(x[1] ?? '')).map((x) => ({ name: x[0], planId: x[1] })), specs: stxt.split('\n').map((l) => { const i = l.indexOf(':'); return i > 0 ? { k: l.slice(0, i).trim(), v: l.slice(i + 1).trim() } : null }).filter((x): x is { k: string; v: string } => !!x && !!x.v), updatedAt: Date.now() })
  const submit = async () => {
    setErr(''); const rec = parse()
    if (rec.status === 'published' && !rec.name.trim()) return setErr('Add a name first.')
    await save({ products: { [id]: rec } })
  }
  const create = async () => {
    setErr(''); setBusy(true)
    try { const r = await adminCreateProduct({ data: { title: d.name, description: d.description, price: Number(mk.price), physical: mk.physical } }); set({ productId: r.productId, planId: r.planId, price: Number(mk.price), kind: mk.physical ? 'physical' : 'digital' }) }
    catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return <>
    <div className="row between"><button className="btn" onClick={onClose}>← Products</button>{note}</div>
    <h1>{d.name || 'Untitled'}</h1>
    <section className="glass card col"><h3>Details</h3>
      <Field label="Name"><input className="input" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Description"><textarea className="input" style={{ minHeight: 100 }} value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <Field label="Specifications (one per line, Key: value)"><textarea className="input" style={{ minHeight: 80 }} value={stxt} onChange={(e) => setStxt(e.target.value)} /></Field>
      <Field label="Shipping information"><input className="input" value={d.shipping ?? ''} onChange={(e) => set({ shipping: e.target.value })} /></Field>
      <label className="row"><input type="checkbox" checked={!!d.best} onChange={(e) => set({ best: e.target.checked })} /> Show in Best Sellers</label></section>
    <section className="glass card col"><h3>Price and stock (from Whop)</h3>
      <span className="muted" style={{ fontSize: 13 }}>Once linked, the price and stock shoppers see are read from Whop. The seed price below is only shown until then.</span>
      <Field label="Seed price (USD)"><input className="input num" type="number" min={0} step="0.01" value={d.price ?? ''} onChange={(e) => set({ price: Number(e.target.value) })} /></Field>
      <Field label="Whop product ID"><input className="input" value={d.productId} placeholder="prod_…" onChange={(e) => set({ productId: e.target.value.trim() })} /></Field>
      <Field label="Whop plan ID (price)"><input className="input" value={d.planId} placeholder="plan_…" onChange={(e) => set({ planId: e.target.value.trim() })} /></Field>
      <Field label="Variants (one per line: Name | plan_id). Leave empty for a single price."><textarea className="input" style={{ minHeight: 70 }} value={vtxt} onChange={(e) => setVtxt(e.target.value)} /></Field>
      <div className="glass card col" style={{ gap: 8 }}><b>Or create it on Whop now</b>
        <div className="row" style={{ flexWrap: 'wrap' }}><input className="input" style={{ maxWidth: 140 }} type="number" min={1} step="0.01" placeholder="Price (USD)" value={mk.price} onChange={(e) => setMk({ ...mk, price: e.target.value })} /><label className="row"><input type="checkbox" checked={mk.physical} onChange={(e) => setMk({ ...mk, physical: e.target.checked })} /> Physical (collect shipping address)</label></div>
        <button className="btn" disabled={busy || !d.name.trim() || !(Number(mk.price) >= 1)} onClick={create}>{busy ? 'Creating…' : 'Create product and price on Whop'}</button></div></section>
    <section className="glass card col"><h3>Images</h3>
      {d.images.map((u, i) => <MediaSlot key={u} kind="image" square label={`Image ${i + 1}`} url={u} name={`${id}-${i}`} hint="Square image." onSave={async (nu) => set({ images: d.images.map((x, k) => (k === i ? nu : x)) })} onRemove={async () => set({ images: d.images.filter((_, k) => k !== i) })} />)}
      {d.images.length < 8 && <MediaSlot key={`new-${d.images.length}`} kind="image" square label="Add image" name={`${id}-new`} hint="Square image. The first one is the cover." onSave={async (nu) => set({ images: [...d.images, nu] })} onRemove={async () => undefined} />}
      <span className="muted" style={{ fontSize: 12 }}>Press Save to keep image changes.</span></section>
    <section className="glass card col"><h3>Publishing</h3>
      <Field label="Status"><select className="input" value={d.status} onChange={(e) => set({ status: e.target.value as ProductRec['status'] })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
      {err && <span role="alert" style={{ color: 'var(--red)' }}>{err}</span>}
      <div className="row"><button className="btn primary" onClick={submit}>Save</button></div></section>
  </>
}

export function OrdersAdmin() {
  const [rows, setRows] = useState<OrderRow[] | null>(null); const [err, setErr] = useState(false); const [fs, setFs] = useState('')
  const load = useCallback(() => { setErr(false); setRows(null); adminOrders().then(setRows).catch(() => setErr(true)) }, [])
  useEffect(load, [load])
  const list = (rows ?? []).filter((o) => !fs || o.status === fs)
  return <><h1>Orders</h1>
    <select className="input" value={fs} onChange={(e) => setFs(e.target.value)} aria-label="Payment status"><option value="">All payment statuses</option>{['paid', 'pending', 'open', 'void', 'uncollectible', 'unresolved'].map((x) => <option key={x}>{x}</option>)}</select>
    {!rows && !err && <p className="muted">Loading orders…</p>}
    {err && <div role="alert" className="glass card row between"><span>Orders could not be loaded.</span><button className="btn" onClick={load}>Try again</button></div>}
    <div className="col" style={{ gap: 8 }}>{list.map((o) => <div key={o.id} className="glass card col" style={{ gap: 2 }}><div className="row between"><b>{o.productTitle || o.productId}</b><b>{money(o.amount, o.currency)}</b></div><span className="muted" style={{ fontSize: 12 }}>{o.id} · {o.status} · {when(Date.parse(o.createdAt))}{o.user ? ` · ${o.user}` : ''}</span><span className="muted" style={{ fontSize: 12 }}>Shipping: {o.tracking === 'unknown' ? 'no tracking yet' : o.tracking}</span></div>)}</div>
    {rows && !list.length && <p className="muted">No orders yet.</p>}
    <p className="muted" style={{ fontSize: 12 }}>Fulfilment, refunds and customer details are managed in your Whop dashboard.</p></>
}
