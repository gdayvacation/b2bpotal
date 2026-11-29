'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CalendarClock,
  ChevronDown,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  Settings,
  Ship,
  Ticket,
  Users,
} from 'lucide-react'
import { AdminLogin } from '@/components/admin/admin-login'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

import { logoutStaff, readStaffSession, type StaffRole } from '@/lib/staff-auth'
import { canUseCheckInAdmin, isAdminPortalRole } from '@/lib/staff-roles'
import { useStaffDataLive } from '@/components/portal-provider'

const nav = [
  {
    href: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    tone: 'bg-sky-100 text-sky-700 group-hover:bg-sky-200/80',
  },
  {
    href: '/admin/bookings',
    label: 'Booking',
    icon: ClipboardList,
    tone: 'bg-teal-100 text-teal-700 group-hover:bg-teal-200/80',
  },
  {
    href: '/admin/reports',
    label: 'Report',
    icon: FileSpreadsheet,
    tone: 'bg-orange-100 text-orange-700 group-hover:bg-orange-200/80',
  },
  {
    href: '/admin/daily-board',
    label: 'จัดการรถ / เรือ / ไกด์',
    icon: Ship,
    tone: 'bg-cyan-100 text-cyan-700 group-hover:bg-cyan-200/80',
  },
  {
    href: '/admin/check-in',
    label: 'Check-in',
    icon: QrCode,
    tone: 'bg-violet-100 text-violet-700 group-hover:bg-violet-200/80',
  },
] as const

const settingsItems = [
  {
    href: '/admin/availability',
    label: 'Availability',
    icon: CalendarClock,
    hint: 'Boat seats, close dates, and cutoffs',
    tone: 'bg-amber-100 text-amber-700',
  },
  {
    href: '/admin/agents',
    label: 'Agents',
    icon: Users,
    hint: 'Agent names and booking links',
    tone: 'bg-emerald-100 text-emerald-700',
  },
  {
    href: '/admin/users',
    label: 'Users',
    icon: KeyRound,
    hint: 'Partner User IDs and passwords',
    tone: 'bg-sky-100 text-sky-700',
  },
  {
    href: '/admin/pickup-zones',
    label: 'Pickup Zones',
    icon: MapPin,
    hint: 'Hotels, zones, and pickup times',
    tone: 'bg-rose-100 text-rose-700',
  },
] as const

function settingsActive(pathname: string) {
  return (
    pathname.startsWith('/admin/settings') ||
    settingsItems.some((item) => pathname.startsWith(item.href))
  )
}

const accountingItems = [
  {
    href: '/admin/invoices',
    label: 'Invoice / Receipt',
    icon: FileText,
    tone: 'bg-fuchsia-100 text-fuchsia-700',
  },
  {
    href: '/admin/allotments',
    label: 'Agent Allotment',
    icon: Ticket,
    tone: 'bg-amber-100 text-amber-700',
  },
] as const

function accountingActive(pathname: string) {
  return (
    pathname.startsWith('/admin/invoices') ||
    pathname.startsWith('/admin/receipts') ||
    pathname.startsWith('/admin/allotments')
  )
}

