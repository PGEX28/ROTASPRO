import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase-server'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_METRICS = 100

export async function POST(req: Request) {
  try {
    // Authenticate the caller using the session cookie. This route is called
    // by the dashboard, but must not rely on the dashboard itself for auth.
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

    // The browser is not a trusted source for risk classifications. Accept the
    // existing { id, risk } shape for compatibility, but only use its ID.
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

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('Supabase admin configuration is missing for corrections usage')
      return NextResponse.json({ ok: false, error: 'Serviço indisponível' }, { status: 503 })
    }

    const supabaseAdmin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    for (const id of uniqueIds) {
      const { data: curr, error: selectError } = await supabaseAdmin
        .from('address_corrections')
        .select('usage_count')
        .eq('id', id)
        .maybeSingle()

      if (selectError) {
        console.error('Failed to read correction usage', selectError)
        return NextResponse.json({ ok: false, error: 'Falha ao registrar uso' }, { status: 500 })
      }
      if (!curr) continue

      const { error: updateError } = await supabaseAdmin
        .from('address_corrections')
        .update({
          usage_count: (curr.usage_count || 0) + 1,
          last_used_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (updateError) {
        console.error('Failed to update correction usage', updateError)
        return NextResponse.json({ ok: false, error: 'Falha ao registrar uso' }, { status: 500 })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Erro geral /corrections/usage', err)
    return NextResponse.json({ ok: false, error: 'Erro interno' }, { status: 500 })
  }
}
