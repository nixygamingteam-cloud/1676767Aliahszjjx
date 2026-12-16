import { useStore } from '../lib/store'
import type { ReactNode } from 'react'

const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const I = (d: ReactNode) => <svg {...base}>{d}</svg>

export const IconHome = () => I(<><path d="M4 11.2 12 4l8 7.2" /><path d="M6 10v9h12v-9" /></>)
export const IconGrid = () => I(<><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></>)
export const IconChart = () => I(<><path d="M5 19V11" /><path d="M12 19V5" /><path d="M19 19v-6" /></>)
export const IconUser = () => I(<><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" /></>)
export const IconArrow = () => <svg {...base} width={14} height={14} strokeWidth={2.4}><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></svg>
export const IconPlay = () => <svg {...base} width={14} height={14} fill="currentColor" stroke="none"><path d="M8 5.5v13l11-6.5z" /></svg>
export const IconSpark = () => <svg {...base} width={14} height={14} fill="currentColor" stroke="none"><path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z" /></svg>
export const IconCheck = () => <svg {...base} width={16} height={16} strokeWidth={2.6}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
export const IconLock = () => <svg {...base} width={14} height={14}><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
export const IconFlame = () => <svg {...base} width={16} height={16} fill="currentColor" stroke="none"><path d="M12.5 2c.4 3.2-1.4 4.6-2.8 6.2C8.4 9.7 7 11.4 7 14a5 5 0 0 0 10 0c0-2.2-1-3.7-2-4.8.1 1.4-.4 2.3-1.2 2.8.5-3.4-.2-7.5-1.3-10z" /></svg>
export const IconSun = () => I(<><circle cx="12" cy="12" r="4.2" /><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" /></>)
export const IconMoon = () => I(<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />)

export const IconDownload = () => I(<><path d="M12 4v10" /><path d="m8 10.5 4 4 4-4" /><path d="M5 15v2.5A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15" /></>)
export const IconPause = () => <svg {...base} width={16} height={16} fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>
export const IconBolt = () => <svg {...base} width={16} height={16} fill="currentColor" stroke="none"><path d="M13 2 5 13.5h6L10 22l9-12h-6z" /></svg>

const EMOJI = ['🦊', '🐺', '🦅', '🐯', '🦁', '🐉']
/** Rank emblem: the picture set in the admin panel (png, gif, jpg) or the default animal. */
export function LevelIcon({ level, size = 24 }: { level: number; size?: number }) {
  const l = Math.min(level, 5)
  const img = useStore().remote.settings.rankImgs?.[String(l)]
  if (img) return <img src={img} width={size} height={size} alt="" aria-hidden style={{ objectFit: 'contain' }} />
  return <span aria-hidden style={{ fontSize: size * 0.82, width: size, height: size, display: 'inline-grid', placeItems: 'center', lineHeight: 1 }}>{EMOJI[l]}</span>
}
export const IconTrophy = () => I(<><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><path d="M12 13v4M8.5 20h7M10 17h4" /></>)
export const IconGear = () => I(<><circle cx="12" cy="12" r="3" /><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" /></>)
export const IconSettings = IconGear

/** PB monogram: two overlapped letters inside a ring. */
export function Monogram({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-label="Pulad Body" role="img">
      <circle cx="20" cy="20" r="18.2" fill="none" stroke="currentColor" strokeWidth="1.6" opacity=".9" />
      <text x="20" y="26.4" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="19" fill="currentColor" letterSpacing="-3.4">P<tspan fill="var(--c-accent, #ffb23f)">B</tspan></text>
    </svg>
  )
}

/** Three small athletes in one colour: a lifter, a sit-up and a jump rope. Pure SMIL, no JS. */
const spl = { calcMode: 'spline', keySplines: '.45 0 .55 1;.45 0 .55 1', keyTimes: '0;.5;1' } as const
const FigSvg = ({ children, label }: { children: ReactNode; label: string }) => <svg viewBox="0 0 40 40" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>{children}</svg>
export function Gym() {
  return (
    <div className="gym" aria-hidden>
      <FigSvg label="Lifting">
        <line x1="20" y1="27" x2="15" y2="38" /><line x1="20" y1="27" x2="25" y2="38" /><line x1="20" y1="15" x2="20" y2="27" />
        <circle cx="20" cy="10.5" r="3.4" fill="currentColor" stroke="none" />
        <line x1="20" y1="17" x2="11" y2="17"><animate attributeName="y2" values="18;7;18" dur="1.8s" repeatCount="indefinite" {...spl} /></line>
        <line x1="20" y1="17" x2="29" y2="17"><animate attributeName="y2" values="18;7;18" dur="1.8s" repeatCount="indefinite" {...spl} /></line>
        <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -11;0 0" dur="1.8s" repeatCount="indefinite" {...spl} />
          <line x1="5" y1="18" x2="35" y2="18" strokeWidth="2.2" /><line x1="5" y1="14" x2="5" y2="22" strokeWidth="3.4" /><line x1="35" y1="14" x2="35" y2="22" strokeWidth="3.4" /></g>
      </FigSvg>
      <FigSvg label="Sit-ups">
        <line x1="2" y1="37" x2="38" y2="37" opacity=".35" strokeWidth="1.6" />
        <polyline points="18,34 26,25 32,34" />
        <g><animateTransform attributeName="transform" type="rotate" values="0 18 34;64 18 34;0 18 34" dur="1.8s" repeatCount="indefinite" {...spl} />
          <line x1="18" y1="34" x2="7" y2="34" /><circle cx="4" cy="34" r="3.2" fill="currentColor" stroke="none" /></g>
      </FigSvg>
      <FigSvg label="Jump rope">
        <g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -4;0 0;0 0" keyTimes="0;.3;.5;.7;1" dur=".9s" repeatCount="indefinite" />
          <circle cx="20" cy="9" r="3.3" fill="currentColor" stroke="none" /><line x1="20" y1="13" x2="20" y2="25" />
          <line x1="20" y1="25" x2="16" y2="35" /><line x1="20" y1="25" x2="24" y2="35" />
          <polyline points="11,23 20,16 29,23" />
          <path d="M11 23C4 -4 36 -4 29 23" strokeWidth="1.8" opacity=".9"><animate attributeName="d" dur=".9s" repeatCount="indefinite" values="M11 23C4 -4 36 -4 29 23;M11 23C7 23 33 23 29 23;M11 23C4 50 36 50 29 23;M11 23C7 23 33 23 29 23;M11 23C4 -4 36 -4 29 23" /></path></g>
      </FigSvg>
    </div>
  )
}

export const IconClock = () => I(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>)
export const IconDumbbell = () => I(<><path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11" /></>)
export const IconRepeat = () => I(<><path d="M4 11V9a3 3 0 0 1 3-3h11l-3-3M20 13v2a3 3 0 0 1-3 3H6l3 3" /></>)
export const IconMusic = () => I(<><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>)
export const IconMusicOff = () => I(<><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /><path d="M3 3l18 18" /></>)
export const IconEdit = () => I(<><path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>)
export const IconBell = () => I(<><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>)
export const IconHelp = () => I(<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 16.8v.1" /></>)
export const IconChevron = () => <svg {...base} width={16} height={16} strokeWidth={2.4}><path d="m9 5 7 7-7 7" /></svg>
export const IconCrown = () => I(<><path d="M4 8l4 4 4-7 4 7 4-4-1.5 10h-13z" /></>)
export const IconCalendar = () => I(<><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></>)
export const IconTarget = () => I(<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" /></>)
export const IconCamera = () => I(<><path d="M4 8.5h3l1.5-2.5h7L17 8.5h3V19H4z" /><circle cx="12" cy="13.5" r="3.4" /></>)
export const IconScale = () => I(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 9.5a5 5 0 0 1 7 0M12 13l2-2.5" /></>)
export const IconRefresh = () => I(<><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v5h-5" /></>)
export const IconVolume = () => I(<><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></>)
export const IconBook = () => I(<><path d="M5 4.5h8a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H5z" /><path d="M19 4.5v13M5 4.5v13" /></>)
export const IconCart = () => I(<><path d="M4 5h2l2 10h9l2-7H7" /><circle cx="9.5" cy="19" r="1.3" /><circle cx="16.5" cy="19" r="1.3" /></>)
export const IconBookmark = () => I(<path d="M7 4.5h10v15l-5-3.6-5 3.6z" />)
export const IconSearch = () => I(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>)
export const IconUp = () => I(<><path d="M12 19V6" /><path d="m6.5 11.5 5.5-5.5 5.5 5.5" /></>)
