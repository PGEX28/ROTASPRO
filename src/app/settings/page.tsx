'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/ui/Navbar'
import { createClient } from '@/lib/supabase'
import { CheckCircle2, Mail, Save } from 'lucide-react'

export default function SettingsPage() {
  const [subscribed, setSubscribed] = useState(false)
  const [savedSubscribed, setSavedSubscribed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadPreference() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          window.location.href = '/login'
          return
        }

        const response = await fetch('/api/marketing-consent', { cache: 'no-store' })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Falha ao carregar preferência.')

        if (active) {
          setSubscribed(result.subscribed === true)
          setSavedSubscribed(result.subscribed === true)
          if (result.subscribed && !result.klaviyoConfigured) {
            setWarning('Sua autorização está registrada no ROTAS PRO, mas a sincronização com o Klaviyo aguarda a configuração da chave privada no servidor.')
          }
        }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Não foi possível carregar sua preferência.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPreference()
    return () => { active = false }
  }, [])

  async function savePreference() {
    setSaving(true)
    setMessage(null)
    setWarning(null)

    try {
      const response = await fetch('/api/marketing-consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscribed }),
      })
      const result = await response.json()

      if (!response.ok) throw new Error(result.error || 'Não foi possível salvar sua preferência.')

      setSavedSubscribed(result.subscribed === true)
      setMessage(result.subscribed
        ? 'Sua preferência foi registrada.'
        : 'Seu descadastro foi registrado.')

      if (!result.klaviyoSynced) {
        setWarning(result.syncReason === 'missing_api_key'
          ? 'A preferência foi registrada no ROTAS PRO, mas a integração com o Klaviyo ainda precisa ser configurada.'
          : 'A preferência foi registrada no ROTAS PRO, mas não conseguimos confirmar a sincronização com o Klaviyo. Tente novamente ou contate o suporte.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Erro ao salvar preferência.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="mx-auto w-full max-w-3xl px-5 py-10">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--orange)]">Sua conta</p>
          <h1 className="mt-2 font-syne text-3xl font-extrabold text-[var(--text)]">Preferências de comunicação</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Escolha se deseja receber novidades e conteúdos do ROTAS PRO por e-mail.</p>
        </div>

        <section className="card-base p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(240,58,23,0.1)] text-[var(--orange)]">
              <Mail size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-syne text-lg font-bold text-[var(--text)]">E-mails de marketing</h2>
              <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">
                Receba dicas, novidades, atualizações de produto e ofertas do ROTAS PRO.
                Esta autorização é opcional e não altera o funcionamento da sua conta.
              </p>

              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface2)] p-4">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[var(--orange)]"
                  checked={subscribed}
                  disabled={loading || saving}
                  onChange={(event) => setSubscribed(event.target.checked)}
                />
                <span className="text-sm leading-6 text-[var(--text)]">
                  Quero receber e-mails com novidades, dicas e ofertas do ROTAS PRO. Posso cancelar a qualquer momento nas configurações da minha conta.
                </span>
              </label>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={savePreference}
                  disabled={loading || saving || (subscribed === savedSubscribed && !subscribed)}
                  className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Salvando…' : subscribed && subscribed === savedSubscribed ? 'Reenviar sincronização' : 'Salvar preferência'}
                </button>
                {savedSubscribed && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--green)]">
                    <CheckCircle2 size={15} /> Inscrição ativa
                  </span>
                )}
              </div>

              {loading && <p className="mt-4 text-xs text-[var(--text-muted)]">Carregando preferência…</p>}
              {message && <p role="status" className="mt-4 text-sm text-[var(--text-muted)]">{message}</p>}
              {warning && <p role="alert" className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">{warning}</p>}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
