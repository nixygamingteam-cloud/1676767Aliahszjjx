import { useRef, type ReactNode } from 'react'

/** Horizontal scroller: native touch momentum and snap, plus click-and-drag with a mouse. */
export function HScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const st = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  return (
    <div className="hscroll" ref={ref}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse') return; st.current = { x: e.clientX, left: ref.current!.scrollLeft, moved: false } }}
      onPointerMove={(e) => {
        const d = st.current; if (!d) return
        const dx = e.clientX - d.x
        if (!d.moved && Math.abs(dx) > 6) { d.moved = true; ref.current!.classList.add('dragging'); ref.current!.setPointerCapture(e.pointerId) }
        if (d.moved) ref.current!.scrollLeft = d.left - dx
      }}
      onPointerUp={() => { const el = ref.current!; el.classList.remove('dragging'); window.setTimeout(() => { st.current = null }, 0) }}
      onClickCapture={(e) => { if (st.current?.moved) { e.preventDefault(); e.stopPropagation() } }}>
      {children}
    </div>
  )
}
