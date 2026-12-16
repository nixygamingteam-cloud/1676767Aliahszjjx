import { useEffect, useState } from 'react'
import { Checkout, CheckoutElement, WhopElements } from '@whop/elements-react'
import { loadWhop } from '@whop/elements'

/** Whop checkout with a visible loading state and a direct link to Whop's own checkout page if the embedded form can't load. */
export function Pay({ plan, returnUrl }: { plan: string; returnUrl: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [slow, setSlow] = useState(false)
  const [elements] = useState(() => loadWhop())
  useEffect(() => { elements.catch(() => setStatus('error')) }, [elements])
  useEffect(() => { const t = window.setTimeout(() => setSlow(true), 6000); return () => window.clearTimeout(t) }, [])
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
  const direct = `https://whop.com/checkout/${plan}`
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="glass card" style={{ minHeight: 160 }}>
        {status !== 'ready' && <div className="muted" role="status" style={{ textAlign: 'center', padding: '24px 0' }}>{status === 'error' ? "The payment form couldn't load." : 'Loading secure checkout…'}</div>}
        <WhopElements key={dark ? 'd' : 'l'} elements={elements} appearance={{ theme: { appearance: dark ? 'dark' : 'light' } }}>
          <Checkout plan={plan} returnUrl={returnUrl}>
            <CheckoutElement onReady={() => setStatus('ready')} onError={() => setStatus((s) => (s === 'ready' ? s : 'error'))} />
          </Checkout>
        </WhopElements>
      </div>
      {(status === 'error' || (status === 'loading' && slow)) && (
        <a className="btn primary block" href={direct} target="_blank" rel="noreferrer">Pay on Whop's secure page</a>
      )}
      {status === 'ready' && <a className="muted" style={{ textAlign: 'center', fontSize: 13 }} href={direct} target="_blank" rel="noreferrer">Trouble paying? Use Whop's secure page</a>}
    </div>
  )
}
