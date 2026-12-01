import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: Request) {
  let auditUserId: string | null = null
  let auditRequestId: string | null = null

  try {
    const sessionClient = await createClient()
    const { data: { user }, error: authError } = await sessionClient.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Não autenticado.' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as { requestId?: unknown } | null
    if (typeof body?.requestId !== 'string' || !UUID_PATTERN.test(body.requestId)) {
      return NextResponse.json({ success: false, error: 'Identificador de processamento inválido.' }, { status: 400 })
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('Credit deduction is unavailable: server service role key is not configured.')
      return NextResponse.json({ success: false, error: 'Serviço de créditos indisponível.' }, { status: 503 })
    }

    // Identity comes only from the verified session. The same request ID is
    // reused on retries so neither the debit nor the audit row is duplicated.
    auditUserId = user.id
    auditRequestId = body.requestId
    const admin = getSupabaseAdmin()

    // Persist the attempt before the debit. If the process stops between these
    // operations, the admin audit page can identify a stale pending attempt.
    const { error: auditInsertError } = await admin
      .from('credit_processing_audit')
      .upsert(
        {
          user_id: user.id,
          request_id: body.requestId,
          status: 'pending',
          failure_code: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,request_id', ignoreDuplicates: true }
      )

    if (auditInsertError) {
      console.error('Credit audit could not be persisted:', auditInsertError)
      return NextResponse.json({ success: false, error: 'Não foi possível registrar a auditoria do crédito.' }, { status: 503 })
    }

    const { error: deductionError } = await admin.rpc('deduct_credit_once', {
      user_id_input: user.id,
      request_id_input: body.requestId,
    })

    if (deductionError) {
      const insufficientCredits = deductionError.message?.includes('Not enough credits')
      const failureCode = insufficientCredits ? 'insufficient_credits' : 'deduction_rpc_error'

      const { error: auditUpdateError } = await admin
        .from('credit_processing_audit')
        .update({
          status: 'failed',
          failure_code: failureCode,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('request_id', body.requestId)

      if (auditUpdateError) console.error('Could not update failed credit audit:', auditUpdateError)
      console.error('Credit deduction failed:', deductionError)

      return NextResponse.json(
        { success: false, error: insufficientCredits ? 'Créditos insuficientes.' : 'Não foi possível descontar o crédito.' },
        { status: insufficientCredits ? 409 : 500 }
      )
    }

    // The idempotency table is authoritative for whether the debit committed.
    // A failed audit update is still detectable by the admin reconciliation.
    const { error: auditUpdateError } = await admin
      .from('credit_processing_audit')
      .update({
        status: 'deducted',
        failure_code: null,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .eq('request_id', body.requestId)

    if (auditUpdateError) console.error('Credit was deducted, but audit status could not be finalized:', auditUpdateError)

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Credit deduction API error:', error)

    // Best-effort failure recording. If the RPC committed before a network
    // failure, the admin page cross-checks credit_deduction_requests to avoid
    // misclassifying a successful debit as a missing one.
    if (auditUserId && auditRequestId && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const admin = getSupabaseAdmin()
        const { error: auditError } = await admin
          .from('credit_processing_audit')
          .update({
            status: 'failed',
            failure_code: 'api_unexpected_error',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', auditUserId)
          .eq('request_id', auditRequestId)

        if (auditError) console.error('Could not record unexpected credit audit failure:', auditError)
      } catch (auditException) {
        console.error('Unexpected error while recording credit audit failure:', auditException)
      }
    }

    return NextResponse.json({ success: false, error: 'Serviço de créditos indisponível.' }, { status: 500 })
  }
}