function currentPageLabel(pathname: string) {
  if (pathname.startsWith('/admin/invoices/setup')) return 'Invoice setup'
  if (pathname.startsWith('/admin/allotments')) return 'Agent Allotment'
  if (pathname.startsWith('/admin/invoices') || pathname.startsWith('/admin/receipts')) {
    return 'Invoice / Receipt'
  }
  const setting = settingsItems.find((item) => pathname.startsWith(item.href))
  if (setting) return setting.label
  if (pathname.startsWith('/admin/settings')) return 'Settings'
  return (
    nav.find((item) =>
      item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href),
    )?.label ?? 'Admin'
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null)
  const staffDataLive = useStaffDataLive()

  useEffect(() => {
    let cancelled = false
    void readStaffSession().then((role) => {
      if (!cancelled) {
        setStaffRole(role)
        setAuthed(isAdminPortalRole(role))
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  function signIn() {
    setAuthed(true)
  }

  function signOut() {
    void logoutStaff().then(() => setAuthed(false))
  }

  if (authed === null) {
    return <div className="gday-app" />
  }

  if (!authed) {
    return <AdminLogin onSuccess={signIn} />
  }

  const current = currentPageLabel(pathname)
  const navItems = staffRole && !canUseCheckInAdmin(staffRole)
    ? nav.filter((item) => item.href !== '/admin/check-in')
    : nav

  return (
    <div className="gday-app relative">
      {staffDataLive ? null : (
        <button
          type="button"
          className="fixed inset-0 z-50 flex items-end justify-center bg-teal-950/25 px-4 pb-28 sm:items-center sm:pb-4"
          onPointerDown={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
        >
          <span className="max-w-md rounded-2xl bg-white px-5 py-4 text-center text-sm leading-relaxed text-teal-950 shadow-lg">
            หน้าจอหยุดอัปเดตอัตโนมัติหลังไม่ได้ใช้งาน 20 นาที แตะที่นี่เพื่อรีเฟรชข้อมูล
          </span>
        </button>
      )}
      <aside className="gday-admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-teal-900/8 lg:flex lg:flex-col">
        <div className="flex h-16 items-center px-5">
          <Link href="/admin">
            <BrandMark />
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 pb-4">
          <p className="gday-soft-label px-3 py-2">Operations</p>
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
          <AccountingNav pathname={pathname} />
          <SettingsNav pathname={pathname} />
        </nav>
        <div className="border-t border-teal-900/8 p-4">
          <div className="rounded-2xl bg-gradient-to-br from-teal-50 via-white to-sky-50 px-3.5 py-3 ring-1 ring-teal-900/6">
            <p className="text-xs font-medium text-teal-950">
              {staffRole === 'assistant' ? 'Signed in as assistant' : 'Signed in as admin'}
            </p>
            <button
              type="button"
              onClick={signOut}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-950"
            >
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-teal-900/8 bg-white/70 px-4 backdrop-blur-xl sm:h-16 lg:px-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-sky-400/50 via-teal-500/60 to-amber-400/40" />
          <div className="flex min-w-0 items-center gap-3">
            <MobileNav pathname={pathname} onSignOut={signOut} navItems={navItems} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-teal-950 lg:hidden">{current}</p>
              <p className="hidden text-sm text-teal-800/50 lg:block">
                Operations
                <span className="mx-2 text-teal-900/20">/</span>
                <span className="font-semibold text-teal-950">{current}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="hidden h-9 px-3 text-xs text-teal-800/70 sm:inline-flex"
              onClick={signOut}
            >
              <LogOut data-icon="inline-start" />
              Sign out
            </Button>
            <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-teal-500 to-cyan-700 text-[11px] font-semibold text-white shadow-md shadow-teal-600/25">
              {staffRole === 'assistant' ? 'AS' : 'AD'}
            </div>
          </div>
        </header>
        <main className="gday-admin-main relative px-3 py-4 sm:px-4 sm:py-7 lg:px-8">{children}</main>
      </div>
    </div>
  )
}

function AccountingNav({ pathname }: { pathname: string }) {
  const active = accountingActive(pathname)

  return (
    <div>
      <Link
        href="/admin/invoices"
        className={cn(
          'group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-all',
          active
            ? 'bg-gradient-to-r from-teal-700 to-cyan-700 text-white shadow-md shadow-teal-700/25'
            : 'text-teal-900/65 hover:bg-white/70 hover:text-teal-950',
        )}
      >
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors',
            active ? 'bg-white/20 text-white' : 'bg-fuchsia-100 text-fuchsia-700 group-hover:bg-fuchsia-200/80',
          )}
        >
          <FileText className="size-4" strokeWidth={active ? 2.4 : 2} />
        </span>
        <span className="flex-1">Accounting</span>
        <ChevronDown
          className={cn('size-4 shrink-0 transition-transform', active ? 'rotate-180 opacity-90' : 'opacity-50')}
        />
      </Link>
      {active ? (
        <div className="ml-4 mt-1 flex flex-col gap-0.5 border-l border-teal-900/10 pl-2">
          {accountingItems.map((item) => {
            const itemActive =
              item.href === '/admin/invoices'
                ? pathname.startsWith('/admin/invoices') || pathname.startsWith('/admin/receipts')
                : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  itemActive
                    ? 'bg-white text-teal-950 shadow-sm ring-1 ring-teal-900/8'
                    : 'text-teal-900/70 hover:bg-white/80 hover:text-teal-950',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-lg',
                    itemActive ? item.tone : 'bg-white/70 text-teal-800/60',
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={itemActive ? 2.4 : 2} />
                </span>
                {item.label}
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function SettingsNav({ pathname }: { pathname: string }) {
  const active = settingsActive(pathname)
  const hubActive = pathname === '/admin/settings'

  return (
    <div>
      <Link
        href="/admin/settings"
        className={cn(
          'group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-all',
          active
            ? 'bg-gradient-to-r from-teal-700 to-cyan-700 text-white shadow-md shadow-teal-700/25'
            : 'text-teal-900/65 hover:bg-white/70 hover:text-teal-950',
        )}
      >
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors',
            active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200/80',
          )}
        >
          <Settings className="size-4" strokeWidth={active ? 2.4 : 2} />
        </span>
        <span className="flex-1">Settings</span>
        <ChevronDown
          className={cn('size-4 shrink-0 transition-transform', active ? 'rotate-180 opacity-90' : 'opacity-50')}
        />
      </Link>
      {active ? (
        <div className="ml-4 mt-1 flex flex-col gap-0.5 border-l border-teal-900/10 pl-2">
          {settingsItems.map((item) => {
            const itemActive = pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  itemActive
                    ? 'bg-white text-teal-950 shadow-sm ring-1 ring-teal-900/8'
                    : 'text-teal-900/70 hover:bg-white/80 hover:text-teal-950',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-lg',
                    itemActive ? item.tone : hubActive ? item.tone : 'bg-white/70 text-teal-800/60',
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={itemActive ? 2.4 : 2} />
                </span>
                {item.label}
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function NavLink({
  item,
  pathname,
}: {
  item: (typeof nav)[number]
  pathname: string
}) {
  const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      className={cn(
        'group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-gradient-to-r from-teal-700 to-cyan-700 text-white shadow-md shadow-teal-700/25'
          : 'text-teal-900/65 hover:bg-white/70 hover:text-teal-950',
      )}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors',
          active ? 'bg-white/20 text-white' : item.tone,
        )}
      >
        <Icon className="size-4" strokeWidth={active ? 2.4 : 2} />
      </span>
      {item.label}
    </Link>
  )
}

function MobileNav({
  pathname,
  onSignOut,
  navItems,
}: {
  pathname: string
  onSignOut: () => void
  navItems: (typeof nav)[number][]
}) {
  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="size-10 rounded-xl lg:hidden" />}
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="gday-admin-sidebar w-[min(100%,18.5rem)] border-teal-900/8">
        <SheetHeader>
          <SheetTitle>
            <BrandMark />
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-1 px-3">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
          <AccountingNav pathname={pathname} />
          <SettingsNav pathname={pathname} />
        </div>
        <div className="mt-auto border-t border-teal-900/8 px-4 py-4">
          <p className="text-sm font-semibold text-teal-950">admin</p>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 transition-colors hover:text-teal-950"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
