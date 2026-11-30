import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { MercadoPagoConfig, Payment } from 'mercadopago'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const MP_ACCESS_TOKEN = (process.env.MP_ACCESS_TOKEN || '').trim()
const MP_WEBHOOK_SECRET = (process.env.MP_WEBHOOK_SECRET || '').trim()
const PURCHASE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function hasValidMercadoPagoSignature(req: Request, dataId: string): boolean {
  const signatureHeader = req.headers.get('x-signature')
  const requestId = req.headers.get('x-request-id')

  if (!signatureHeader || !requestId || !MP_WEBHOOK_SECRET) return false

  const fields = new Map<string, string>()
  for (const part of signatureHeader.split(',')) {
    const separator = part.indexOf('=')
    if (separator <= 0) continue

    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if ((key === 'ts' || key === 'v1') && fields.has(key)) return false
    if (key === 'ts' || key === 'v1') fields.set(key, value)
  }

  const timestamp = fields.get('ts')
  const receivedHash = fields.get('v1')
  if (!timestamp || !/^\d+$/.test(timestamp) || !receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    return false
  }

  // Mercado Pago's Webhooks signature manifest:
  // id:<data.id>;request-id:<x-request-id>;ts:<ts>;
  const manifest = `id:${dataId};request-id:${requestId};ts:${timestamp};`
  const expectedHash = createHmac('sha256', MP_WEBHOOK_SECRET).update(manifest).digest()
  const receivedHashBuffer = Buffer.from(receivedHash, 'hex')

  return receivedHashBuffer.length === expectedHash.length
    && timingSafeEqual(receivedHashBuffer, expectedHash)
}

export async function POST(req: Request) {
  try {
    let body: any
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
    }

    const topic = body?.type || body?.topic
    if (topic !== 'payment') {
      return NextResponse.json({ received: true })
    }

    // Webhooks use the data.id query parameter in the signed manifest.
    const dataId = new URL(req.url).searchParams.get('data.id')
    if (!dataId) {
      console.warn('⚠️ Webhook de pagamento sem data.id na query.')
      return NextResponse.json({ error: 'Identificador ausente' }, { status: 400 })
    }

    if (!MP_WEBHOOK_SECRET) {
      console.error('⛔ MP_WEBHOOK_SECRET não configurada.')
      return NextResponse.json({ error: 'Configuração de webhook ausente' }, { status: 500 })
    }

    if (!hasValidMercadoPagoSignature(req, dataId)) {
      console.warn('⛔ Assinatura de webhook do Mercado Pago inválida.')
      return NextResponse.json({ error: 'Assinatura inválida' }, { status: 401 })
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
      payment = await paymentClient.get({ id: dataId })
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
