import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: Request) {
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

    // The user ID comes only from the verified session, never from request data.
    // The request ID makes retries safe if the first response is lost.
    const admin = getSupabaseAdmin()
    const { error } = await admin.rpc('deduct_credit_once', {
      user_id_input: user.id,
      request_id_input: body.requestId,
    })

    if (error) {
      console.error('Credit deduction failed:', error)
      const insufficientCredits = error.message?.includes('Not enough credits')
      return NextResponse.json(
        { success: false, error: insufficientCredits ? 'Créditos insuficientes.' : 'Não foi possível descontar o crédito.' },
        { status: insufficientCredits ? 409 : 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Credit deduction API error:', error)
    return NextResponse.json({ success: false, error: 'Serviço de créditos indisponível.' }, { status: 500 })
  }
}
