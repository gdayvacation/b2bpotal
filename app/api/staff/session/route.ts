import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  closeStaffDeviceSession,
  createStaffSupabaseSession,
  parseExpiredStaffCookie,
  parseStaffCookie,
  STAFF_COOKIE,
  staffCookieOptions,
  staffSessionExpiresAt,
  validateStaffDeviceSession,
} from '@/lib/staff-auth-server'

/** Re-issue the staff database session for a device whose browser lost it (cookie still valid). */
export async function POST() {
  const jar = await cookies()
  const parts = parseStaffCookie(jar.get(STAFF_COOKIE)?.value)
  if (!parts || !(await validateStaffDeviceSession(parts))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const session = await createStaffSupabaseSession(parts.role)
  if (!session) {
    return NextResponse.json({ error: 'Staff session is not available.' }, { status: 500 })
  }
  return NextResponse.json({ role: parts.role, ...session })
}

export async function GET() {
  const jar = await cookies()
  const rawCookie = jar.get(STAFF_COOKIE)?.value
  const parts = parseStaffCookie(rawCookie)
  if (!parts) {
    const response = NextResponse.json({ role: null })
    if (rawCookie) {
      // Expired (over 20 minutes) or old-format cookie: free the device slot and forget it.
      await closeStaffDeviceSession(parseExpiredStaffCookie(rawCookie))
      response.cookies.set(STAFF_COOKIE, '', { ...staffCookieOptions(), maxAge: 0 })
    }
    return response
  }

  const ok = await validateStaffDeviceSession(parts)
  if (!ok) {
    const response = NextResponse.json({ role: null, reason: 'session_replaced' })
    response.cookies.set(STAFF_COOKIE, '', { ...staffCookieOptions(), maxAge: 0 })
    return response
  }

  // No sliding renewal: the sign-in ends 20 minutes after the PIN was entered.
  return NextResponse.json({ role: parts.role, expiresAt: staffSessionExpiresAt(parts) })
}
