import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export async function POST(request: Request) {
  try {
    const sessionClient = await createClient()
    const { data: { user }, error: authError } = await sessionClient.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as {
      requestId?: unknown
      correctionIds?: unknown
    } | null

    if (!body || typeof body.requestId !== 'string' || !UUID_PATTERN.test(body.requestId)) {
      return NextResponse.json({ ok: false, error: 'Identificador de processamento inválido.' }, { status: 400 })
    }

    if (!Array.isArray(body.correctionIds) || body.correctionIds.length === 0 || body.correctionIds.length > 500) {
      return NextResponse.json({ ok: false, error: 'Lista de correções inválida.' }, { status: 400 })
    }

    if (!body.correctionIds.every((id) => typeof id === 'string' && UUID_PATTERN.test(id))) {
      return NextResponse.json({ ok: false, error: 'Uma ou mais correções possuem identificador inválido.' }, { status: 400 })
    }

    const correctionIds = Array.from(new Set(body.correctionIds as string[]))
    const admin = getSupabaseAdmin()
    const { data: recordedCount, error: recordError } = await admin.rpc('record_correction_usage_once', {
      p_user_id: user.id,
      p_request_id: body.requestId,
      p_correction_ids: correctionIds,
    })

    if (recordError) {
      console.error('Correction usage telemetry failed:', recordError)
      return NextResponse.json(
        { ok: false, error: 'Não foi possível registrar o uso das correções.' },
        { status: 503 }
      )
    }

    return NextResponse.json({ ok: true, recordedCount: Number(recordedCount) || 0 })
  } catch (error: unknown) {
    console.error('Correction usage API error:', error)
    return NextResponse.json(
      { ok: false, error: 'Serviço de telemetria temporariamente indisponível.' },
      { status: 503 }
    )
  }
}
