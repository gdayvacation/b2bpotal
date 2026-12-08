import { createHmac, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { StaffRole } from '@/lib/staff-auth'
import { isStaffRole } from '@/lib/staff-roles'

export const STAFF_COOKIE = 'gday-staff'

export const STAFF_ADMIN_EMAIL = 'gday-staff-admin@internal.gday'
export const STAFF_ACCOUNTING_EMAIL = 'gday-staff-accounting@internal.gday'
export const STAFF_ASSISTANT_EMAIL = 'gday-staff-assistant@internal.gday'

/**
 * Days without any staff activity before the device is logged out.
 * The cookie is renewed on every use, so an active device stays signed in.
 */
export function staffSessionIdleDays() {
  const n = Math.floor(Number(process.env.STAFF_SESSION_IDLE_DAYS))
  if (Number.isFinite(n) && n >= 1) return Math.min(n, 30)
  return 14
}

/**
 * Hard limit on one staff sign-in. After this the PIN / password must be entered again,
 * even if the person is active. Not renewed on use. Override with STAFF_SESSION_MAX_MINUTES.
 */
export function staffSessionMaxSeconds() {
  const n = Math.floor(Number(process.env.STAFF_SESSION_MAX_MINUTES))
  if (Number.isFinite(n) && n >= 1) return Math.min(n, 24 * 60) * 60
  return 20 * 60
}

export type StaffSessionParts = {
  role: StaffRole
  id: string
  token: string
  /** Sign-in time, epoch seconds. */
  issuedAt: number
}

/** Epoch ms when this sign-in stops being accepted. */
export function staffSessionExpiresAt(parts: StaffSessionParts) {
  return (parts.issuedAt + staffSessionMaxSeconds()) * 1000
}

export { isStaffRole } from '@/lib/staff-roles'

function pinFor(role: StaffRole) {
  const value =
    role === 'admin'
      ? process.env.STAFF_ADMIN_PIN
      : role === 'accounting'
        ? process.env.STAFF_ACCOUNTING_PIN
        : ''
  return value?.trim() || ''
}

export function assistantCredentialsConfigured() {
  return expectedAssistantUser().length > 0 && expectedAssistantPassword().length > 0
}

function expectedAssistantUser() {
  return (process.env.STAFF_ASSISTANT_USER?.trim() || 'NAMO').toUpperCase()
}

function expectedAssistantPassword() {
  return process.env.STAFF_ASSISTANT_PASSWORD?.trim() || '1234'
}

export function verifyAssistantCredentials(username: string, password: string) {
  if (!assistantCredentialsConfigured()) return false
  const user = username.trim().toUpperCase()
  return user === expectedAssistantUser() && password === expectedAssistantPassword()
}

export function staffPinConfigured(role: StaffRole) {
  if (role === 'assistant') return assistantCredentialsConfigured()
  return pinFor(role).length > 0
}

export function verifyStaffPin(role: StaffRole, pin: string) {
  const expected = pinFor(role)
  return expected.length > 0 && pin === expected
}

export function staffMaxSessions(role: StaffRole) {
  const raw =
    role === 'admin'
      ? process.env.STAFF_ADMIN_MAX_SESSIONS
      : role === 'accounting'
        ? process.env.STAFF_ACCOUNTING_MAX_SESSIONS
        : process.env.STAFF_ASSISTANT_MAX_SESSIONS
  const n = Math.floor(Number(raw))
  if (Number.isFinite(n) && n >= 1) return Math.min(n, 10)
  // Default: six devices each. Override via env (max 10, enforced by the database function).
  return 6
}

/**
 * Browser-session cookie (no maxAge): closing the browser forgets the sign-in.
 * The 20-minute limit is enforced from the signed issuedAt inside the value.
 */
export function staffCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  }
}

function cookieSecret() {
  return (
    process.env.STAFF_SESSION_SECRET?.trim() ||
    process.env.STAFF_SUPABASE_PASSWORD?.trim() ||
    ''
  )
}

function signCookieBody(body: string) {
  return createHmac('sha256', cookieSecret()).update(body).digest('base64url')
}

/** Cookie value: role.id.token.issuedAt.signature */
export function encodeStaffCookie(parts: StaffSessionParts) {
  const body = `${parts.role}.${parts.id}.${parts.token}.${parts.issuedAt}`
  return `${body}.${signCookieBody(body)}`
}

