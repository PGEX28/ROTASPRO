import { NextResponse } from 'next/server'
import { MercadoPagoConfig, Payment } from 'mercadopago'
import { createClient } from '@/lib/supabase-server'
import { SUBSCRIPTION_PLAN_NAME, SUBSCRIPTION_PRICE } from '@/lib/plans'

export const dynamic = 'force-dynamic'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, '')
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false

  let sum = 0
  for (let index = 0; index < 9; index++) sum += Number(cpf[index]) * (10 - index)
  let digit = (sum * 10) % 11
  if (digit === 10) digit = 0
  if (digit !== Number(cpf[9])) return false

  sum = 0
  for (let index = 0; index < 10; index++) sum += Number(cpf[index]) * (11 - index)
  digit = (sum * 10) % 11
  if (digit === 10) digit = 0
  return digit === Number(cpf[10])
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Faça login para contratar o plano.' }, { status: 401 })
    }

    if (!user.email) {
      return NextResponse.json({ error: 'Adicione um e-mail válido à sua conta antes de contratar o plano.' }, { status: 400 })
    }

    const body = await request.json().catch(() => null) as { requestId?: unknown; cpf?: unknown } | null
    if (typeof body?.requestId !== 'string' || !UUID_PATTERN.test(body.requestId)) {
      return NextResponse.json({ error: 'Identificador de pedido inválido. Tente novamente.' }, { status: 400 })
    }

    const payerDocument = String(body?.cpf ?? '')
    if (!isValidCpf(payerDocument)) {
      return NextResponse.json({ error: 'Informe um CPF válido para gerar o PIX.' }, { status: 400 })
    }

    const token = (process.env.MP_ACCESS_TOKEN || '').trim().replace(/['"]+/g, '')
    if (!token) {
      console.error('[Subscription checkout] MP_ACCESS_TOKEN não configurado.')
      return NextResponse.json({ error: 'Pagamento indisponível no momento.' }, { status: 503 })
    }

    const { data: createdPurchase, error: purchaseError } = await supabase
      .from('purchases')
      .insert({
        id: body.requestId,
        user_id: user.id,
        plan_name: SUBSCRIPTION_PLAN_NAME,
        amount_paid: SUBSCRIPTION_PRICE,
        credits_added: 0,
        status: 'pending',
      })
      .select('id, status')
      .single()

    let purchase = createdPurchase
    if (purchaseError) {
      // A repeated request reuses the same order and Mercado Pago idempotency key.
      const { data: existingPurchase } = await supabase
        .from('purchases')
        .select('id, status')
        .eq('id', body.requestId)
        .eq('user_id', user.id)
        .eq('plan_name', SUBSCRIPTION_PLAN_NAME)
        .eq('credits_added', 0)
        .maybeSingle()

      if (existingPurchase?.status === 'paid') {
        return NextResponse.json({ success: true, alreadyPaid: true, purchaseType: 'subscription', orderId: existingPurchase.id })
      }

      if (existingPurchase?.status === 'pending') {
        purchase = existingPurchase
      } else {
        console.error('[Subscription checkout] Não foi possível registrar o pedido:', purchaseError)
        return NextResponse.json({ error: 'Não foi possível preparar a cobrança. Gere um novo PIX.' }, { status: 500 })
      }
    }

    if (!purchase || purchase.status !== 'pending') {
      return NextResponse.json({ error: 'Este pedido já foi processado. Gere um novo PIX para renovar.' }, { status: 409 })
    }

    const expiration = new Date(Date.now() + 31 * 60 * 1000).toISOString()
    const notificationDomain = 'https://corretor-de-rotas-pro.vercel.app'
    const client = new MercadoPagoConfig({ accessToken: token })
    const payment = new Payment(client)

    try {
      const mpPayment = await payment.create({
        body: {
          transaction_amount: SUBSCRIPTION_PRICE,
          description: 'Assinatura mensal ROTAS PRO - 1 mês de acesso ilimitado',
          payment_method_id: 'pix',
          date_of_expiration: expiration,
          payer: {
            email: user.email,
            first_name: user.user_metadata?.full_name?.split(' ')[0] || 'Cliente',
            identification: { type: 'CPF', number: payerDocument.replace(/\D/g, '') },
          },
          external_reference: purchase.id,
          notification_url: notificationDomain + '/api/webhook/mercadopago',
        },
        requestOptions: { idempotencyKey: purchase.id },
      })

      const transactionData = mpPayment.point_of_interaction?.transaction_data || {}
      if (!transactionData.qr_code || !transactionData.qr_code_base64) {
        throw new Error('Mercado Pago não retornou os dados do PIX.')
      }

      return NextResponse.json({
        success: true,
        purchaseType: 'subscription',
        orderId: purchase.id,
        paymentId: mpPayment.id,
        status: mpPayment.status,
        qrCode: transactionData.qr_code,
        qrCodeBase64: transactionData.qr_code_base64,
        ticketUrl: transactionData.ticket_url || null,
        amount: SUBSCRIPTION_PRICE,
      })
    } catch (paymentError) {
      // Keep the order pending so a retry with the same idempotency key can recover
      // the original PIX without creating a duplicate charge.
      throw paymentError
    }
  } catch (error) {
    console.error('[Subscription checkout] Erro ao gerar PIX:', error)
    return NextResponse.json({ error: 'Não foi possível gerar o PIX. Tente novamente.' }, { status: 500 })
  }
}
