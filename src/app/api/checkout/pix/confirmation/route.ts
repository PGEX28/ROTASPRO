import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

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
