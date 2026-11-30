import { NextResponse } from 'next/server'
import { createClient as createServerClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_METRICS = 100
const RISK_PRIORITY = { OK: 0, SUSPECT: 1, INVALID: 2 } as const
type Risk = keyof typeof RISK_PRIORITY

export async function POST(req: Request) {
  try {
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

    // Keep the existing risk telemetry used by the adaptive correction system.
    // Risk values are allowlisted; arbitrary client values are never persisted.
    const uniqueMetrics = new Map<string, Risk>()
    for (const metric of metrics) {
      const isObject = metric !== null && typeof metric === 'object' && !Array.isArray(metric)
      const id = typeof metric === 'string'
        ? metric
        : isObject
          ? (metric as { id?: unknown }).id
          : null
      const riskValue = isObject ? (metric as { risk?: unknown }).risk : 'OK'
      const risk: Risk = riskValue === undefined ? 'OK' : riskValue as Risk

      if (typeof id !== 'string' || !UUID_RE.test(id) || !Object.prototype.hasOwnProperty.call(RISK_PRIORITY, risk)) {
        return NextResponse.json({ ok: false, error: 'Métrica inválida' }, { status: 400 })
      }

      const previous = uniqueMetrics.get(id)
      if (!previous || RISK_PRIORITY[risk] > RISK_PRIORITY[previous]) {
        uniqueMetrics.set(id, risk)
      }
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      console.error('Supabase admin configuration is missing for corrections usage')
      return NextResponse.json({ ok: false, error: 'Serviço indisponível' }, { status: 503 })
    }

    // The database function locks each correction row and updates every metric
    // and auto-disable transition atomically, preserving the existing behavior.
    const admin = getSupabaseAdmin()
    const { error } = await admin.rpc('increment_correction_usage', {
      p_metrics: Array.from(uniqueMetrics, ([id, risk]) => ({ id, risk })),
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
