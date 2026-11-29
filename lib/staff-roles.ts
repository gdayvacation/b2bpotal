import type { StaffRole } from '@/lib/staff-auth'

export const ASSISTANT_AUTH_VALUE = 'NAMO'

export function isStaffRole(value: string | null | undefined): value is StaffRole {
  return value === 'admin' || value === 'accounting' || value === 'assistant'
}

/** Full admin UI (/admin) — operations without marina check-in for assistant. */
export function isAdminPortalRole(value: string | null | undefined): boolean {
  return value === 'admin' || value === 'assistant'
}

export function canUseCheckInAdmin(value: string | null | undefined): boolean {
  return value === 'admin'
}

export function isOpsStaffJwtRole(value: string): boolean {
  return value === 'admin' || value === 'assistant' || value === 'accounting'
}