/** A very soft tap. Uses the Vibration API where it exists and the iOS Safari switch-input trick elsewhere. */
let el: HTMLLabelElement | null = null
export function softTap() {
  if (typeof document === 'undefined') return
  try {
    if (navigator.vibrate) { navigator.vibrate(6); return }
    if (!el) {
      el = document.createElement('label'); el.setAttribute('aria-hidden', 'true')
      el.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); el.appendChild(i); document.body.appendChild(el)
    }
    el.click()
  } catch { /* haptics unavailable */ }
}
