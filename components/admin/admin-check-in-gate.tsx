'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { isAdminPortalRole, canUseCheckInAdmin } from '@/lib/staff-roles'
import { readStaffSession } from '@/lib/staff-auth'

export function AdminCheckInGate({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void readStaffSession().then((role) => {
      if (cancelled) return
      if (!isAdminPortalRole(role)) {
        router.replace('/admin')
        return
      }
      if (!canUseCheckInAdmin(role)) {
        router.replace('/admin')
        return
      }
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [router])

  if (!ready) return <div className="w-full" />
  return <>{children}</>
}