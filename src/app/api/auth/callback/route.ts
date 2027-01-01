import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { syncKlaviyoEmailConsent } from '@/lib/klaviyo-consent'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const marketingNonce = searchParams.get('marketing_nonce')
  const consentCookie = request.cookies.get('rotaspro_marketing_opt_in')?.value
  const next = searchParams.get('next') ?? '/dashboard'

  if (!code) {
    console.error('[Auth Callback] Código OAuth ausente na URL.')
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  // Criamos o redirect ANTES, para poder escrever os cookies nele
  const response = NextResponse.redirect(`${origin}${next}`)

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[Auth Callback] Erro ao trocar código por sessão:', error.message)
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
  }

  // Persist an explicit signup opt-in carried through the Google OAuth redirect.
  if (marketingNonce && consentCookie && marketingNonce === consentCookie) {
    const { data: { user } } = await supabase.auth.getUser()
    const accountCreatedAt = user?.created_at ? new Date(user.created_at).getTime() : 0
    const isNewSignup = accountCreatedAt > 0 && Date.now() - accountCreatedAt < 10 * 60 * 1000

    if (user?.email && isNewSignup) {
      const { error: consentError } = await supabase
        .from('marketing_consent_events')
        .insert({
          user_id: user.id,
          channel: 'email',
          purpose: 'product_marketing',
          action: 'subscribed',
          consent_text_version: '2027-01-01',
          source: 'signup',
        })

      if (!consentError) {
        await syncKlaviyoEmailConsent(user.email, 'subscribed')
      } else {
        console.error('[Marketing consent] Failed to record Google OAuth signup preference:', consentError.message)
      }
    }
  }

  response.cookies.set('rotaspro_marketing_opt_in', '', {
    path: '/',
    maxAge: 0,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })

  // Sessão criada com sucesso — cookies já estão no response
  return response
}
