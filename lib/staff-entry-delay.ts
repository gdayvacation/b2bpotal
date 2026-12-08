/**
 * TEMPORARY: after a staff account (admin / accounting / assistant) signs in successfully,
 * cover the screen with a loading overlay for a few seconds before entering the system.
 *
 * To turn it off, set STAFF_ENTRY_DELAY_MS to 0 (or delete this file and its two calls
 * in lib/staff-auth.ts).
 *
 * Client-only. Adds no requests to Supabase or the API — it only waits in the browser.
 */
export const STAFF_ENTRY_DELAY_MS = 7000

const OVERLAY_ID = 'staff-entry-overlay'

function showOverlay() {
  if (typeof document === 'undefined' || document.getElementById(OVERLAY_ID)) return

  const overlay = document.createElement('div')
  overlay.id = OVERLAY_ID
  overlay.setAttribute('role', 'status')
  overlay.setAttribute('aria-live', 'polite')
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:2147483647',
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'justify-content:center',
    'gap:18px',
    'background:linear-gradient(135deg,#0f766e 0%,#115e59 45%,#164e63 100%)',
    'color:#fff',
    'font-family:inherit',
    'opacity:0',
    'transition:opacity .25s ease',
  ].join(';')

  overlay.innerHTML = `
    <style>
      @keyframes staff-entry-spin { to { transform: rotate(360deg) } }
      @keyframes staff-entry-bar { from { width: 0 } to { width: 100% } }
    </style>
    <div style="width:44px;height:44px;border-radius:9999px;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;animation:staff-entry-spin .9s linear infinite"></div>
    <div style="font-size:17px;font-weight:600;letter-spacing:.01em">กำลังเข้าสู่ระบบ…</div>
    <div style="font-size:13px;opacity:.7">Signing you in</div>
    <div style="width:180px;height:4px;border-radius:9999px;background:rgba(255,255,255,.2);overflow:hidden">
      <div style="height:100%;background:#fff;border-radius:9999px;animation:staff-entry-bar ${STAFF_ENTRY_DELAY_MS}ms linear forwards"></div>
    </div>
  `

  document.body.appendChild(overlay)
  requestAnimationFrame(() => {
    overlay.style.opacity = '1'
  })
}

/**
 * Shows the overlay and resolves after STAFF_ENTRY_DELAY_MS.
 * The overlay is left in place on purpose: the caller navigates or reloads right after,
 * so the user never sees the login form flash back.
 */
export async function holdStaffEntry() {
  if (STAFF_ENTRY_DELAY_MS <= 0 || typeof window === 'undefined') return
  showOverlay()
  await new Promise((resolve) => setTimeout(resolve, STAFF_ENTRY_DELAY_MS))
}
