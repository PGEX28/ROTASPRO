import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { SUBSCRIPTION_PLAN_NAME } from '@/lib/plans'
import { buildSubscriptionPeriods } from '@/lib/subscription'

export const dynamic = 'force-dynamic'

function saoPauloDayNumber(timestamp: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(timestamp))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)) / 86400000
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
    }

    const { data: purchases, error } = await supabase
      .from('purchases')
      .select('id, amount_paid, credits_added, status, created_at')
      .eq('user_id', user.id)
      .eq('plan_name', SUBSCRIPTION_PLAN_NAME)
      .eq('credits_added', 0)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('[Subscription status] Falha ao consultar histórico:', error)
      return NextResponse.json({ error: 'Não foi possível consultar sua assinatura.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }

    const rows = purchases || []
    const paid = rows.filter((purchase) => purchase.status === 'paid')
    const pending = rows
      .filter((purchase) => purchase.status === 'pending')
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0]

    const periods = buildSubscriptionPeriods(paid)
    const currentPeriod = periods[periods.length - 1] || null
    const now = Date.now()
    const expiresAtMs = currentPeriod ? Date.parse(currentPeriod.expiresAt) : 0
    const isActive = !!currentPeriod && expiresAtMs > now
    const hasRecentPending = !!pending && now - Date.parse(pending.created_at) < 32 * 60 * 1000
    const status = isActive ? 'active' : hasRecentPending ? 'pending' : currentPeriod ? 'expired' : 'none'
    const daysRemaining = isActive ? Math.max(0, saoPauloDayNumber(expiresAtMs) - saoPauloDayNumber(now)) : null

    const paymentHistory = periods.slice().reverse().slice(0, 5).map((period) => ({
      id: period.id,
      paidAt: period.paidAt,
      startsAt: period.startsAt,
      expiresAt: period.expiresAt,
      amountPaid: period.amountPaid,
    }))

    return NextResponse.json({
      status,
      isActive,
      hasPreviousSubscription: periods.length > 0,
      expiresAt: currentPeriod?.expiresAt || null,
      daysRemaining,
      pendingOrderId: hasRecentPending ? pending.id : null,
      paymentHistory,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
  } catch (error) {
    console.error('[Subscription status] Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro ao consultar assinatura.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
