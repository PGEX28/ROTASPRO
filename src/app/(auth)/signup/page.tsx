'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react'
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [marketingOptIn, setMarketingOptIn] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) {
      setError('A senha deve ter no mínimo 6 caracteres.')
      return
    }
    setLoading(true)
    setError(null)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { 
        data: { full_name: name, marketing_consent: marketingOptIn, marketing_consent_text_version: '2027-01-01' },
        emailRedirectTo: `${window.location.origin}/auth/callback`
      },
    })

    if (error) {
      setError(error.message === 'User already registered'
        ? 'Este e-mail já está cadastrado. Faça login.'
        : 'Erro ao criar conta. Tente novamente.')
    } else {
      // When email confirmation is disabled, Supabase returns an active session
      // and there will be no confirmation callback to record the signup choice.
      if (marketingOptIn && data.session) {
        await fetch('/api/marketing-consent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscribed: true, source: 'signup' }),
        }).catch((consentError) => console.error('[Marketing consent] Failed to submit email signup preference:', consentError))
      }
      setSuccess(true)
      setTimeout(() => router.push('/login'), 3000)
    }
    setLoading(false)
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true)
    const secureCookie = window.location.protocol === 'https:' ? '; Secure' : ''
    const oauthNonce = crypto.randomUUID()
    document.cookie = marketingOptIn
      ? `rotaspro_marketing_opt_in=${oauthNonce}; Max-Age=600; Path=/; SameSite=Lax${secureCookie}`
      : `rotaspro_marketing_opt_in=; Max-Age=0; Path=/; SameSite=Lax${secureCookie}`
    const origin = window.location.origin
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/api/auth/callback?marketing_nonce=${encodeURIComponent(oauthNonce)}`,
      },
    })
  }

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5">
        <div className="text-center animate-pop-in">
          <div className="w-20 h-20 rounded-full border-2 border-[var(--green)] flex items-center justify-center mx-auto mb-4 shadow-[0_0_28px_var(--green-glow)]">
            <CheckCircle2 size={40} className="text-[var(--green)]" />
          </div>
          <h2 className="font-syne font-bold text-2xl text-[var(--text)] mb-2">Conta criada!</h2>
          <p className="text-[var(--text-muted)] text-sm">Verifique seu e-mail e faça login.<br />Redirecionando…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm animate-fade-up">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-[0_0_28px_var(--orange-glow)] mb-4">
            <Image src="/logo-app.png" alt="RotasPro" width={56} height={56} className="object-cover w-full h-full" />
          </div>
          <h1 className="font-syne font-extrabold text-2xl text-[var(--text)] tracking-tight">
            Rotas<span className="text-[var(--orange)]">Pro</span>
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">Crie sua conta gratuitamente</p>
        </div>

        <div className="card-base p-8 md:p-10">
          <div className="text-center mb-8">
            <h2 className="font-syne font-bold text-2xl text-[var(--text)] tracking-tight mb-2">Criar conta</h2>
            <p className="text-[var(--text-muted)] text-sm">Comece a otimizar suas rotas hoje</p>
          </div>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface2)] p-3 text-sm leading-6 text-[var(--text-muted)]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--orange)]"
                checked={marketingOptIn}
                onChange={(event) => setMarketingOptIn(event.target.checked)}
              />
              <span>Quero receber por e-mail novidades, dicas e ofertas do ROTAS PRO. Esta autorização é opcional e posso cancelar a qualquer momento.</span>
            </label>
            <p className="mt-3 text-center text-xs leading-5 text-[var(--text-muted)]">
              Ao utilizar o ROTAS PRO, consulte nossos <Link href="/termos-de-uso" className="text-[var(--orange)] underline underline-offset-2">Termos de Uso</Link> e nossa <Link href="/politica-de-privacidade" className="text-[var(--orange)] underline underline-offset-2">Política de Privacidade</Link>.
            </p>

          {/* Google OAuth Provider */}
          <div className="w-full flex justify-center mb-8">
            <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''}>
              <div className="w-full relative min-h-[44px]">
                {googleLoading && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface2)]/80 rounded-xl">
                    <span className="w-5 h-5 rounded-full border-2 border-[var(--orange)] border-t-[var(--orange-glow)] animate-spin" />
                  </div>
                )}
                <div className="w-[320px] mx-auto flex justify-center items-center google-login-wrapper">
                  <GoogleLogin
                    onSuccess={async (credentialResponse: any) => {
                      setGoogleLoading(true)
                      if (credentialResponse.credential) {
                        const { error } = await supabase.auth.signInWithIdToken({
                          provider: 'google',
                          token: credentialResponse.credential,
                        })
                        if (error) {
                          setError('Erro ao autenticar com o Google.')
                          setGoogleLoading(false)
                        } else {
                          if (marketingOptIn) {
                            try {
                              const consentResponse = await fetch('/api/marketing-consent', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ subscribed: true, source: 'signup' }),
                              })
                              if (!consentResponse.ok) {
                                window.location.href = '/settings'
                                return
                              }
                              const consentResult = await consentResponse.json()
                              if (!consentResult.klaviyoSynced) {
                                window.location.href = '/settings'
                                return
                              }
                            } catch (consentError) {
                              console.error('[Marketing consent] Failed to submit Google signup preference:', consentError)
                              window.location.href = '/settings'
                              return
                            }
                          }
                          window.location.href = '/dashboard'
                        }
                      }
                    }}
                    onError={() => {
                      setError('Falha na autenticação via Google.')
                    }}
                    theme="outline"
                    size="large"
                    text="signup_with"
                    shape="rectangular"
                    width="320"
                  />
                </div>
              </div>
            </GoogleOAuthProvider>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 mb-8">
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
            <span className="text-xs font-semibold text-[var(--text-dim)] uppercase tracking-widest text-center">ou e-mail</span>
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>

          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5 block">Nome completo</label>
              <input
                type="text"
                className="input-base"
                placeholder="Seu nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5 block">E-mail</label>
              <input
                type="email"
                className="input-base"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5 block">Senha</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-base pr-12"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary mt-2" disabled={loading}>
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Criando conta…
                </span>
              ) : (
                <>Criar conta <ArrowRight size={16} /></>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[var(--text-muted)] mt-5">
          Já tem conta?{' '}
          <Link href="/login" className="text-[var(--orange)] font-semibold hover:text-[var(--orange-light)] transition-colors">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
