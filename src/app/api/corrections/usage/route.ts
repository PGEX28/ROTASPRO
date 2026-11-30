import { NextResponse } from 'next/server'
import { createClient as createServerClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_METRICS = 100

export async function POST(req: Request) {
  try {
    // Authenticate the caller using the session cookie. The dashboard itself
    // is not a security boundary.
    const supabase = await createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ ok: false, error: 'JSON inválido' }, { status: 400 })
    }

    const metrics = (body as { metrics?: unknown } | null)?.metrics
    if (!Array.isArray(metrics) || metrics.length === 0 || metrics.length > MAX_METRICS) {
      return NextResponse.json({ ok: false, error: 'Lista inválida' }, { status: 400 })
    }

    // Preserve the existing { id, risk } request shape for compatibility,
    // but never trust client-provided risk classifications.
    const ids: string[] = []
    for (const metric of metrics) {
      const id = typeof metric === 'string'
        ? metric
        : metric && typeof metric === 'object' && !Array.isArray(metric)
          ? (metric as { id?: unknown }).id
          : null

      if (typeof id !== 'string' || !UUID_RE.test(id)) {
        return NextResponse.json({ ok: false, error: 'Métrica inválida' }, { status: 400 })
      }
      ids.push(id)
    }

    // Count each correction at most once per request.
    const uniqueIds = [...new Set(ids)]

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      console.error('Supabase admin configuration is missing for corrections usage')
      return NextResponse.json({ ok: false, error: 'Serviço indisponível' }, { status: 503 })
    }

    // A single SQL UPDATE makes the increments atomic under concurrent requests.
    const admin = getSupabaseAdmin()
    const { error } = await admin.rpc('increment_correction_usage', {
      p_correction_ids: uniqueIds,
    })

    if (error) {
      console.error('Failed to increment correction usage', error)
      return NextResponse.json({ ok: false, error: 'Falha ao registrar uso' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Erro geral /corrections/usage', err)
    return NextResponse.json({ ok: false, error: 'Erro interno' }, { status: 500 })
  }
}
