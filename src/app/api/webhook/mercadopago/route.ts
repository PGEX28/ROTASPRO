import { NextResponse } from 'next/server'
import { MercadoPagoConfig, Payment } from 'mercadopago'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const MP_ACCESS_TOKEN = (process.env.MP_ACCESS_TOKEN || '').trim()
const PURCHASE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const topic = body.type || body.topic
    const dataId = body?.data?.id || body?.id

    if (topic !== 'payment' || !dataId) {
      return NextResponse.json({ received: true })
    }

    if (!MP_ACCESS_TOKEN) {
      console.error('⛔ MP_ACCESS_TOKEN não configurado.')
      return NextResponse.json({ error: 'Configuração MP ausente' }, { status: 500 })
    }

    // Fail closed: this endpoint must never fall back to the public anon key.
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('⛔ SUPABASE_SERVICE_ROLE_KEY não configurada para o webhook.')
      return NextResponse.json({ error: 'Configuração interna ausente' }, { status: 500 })
    }

    const client = new MercadoPagoConfig({ accessToken: MP_ACCESS_TOKEN })
    const paymentClient = new Payment(client)

    let payment
    try {
      // Always verify the payment against Mercado Pago, not the webhook payload.
      payment = await paymentClient.get({ id: String(dataId) })
    } catch (apiErr: unknown) {
      const message = apiErr instanceof Error ? apiErr.message : 'erro desconhecido'
      console.warn('⚠️ Não foi possível consultar o pagamento no Mercado Pago:', message)
      return NextResponse.json({ error: 'Payment not found in Mercado Pago' }, { status: 404 })
    }

    if (payment.status !== 'approved') {
      return NextResponse.json({ received: true })
    }

    const externalReference = payment.external_reference
    const paidAmount = Number(payment.transaction_amount)

    if (!externalReference || !PURCHASE_ID_PATTERN.test(externalReference)) {
      console.warn('⚠️ Pagamento aprovado com external_reference inválida.')
      return NextResponse.json({ received: true })
    }

    // The product currently sells BRL plans. Reject currency/amount mismatches
    // before attempting the database transaction.
    if (payment.currency_id !== 'BRL' || !Number.isFinite(paidAmount) || paidAmount <= 0) {
      console.error('⛔ Pagamento aprovado com moeda ou valor inválido para a compra:', externalReference)
      return NextResponse.json({ received: true })
    }

    // One database function locks the purchase row, validates its stored amount,
    // increments credits, and marks it paid in the same transaction.
    const admin = getSupabaseAdmin()
    const { data: result, error } = await admin.rpc('process_approved_purchase', {
      p_purchase_id: externalReference,
      p_paid_amount: paidAmount,
    })

    if (error) {
      console.error('❌ Falha ao processar pagamento aprovado:', error)
      // 500 asks Mercado Pago to retry. The database function is safe to retry.
      return NextResponse.json({ error: 'Erro ao processar pagamento' }, { status: 500 })
    }

    switch (result) {
      case 'processed':
        console.log('✅ Pagamento aprovado e créditos entregues:', externalReference)
        break
      case 'already_processed':
        console.log('ℹ️ Pagamento já processado anteriormente:', externalReference)
        break
      case 'amount_mismatch':
        console.error('⛔ Valor recebido não corresponde ao valor da compra:', externalReference)
        break
      case 'not_found':
      case 'not_pending':
      case 'invalid_credits':
        console.error('⛔ Compra não processável:', externalReference, result)
        break
      default:
        console.error('⛔ Resultado inesperado ao processar compra:', externalReference, result)
        return NextResponse.json({ error: 'Resultado inesperado do processamento' }, { status: 500 })
    }

    return NextResponse.json({ received: true })
  } catch (err: unknown) {
    console.error('Erro geral no Webhook MP:', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
