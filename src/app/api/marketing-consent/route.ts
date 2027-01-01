import { createClient } from '@/lib/supabase-server'
import { syncKlaviyoEmailConsent } from '@/lib/klaviyo-consent'

const CONSENT_TEXT_VERSION = '2027-01-01'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return Response.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('marketing_consent_events')
    .select('action, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[Marketing consent] Failed to read preference:', error.message)
    return Response.json({ error: 'Não foi possível carregar sua preferência.' }, { status: 500 })
  }

  const decided = data?.action === 'subscribed' || data?.action === 'unsubscribed'

  return Response.json({
    subscribed: data?.action === 'subscribed',
    decided,
    updatedAt: data?.created_at ?? null,
    klaviyoConfigured: Boolean(process.env.KLAVIYO_PRIVATE_API_KEY),
  })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return Response.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: 'Origem da requisição inválida.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const action = body?.subscribed === true
    ? 'subscribed'
    : body?.subscribed === false
      ? 'unsubscribed'
      : null
  const source = body?.source === 'signup'
    ? 'signup'
    : body?.source === 'dashboard_prompt'
      ? 'dashboard_prompt'
      : 'account_settings'

  if (!action) {
    return Response.json({ error: 'Preferência inválida.' }, { status: 400 })
  }

  if (!user.email) {
    return Response.json({ error: 'Sua conta não possui um e-mail válido.' }, { status: 400 })
  }

  const { data: latest, error: readError } = await supabase
    .from('marketing_consent_events')
    .select('action, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (readError) {
    console.error('[Marketing consent] Failed to check preference:', readError.message)
    return Response.json({ error: 'Não foi possível salvar sua preferência.' }, { status: 500 })
  }

  let updatedAt = latest?.created_at ?? null

  if (latest?.action !== action) {
    const { data: inserted, error: insertError } = await supabase
      .from('marketing_consent_events')
      .insert({
        user_id: user.id,
        channel: 'email',
        purpose: 'product_marketing',
        action,
        consent_text_version: CONSENT_TEXT_VERSION,
        source,
      })
      .select('created_at')
      .single()

    if (insertError) {
      console.error('[Marketing consent] Failed to record preference:', insertError.message)
      return Response.json({ error: 'Não foi possível registrar sua preferência.' }, { status: 500 })
    }

    updatedAt = inserted.created_at
  }

  const sync = await syncKlaviyoEmailConsent(user.email, action)

  return Response.json({
    ok: true,
    subscribed: action === 'subscribed',
    updatedAt,
    klaviyoSynced: sync.synced,
    syncReason: sync.reason ?? null,
  })
}
