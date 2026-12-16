import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import '../styles/workout.css'
import { useStore } from '../lib/store'
import { IconPlay } from './icons'
import { BackBtn } from './ui'

/** Fixed glass bar at the bottom of the screen. Rendered on the body so page animations can never move it. */
export function StartBar({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState(false)
  useEffect(() => setOk(true), [])
  return ok ? createPortal(<div className="startbar">{children}</div>, document.body) : null
}

/** Shared look for every workout page: a hero picture (set in the admin), a title sheet, stat chips, then the moves. */
export function WorkoutPage({ title, sub, img, chips, onBack, children, startLabel, onStart, startNote }: {
  title: string; sub?: string; img?: string; chips: { icon: ReactNode; text: string }[]; onBack?: () => void
  children: ReactNode; startLabel: string; onStart: () => void; startNote?: ReactNode
}) {
  const globalHero = useStore().remote.settings.workoutHero
  const hero = img || globalHero
  return (
    <div className="wk">
      <div className="wk-hero" style={hero ? { backgroundImage: `url("${hero.replace(/"/g, '%22')}")` } : undefined}>
        <div className="wk-back">{onBack && <BackBtn onClick={onBack} />}</div>
      </div>
      <div className="wk-sheet">
        <h1 className="wk-title">{title}</h1>
        {sub && <p className="muted wk-sub">{sub}</p>}
        <div className="wk-chips">{chips.map((c, i) => <span key={i} className="wk-chip glass"><i>{c.icon}</i>{c.text}</span>)}</div>
        {startNote}
        <div className="wk-list col">{children}</div>
      </div>
      <StartBar><button className="btn lgstart" onClick={onStart}><IconPlay />{startLabel}</button></StartBar>
    </div>
  )
}
