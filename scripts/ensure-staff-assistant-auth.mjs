#!/usr/bin/env node
/**
 * Creates or updates the internal Supabase Auth user for assistant admin login.
 * Run: node scripts/ensure-staff-assistant-auth.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const EMAIL = 'gday-staff-assistant@internal.gday'

function loadEnv() {
  const envPath = path.join(SCRIPT_DIR, '../.env.local')
  return Object.fromEntries(
    fs
      .readFileSync(envPath, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const i = line.indexOf('=')
        return [line.slice(0, i), line.slice(i + 1).replace(/^["']|["']$/g, '')]
      }),
  )
}

async function main() {
  const env = loadEnv()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
  const password = env.STAFF_SUPABASE_PASSWORD
  if (!url || !serviceKey || !password) {
    console.error('Need NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STAFF_SUPABASE_PASSWORD in .env.local')
    process.exit(1)
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: list, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 })
  if (listErr) {
    console.error('listUsers:', listErr.message)
    process.exit(1)
  }

  const existing = list.users.find((u) => u.email?.toLowerCase() === EMAIL)
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      app_metadata: { ...existing.app_metadata, role: 'assistant' },
      user_metadata: { ...(existing.user_metadata ?? {}), role: 'assistant' },
    })
    if (error) {
      console.error('updateUser:', error.message)
      process.exit(1)
    }
    console.log('Updated assistant auth user:', existing.id)
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: EMAIL,
      password,
      email_confirm: true,
      app_metadata: { role: 'assistant' },
    })
    if (error) {
      console.error('createUser:', error.message)
      process.exit(1)
    }
    console.log('Created assistant auth user:', data.user?.id)
  }

  const anon = createClient(url, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: signErr } = await anon.auth.signInWithPassword({ email: EMAIL, password })
  if (signErr) {
    console.error('sign-in check failed:', signErr.message)
    process.exit(1)
  }
  console.log('Sign-in check OK for', EMAIL)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})