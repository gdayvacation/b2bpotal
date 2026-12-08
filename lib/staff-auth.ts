import { getSupabaseBrowserClient, hasSupabaseConfig } from '@/lib/supabase/client'
import { GUEST_SIGNED_IN_EVENT } from '@/lib/check-in-access'
import { isStaffRole } from '@/lib/staff-roles'
import { holdStaffEntry } from '@/lib/staff-entry-delay'

export type StaffRole = 'admin' | 'accounting' | 'assistant'

export const ADMIN_AUTH_VALUE = 'admin'
export const ACCOUNTING_AUTH_VALUE = 'account'

type StaffSessionResponse = {
  role: StaffRole | null
  /** Epoch ms when this sign-in ends (20 minutes after the PIN was entered). */
  expiresAt?: number
}

type StaffLoginResponse = {
  role?: StaffRole
  accessToken?: string
  refreshToken?: string
  error?: string
}

async function applySupabaseSession(accessToken?: string, refreshToken?: string) {
  if (!accessToken || !refreshToken || !hasSupabaseConfig()) return
  const { error } = await getSupabaseBrowserClient().auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  })
  if (error) {
    console.warn('[staff-auth] could not store staff session', error.message)
  }
}

export async function loginStaff(role: StaffRole, pin: string) {
  const response = await fetch('/api/staff/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, pin }),
  })
  const payload = (await response.json().catch(() => ({}))) as StaffLoginResponse
  if (!response.ok) {
    throw new Error(payload.error || 'PIN is incorrect.')
  }
  await applySupabaseSession(payload.accessToken, payload.refreshToken)
  await holdStaffEntry()
}

export async function loginAssistant(username: string, password: string) {
  const response = await fetch('/api/staff/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'assistant', username, password }),
  })
  const payload = (await response.json().catch(() => ({}))) as StaffLoginResponse
  if (!response.ok) {
    throw new Error(payload.error || 'Username or password is incorrect.')
  }
  await applySupabaseSession(payload.accessToken, payload.refreshToken)
  await holdStaffEntry()
}

export async function logoutStaff() {
  try {
    if (hasSupabaseConfig()) {
      await getSupabaseBrowserClient().auth.signOut()
    }
  } catch {
    // Keep cookie logout even if Supabase sign-out fails.
  }
  await fetch('/api/staff/logout', { method: 'POST' })
}

export async function readStaffSession(): Promise<StaffRole | null> {
  const response = await fetch('/api/staff/session', { cache: 'no-store' })
  if (!response.ok) return null
  const payload = (await response.json().catch(() => ({}))) as StaffSessionResponse
  const role = isStaffRole(payload.role) ? payload.role : null
  if (role) {
    await ensureStaffDatabaseSession(role)
    if (typeof payload.expiresAt === 'number') scheduleStaffExpiry(payload.expiresAt)
  } else {
    await forgetStaffDatabaseSession()
  }
  return role
}

/**
 * Staff sign-in is not remembered: if the cookie is gone (browser closed) or expired,
 * drop the staff database token this browser still holds. Local only, so other
 * signed-in devices are not affected. Guest / helper / partner sessions are left alone.
 */
async function forgetStaffDatabaseSession() {
  if (!hasSupabaseConfig()) return
  try {
    const client = getSupabaseBrowserClient()
    const { data } = await client.auth.getSession()
    if (isStaffRole(String(data.session?.user.app_metadata?.role ?? ''))) {
      await client.auth.signOut({ scope: 'local' })
    }
  } catch {
    // Nothing stored — fine.
  }
}

let expiryTimer: ReturnType<typeof setTimeout> | null = null
let expiryAt = 0

function expireStaffSessionNow() {
  if (expiryTimer) clearTimeout(expiryTimer)
  expiryTimer = null
  expiryAt = 0
  void (async () => {
    await forgetStaffDatabaseSession()
    await fetch('/api/staff/logout', { method: 'POST' }).catch(() => undefined)
    window.location.reload()
  })()
}

function checkStaffExpiry() {
  if (expiryAt && Date.now() >= expiryAt) expireStaffSessionNow()
}

/** While a staff page is open, send the person back to the PIN screen when the 20 minutes are up. */
function scheduleStaffExpiry(expiresAt: number) {
  if (typeof window === 'undefined') return
  if (expiryAt === expiresAt && expiryTimer) return
  if (expiryTimer) clearTimeout(expiryTimer)
  expiryAt = expiresAt
  const wait = Math.max(0, expiresAt - Date.now())
  // setTimeout caps at ~24.8 days; the session is at most 24 hours.
  expiryTimer = setTimeout(expireStaffSessionNow, wait)
  if (!expiryListenersAdded) {
    expiryListenersAdded = true
    // Phones and background tabs pause timers — re-check when the screen comes back.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkStaffExpiry()
    })
    window.addEventListener('focus', checkStaffExpiry)
  }
}

let expiryListenersAdded = false

/**
 * Data access is enforced by RLS on the staff JWT. If this browser lost it (storage cleared,
 * refresh token expired) while the device cookie is still valid, mint a new one and reload once.
 */
async function ensureStaffDatabaseSession(role: StaffRole) {
  if (!hasSupabaseConfig()) return
  try {
    const { data } = await getSupabaseBrowserClient().auth.getSession()
    if (String(data.session?.user.app_metadata?.role ?? '') === role) return
    const response = await fetch('/api/staff/session', { method: 'POST', cache: 'no-store' })
    if (!response.ok) return
    const payload = (await response.json().catch(() => ({}))) as StaffLoginResponse
    await applySupabaseSession(payload.accessToken, payload.refreshToken)
    const reloadKey = `gday-staff-session-restored:${role}`
    if (sessionStorage.getItem(reloadKey) === '1') return
    sessionStorage.setItem(reloadKey, '1')
    // A full reload throws away the guest check-in screen the person just opened.
    // Ask the portal to load again with the new session and stay on this page.
    if (window.location.pathname.startsWith('/check-in')) {
      window.dispatchEvent(new Event(GUEST_SIGNED_IN_EVENT))
      return
    }
    window.location.reload()
  } catch (error) {
    console.warn('[staff-auth] could not restore staff session', error)
  }
}