/** Returns null for missing, tampered, older-format, or expired (over 20 minutes) cookies. */
export function parseStaffCookie(value: string | undefined | null): StaffSessionParts | null {
  const raw = String(value ?? '').trim()
  if (!raw || !cookieSecret()) return null
  const pieces = raw.split('.')
  if (pieces.length !== 5) return null // older cookie formats → sign in again
  const [role, id, token, issuedRaw, signature] = pieces
  if (!isStaffRole(role) || !id || !token) return null
  if (!/^[0-9a-f-]{36}$/i.test(id) || token.length < 16) return null
  const issuedAt = Number(issuedRaw)
  if (!Number.isInteger(issuedAt) || issuedAt <= 0) return null

  const expected = Buffer.from(signCookieBody(`${role}.${id}.${token}.${issuedRaw}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null

  const parts: StaffSessionParts = { role, id, token, issuedAt }
  const now = Date.now()
  if (issuedAt * 1000 > now + 60_000) return null
  if (now >= staffSessionExpiresAt(parts)) return null
  return parts
}

/** Like parseStaffCookie but also returns a correctly signed cookie that has expired (for cleanup). */
export function parseExpiredStaffCookie(value: string | undefined | null): StaffSessionParts | null {
  const raw = String(value ?? '').trim()
  const pieces = raw.split('.')
  if (pieces.length !== 5 || !cookieSecret()) return null
  const [role, id, token, issuedRaw, signature] = pieces
  if (!isStaffRole(role)) return null
  const expected = Buffer.from(signCookieBody(`${role}.${id}.${token}.${issuedRaw}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return { role, id, token, issuedAt: Number(issuedRaw) }
}

export async function createStaffSupabaseSession(role: StaffRole) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  const password = process.env.STAFF_SUPABASE_PASSWORD?.trim()
  if (!url || !anonKey || !password) return null

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const email =
    role === 'admin'
      ? STAFF_ADMIN_EMAIL
      : role === 'accounting'
        ? STAFF_ACCOUNTING_EMAIL
        : STAFF_ASSISTANT_EMAIL
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.session) {
    console.warn('[staff-auth] staff supabase sign-in failed', error?.message)
    return null
  }
  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
  }
}

export async function openStaffDeviceSession(
  role: StaffRole,
  accessToken: string,
): Promise<StaffSessionParts | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) return null

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  })
  const { data, error } = await supabase.rpc('staff_session_open', {
    p_max: staffMaxSessions(role),
    p_idle_days: staffSessionIdleDays(),
  })
  if (error) {
    console.warn('[staff-auth] staff_session_open failed', error.message)
    return null
  }
  const row = (Array.isArray(data) ? data[0] : data) as {
    ok?: unknown
    id?: unknown
    token?: unknown
    role?: unknown
  } | null
  if (row?.ok !== true) return null
  const id = String(row.id ?? '')
  const token = String(row.token ?? '')
  const openedRole = String(row.role ?? '')
  if (!id || !token || !isStaffRole(openedRole)) return null
  return { role: openedRole, id, token, issuedAt: Math.floor(Date.now() / 1000) }
}

export async function validateStaffDeviceSession(parts: StaffSessionParts): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) return false
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await supabase.rpc('staff_session_validate', {
    p_role: parts.role,
    p_id: parts.id,
    p_token: parts.token,
    p_idle_days: staffSessionIdleDays(),
  })
  if (error) {
    console.warn('[staff-auth] staff_session_validate failed', error.message)
    return false
  }
  return data === true
}

/** Route guard: the staff cookie must be a live device session for `role`. */
export async function hasStaffSession(cookieValue: string | undefined | null, role: StaffRole) {
  const parts = parseStaffCookie(cookieValue)
  if (!parts || parts.role !== role) return false
  return validateStaffDeviceSession(parts)
}

/** Admin dashboard routes — full admin or assistant (no check-in). */
export async function hasAdminPortalSession(cookieValue: string | undefined | null) {
  const parts = parseStaffCookie(cookieValue)
  if (!parts || (parts.role !== 'admin' && parts.role !== 'assistant')) return false
  return validateStaffDeviceSession(parts)
}

export async function closeStaffDeviceSession(parts: StaffSessionParts | null) {
  if (!parts) return
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) return
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await supabase.rpc('staff_session_close', {
    p_id: parts.id,
    p_token: parts.token,
  })
  if (error) {
    console.warn('[staff-auth] staff_session_close failed', error.message)
  }
}
