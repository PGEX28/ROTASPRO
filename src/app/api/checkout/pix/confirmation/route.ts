import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { SUBSCRIPTION_PLAN_NAME } from '@/lib/plans'
import { buildSubscriptionPeriods } from '@/lib/subscription'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const orderId = searchParams.get('orderId')

    if (!orderId) {
      return NextResponse.json({ error: 'Pedido não informado.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Faça login para consultar este pedido.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
    }

    const { data: purchase, error: purchaseError } = await supabase
      .from('purchases')
      .select('id, plan_name, credits_added, amount_paid, status, created_at')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (purchaseError) {
      console.error('Erro ao consultar pedido para confirmação:', purchaseError)
      return NextResponse.json({ error: 'Não foi possível consultar o pedido.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
    }

    if (!purchase) {
      return NextResponse.json({ error: 'Pedido não encontrado para esta conta.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
    }

    // A página só recebe dados de compra e saldo depois da confirmação persistida pelo webhook.
    if (purchase.status !== 'paid') {
      return NextResponse.json(
        { status: 'pending' },
        { status: 202, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError || !profile) {
      console.error('Saldo indisponível após confirmação do pedido:', profileError)
      return NextResponse.json(
        { status: 'updating', error: 'Pagamento confirmado. Atualizando seu saldo.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const isSubscription = purchase.plan_name === SUBSCRIPTION_PLAN_NAME && Number(purchase.credits_added) === 0
    let subscriptionPeriod: { startsAt: string; expiresAt: string } | null = null

    if (isSubscription) {
      const { data: paidPayments, error: paymentsError } = await supabase
        .from('purchases')
        .select('id, created_at, amount_paid')
        .eq('user_id', user.id)
        .eq('plan_name', SUBSCRIPTION_PLAN_NAME)
        .eq('credits_added', 0)
        .eq('status', 'paid')
        .order('created_at', { ascending: true })

      if (paymentsError) {
        console.error('Não foi possível calcular a validade da assinatura:', paymentsError)
        return NextResponse.json(
          { status: 'updating', error: 'Pagamento confirmado. Atualizando seu plano.' },
          { status: 503, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      const periods = buildSubscriptionPeriods(paidPayments || [])
      const period = periods.find((item) => item.id === purchase.id)
      if (period) subscriptionPeriod = { startsAt: period.startsAt, expiresAt: period.expiresAt }
    }

    return NextResponse.json(
      {
        status: 'paid',
        purchase: {
          id: purchase.id,
          planName: purchase.plan_name,
          credits: purchase.credits_added,
          amountPaid: Number(purchase.amount_paid),
          createdAt: purchase.created_at,
          paymentMethod: 'PIX',
          isSubscription,
          subscriptionPeriod,
        },
        currentCredits: profile.credits,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('Erro ao confirmar pedido:', error)
    return NextResponse.json({ error: 'Erro interno ao consultar o pedido.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
