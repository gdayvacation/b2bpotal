'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, Shield } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ADMIN_AUTH_VALUE, loginAssistant, loginStaff } from '@/lib/staff-auth'
import { ASSISTANT_AUTH_VALUE } from '@/lib/staff-roles'

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<'admin' | 'assistant'>('admin')
  const [username, setUsername] = useState(ADMIN_AUTH_VALUE)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pinRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    pinRef.current?.focus()
  }, [])

  async function trySignIn(nextUsername: string, nextPin: string) {
    if (mode === 'assistant') {
      if (!nextUsername.trim() || !nextPin) {
        setError('Enter username and password.')
        setPin('')
        return
      }
      setBusy(true)
      setError('')
      try {
        await loginAssistant(nextUsername, nextPin)
        window.location.reload()
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Username or password is incorrect.')
        setPin('')
      } finally {
        setBusy(false)
      }
      return
    }
    const nameOk = nextUsername.trim().toLowerCase() === ADMIN_AUTH_VALUE
    if (!nameOk || !nextPin) {
      setError('PIN is incorrect.')
      setPin('')
      requestAnimationFrame(() => pinRef.current?.focus())
      return
    }
    setBusy(true)
    setError('')
    try {
      await loginStaff('admin', nextPin)
      window.location.reload()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'PIN is incorrect.')
      setPin('')
      requestAnimationFrame(() => pinRef.current?.focus())
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    void trySignIn(username, pin)
  }

  function handlePinChange(value: string) {
    const nextPin =
      mode === 'assistant' ? value : value.replace(/\D/g, '').slice(0, 4)
    setPin(nextPin)
    if (error) setError('')
    if (mode === 'admin' && nextPin.length === 4 && !busy) {
      void trySignIn(username, nextPin)
    }
  }

  function switchMode(next: 'admin' | 'assistant') {
    setMode(next)
    setError('')
    setPin('')
    setUsername(next === 'admin' ? ADMIN_AUTH_VALUE : ASSISTANT_AUTH_VALUE)
    requestAnimationFrame(() => pinRef.current?.focus())
  }

  return (
    <div className="gday-app relative flex flex-col overflow-hidden">
      <div className="gday-grid pointer-events-none absolute inset-0 opacity-45" />

      <header className="relative mx-auto flex h-16 w-full max-w-md items-center px-4 sm:px-6">
        <BrandMark />
      </header>

      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-16 sm:px-6">
        <form onSubmit={handleSubmit} className="gday-fade-up gday-sheet rounded-[1.6rem] p-6 sm:p-8">
          <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-700 text-white shadow-md shadow-teal-800/25">
            <Shield className="size-5" />
          </div>
          <div className="flex gap-2 rounded-xl bg-teal-950/[0.04] p-1">
            <button
              type="button"
              className={cn(
                'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                mode === 'admin' ? 'bg-white text-teal-950 shadow-sm' : 'text-teal-900/55',
              )}
              onClick={() => switchMode('admin')}
            >
              Admin
            </button>
            <button
              type="button"
              className={cn(
                'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                mode === 'assistant' ? 'bg-white text-teal-950 shadow-sm' : 'text-teal-900/55',
              )}
              onClick={() => switchMode('assistant')}
            >
              ผู้ช่วยแอดมิน
            </button>
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-teal-950">
            {mode === 'admin' ? 'Admin sign in' : 'Assistant sign in'}
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-teal-950/55">
            {mode === 'admin'
              ? 'Enter the 4-digit PIN to open the operations dashboard.'
              : 'Username and password. Every admin page except Check-in.'}
          </p>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-username">Username</Label>
              <Input
                id="admin-username"
                autoComplete="username"
                value={username}
                readOnly={mode === 'admin'}
                onChange={(event) => setUsername(event.target.value)}
                className="bg-teal-950/[0.03] text-teal-900/70"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-pin">{mode === 'admin' ? 'PIN' : 'Password'}</Label>
              <Input
                ref={pinRef}
                id="admin-pin"
                type="password"
                inputMode={mode === 'admin' ? 'numeric' : 'text'}
                autoComplete={mode === 'admin' ? 'one-time-code' : 'current-password'}
                autoFocus
                maxLength={mode === 'admin' ? 4 : 64}
                value={pin}
                onChange={(event) => handlePinChange(event.target.value)}
                placeholder="••••"
                className="tracking-[0.4em]"
              />
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl text-base">
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <Link
          href="/"
          className="gday-fade-up delay-100 mt-6 inline-flex items-center gap-2 self-start text-sm font-medium text-teal-800/70 transition-colors hover:text-teal-950"
        >
          <ArrowLeft className="size-4" />
          Back to portal
        </Link>
      </main>
    </div>
  )
}
