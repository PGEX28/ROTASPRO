import { NextResponse } from 'next/server'
import { MercadoPagoConfig, Payment } from 'mercadopago'
import { createClient } from '@/lib/supabase-server'
import { PLANS } from '@/lib/plans'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado. Faça o login.' }, { status: 401 })
    }

    if (!user.email) {
      return NextResponse.json(
        { error: 'Sua conta precisa ter um e-mail válido para gerar o PIX.' },
        { status: 422 }
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 })
    }

    const planId = body && typeof body === 'object' && !Array.isArray(body)
      ? (body as { id?: unknown }).id
      : null

    if (typeof planId !== 'string' || !planId) {
      return NextResponse.json({ error: 'ID do plano não informado.' }, { status: 400 })
    }

    const plan = PLANS.find(p => p.id === planId)
    if (!plan) {
      return NextResponse.json({ error: 'Plano inválido ou não encontrado.' }, { status: 400 })
    }

    // Check provider configuration before creating a pending purchase record.
    let token = (process.env.MP_ACCESS_TOKEN || '').trim()
    token = token.replace(/^['"]|['"]$/g, '')

    if (!token) {
      console.error('⛔ MP_ACCESS_TOKEN não configurado no backend.')
      return NextResponse.json({ error: 'Falta configuração do sistema.' }, { status: 503 })
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('⛔ Configuração administrativa do Supabase ausente para checkout.')
      return NextResponse.json({ error: 'Serviço temporariamente indisponível.' }, { status: 503 })
    }

    const { data: purchase, error: purchaseError } = await supabase
      .from('purchases')
      .insert({
        user_id: user.id,
        plan_name: plan.name,
        amount_paid: plan.price,
        credits_added: plan.credits,
        status: 'pending',
      })
      .select('id')
      .single()

    if (purchaseError || !purchase) {
      console.error('Erro ao criar registro de compra:', purchaseError)
      return NextResponse.json({ error: 'Erro ao preparar a compra no banco de dados.' }, { status: 500 })
    }

    const client = new MercadoPagoConfig({ accessToken: token })
    const payment = new Payment(client)

    // Keep the purchase ID as the provider idempotency key. If the provider
    // retries/receives the same operation, it cannot create a duplicate charge.
    const mpPayment = await payment.create({
      body: {
        transaction_amount: plan.price,
        description: `Plano ${plan.name} - ${plan.credits} créditos`,
        payment_method_id: 'pix',
        payer: {
          email: user.email,
          first_name: user.user_metadata?.full_name?.split(' ')[0] || 'Cliente',
          // Do not send a fabricated CPF. Mercado Pago's PIX API accepts
          // payer.email without identification; collect a real document only
          // if the provider later requires it for this account/payment flow.
        },
        external_reference: purchase.id,
        notification_url: 'https://corretor-de-rotas-pro.vercel.app/api/webhook/mercadopago',
      },
      requestOptions: { idempotencyKey: purchase.id },
    })

    const pointOfInteraction = mpPayment.point_of_interaction || {}
    const transactionData = pointOfInteraction.transaction_data || {}

    return NextResponse.json({
      success: true,
      orderId: purchase.id,
      paymentId: mpPayment.id,
      status: mpPayment.status,
      qrCode: transactionData.qr_code || null,
      qrCodeBase64: transactionData.qr_code_base64 || null,
      ticketUrl: transactionData.ticket_url || null,
      amount: plan.price,
      credits: plan.credits,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno no servidor'
    console.error('ERRO ao gerar PIX:', message)
    return NextResponse.json({ error: 'Não foi possível gerar o PIX. Tente novamente.' }, { status: 500 })
  }
}
