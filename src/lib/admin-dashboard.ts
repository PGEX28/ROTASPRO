import 'server-only'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export type PurchaseRecord = {
  id: string
  user_id: string
  plan_name: string
  amount_paid: number | string
  credits_added: number
  status: string
  created_at: string
}

export async function requireAdminContext() {
  const sessionClient = await createClient()
  const { data: { user }, error: authError } = await sessionClient.auth.getUser()

  if (authError || !user) redirect('/login')

  const { data: profile, error: profileError } = await sessionClient
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError || !profile?.is_admin) redirect('/dashboard')

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('A chave administrativa do Supabase não está configurada no servidor.')
  }

  return { user, admin: getSupabaseAdmin() }
}

export async function getAllPurchases(admin: ReturnType<typeof getSupabaseAdmin>) {
  const rows: PurchaseRecord[] = []
  const pageSize = 500

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin
      .from('purchases')
      .select('id, user_id, plan_name, amount_paid, credits_added, status, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1)

    if (error) throw new Error('Não foi possível carregar as compras: ' + error.message)

    const batch = (data || []) as PurchaseRecord[]
    rows.push(...batch)
    if (batch.length < pageSize) break
  }

  return rows
}

export function brazilDateKey(value: string | Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

export function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(value))
}

export function sumPaid(rows: PurchaseRecord[]) {
  return rows.reduce((sum, row) => {
    return row.status === 'paid' ? sum + Number(row.amount_paid || 0) : sum
  }, 0)
}
