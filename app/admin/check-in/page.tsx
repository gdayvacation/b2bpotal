import { AdminCheckIn } from '@/components/admin/admin-check-in'
import { AdminCheckInGate } from '@/components/admin/admin-check-in-gate'

export default function Page() {
  return (
    <AdminCheckInGate>
      <AdminCheckIn />
    </AdminCheckInGate>
  )
}
