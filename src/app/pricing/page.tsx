'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Navbar from '@/components/ui/Navbar'
import PixModal from '@/components/PixModal'
import { SUBSCRIPTION_PRICE } from '@/lib/plans'
import { Check, Zap, ShieldCheck, Infinity, CalendarClock, RefreshCw } from 'lucide-react'

function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, '')
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
  let sum = 0
  for (let index = 0; index < 9; index++) sum += Number(cpf[index]) * (10 - index)
  let digit = (sum * 10) % 11
  if (digit === 10) digit = 0
  if (digit !== Number(cpf[9])) return false
  sum = 0
  for (let index = 0; index < 10; index++) sum += Number(cpf[index]) * (11 - index)
  digit = (sum * 10) % 11
  if (digit === 10) digit = 0
  return digit === Number(cpf[10])
}

export default function PricingPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cpf, setCpf] = useState('')
  const [pixData, setPixData] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const requestIdRef = useRef<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubscription() {
    if (!isValidCpf(cpf)) {
      setError('Informe um CPF válido para gerar o PIX.')
      return
    }

    setLoading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      router.push('/login')
      return
    }

    try {
      if (!requestIdRef.current) requestIdRef.current = crypto.randomUUID()
      const response = await fetch('/api/checkout/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: requestIdRef.current, cpf: cpf.replace(/\D/g, '') }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível gerar o PIX.')

      requestIdRef.current = null
      if (data.alreadyPaid && data.orderId) {
        router.push('/obrigado?orderId=' + encodeURIComponent(data.orderId))
        return
      }
      setPixData(data)
      setIsModalOpen(true)
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : 'Erro ao preparar o pagamento.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col items-center px-4 py-10 md:py-16">
        <div className="w-full max-w-5xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[rgba(240,58,23,0.28)] bg-[rgba(240,58,23,0.1)] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-[var(--orange-light)]">
              <Zap size={12} fill="currentColor" /> Plano mensal ROTAS PRO
            </div>
            <h1 className="font-syne text-3xl font-extrabold leading-tight tracking-tight text-[var(--text)] md:text-5xl">
              Tudo liberado por <span className="text-[var(--orange)]">um preço fixo</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-muted)]">
              Processe quantas planilhas precisar durante o período contratado. Sem comprar créditos e sem limite mensal de processamentos.
            </p>
          </div>

          <section className="relative mx-auto max-w-2xl overflow-hidden rounded-3xl border-2 border-[var(--orange)] bg-[var(--surface)] shadow-[0_0_60px_rgba(240,58,23,0.16)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-[var(--orange)]" />
            <div className="p-7 md:p-10">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--orange)]">Assinatura mensal</p>
                  <h2 className="mt-2 font-syne text-2xl font-extrabold text-[var(--text)] md:text-3xl">ROTAS PRO Mensal</h2>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">Para quem usa o ROTAS PRO na rotina de entregas.</p>
                </div>
                <div className="rounded-2xl bg-[rgba(240,58,23,0.1)] p-3 text-[var(--orange)]">
                  <Infinity size={30} />
                </div>
              </div>

              <div className="my-8 border-y border-[var(--border-subtle)] py-7">
                <div className="flex items-end justify-center gap-2">
                  <span className="pb-1 text-sm font-semibold text-[var(--text-muted)]">R$</span>
                  <span className="font-syne text-6xl font-extrabold leading-none text-[var(--text)]">{SUBSCRIPTION_PRICE.toFixed(2).replace('.', ',')}</span>
                  <span className="pb-1 text-sm text-[var(--text-muted)]">/ mês</span>
                </div>
                <p className="mt-3 text-center text-xs text-[var(--text-muted)]">Pagamento manual via PIX a cada renovação</p>
              </div>

              <ul className="grid gap-4 sm:grid-cols-2">
                {[
                  'Processamentos ilimitados durante o período ativo',
                  'Sem limite mensal de planilhas',
                  'Acesso ao histórico de processamentos',
                  'Funciona no celular e no computador',
                  'Renovação simples por PIX',
                  'Sem cobrança automática ou cartão',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[var(--text-muted)]">
                    <Check size={17} className="mt-0.5 shrink-0 text-[var(--green)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <label htmlFor="subscription-cpf" className="mb-2 block text-sm font-semibold text-[var(--text)]">CPF do pagador</label>
                <input
                  id="subscription-cpf"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={14}
                  value={cpf}
                  onChange={(event) => {
                    setCpf(formatCpf(event.target.value))
                    requestIdRef.current = null
                    setError(null)
                  }}
                  placeholder="000.000.000-00"
                  className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-4 py-3 text-base text-[var(--text)] outline-none transition focus:border-[var(--orange)]"
                  aria-describedby="subscription-cpf-help"
                />
                <p id="subscription-cpf-help" className="mt-2 text-xs leading-relaxed text-[var(--text-dim)]">
                  Necessário para gerar o PIX. O CPF é enviado ao Mercado Pago e não é salvo no ROTAS PRO.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSubscription}
                disabled={loading}
                className="mt-9 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--orange)] px-5 py-4 font-syne text-base font-extrabold text-white shadow-[0_4px_30px_rgba(240,58,23,0.3)] transition hover:-translate-y-0.5 hover:bg-[var(--orange-light)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <><Zap size={18} fill="currentColor" /> Gerar PIX de R$ {SUBSCRIPTION_PRICE.toFixed(2).replace('.', ',')}</>}
              </button>
              <p className="mt-4 text-center text-xs leading-relaxed text-[var(--text-dim)]">
                O acesso é liberado somente após a confirmação do pagamento. Ao vencer, o plano é suspenso até uma nova renovação.
              </p>
            </div>
          </section>

          <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
            {[
              { Icon: ShieldCheck, title: 'Pagamento seguro', text: 'Confirmação pelo Mercado Pago.' },
              { Icon: CalendarClock, title: 'Você controla', text: 'Pague novamente apenas quando quiser renovar.' },
              { Icon: RefreshCw, title: 'Sem renovação automática', text: 'Nenhuma cobrança recorrente ou cartão.' },
            ].map(({ Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 text-center">
                <Icon size={23} className="mx-auto text-[var(--orange)]" />
                <h3 className="mt-3 text-sm font-bold text-[var(--text)]">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{text}</p>
              </div>
            ))}
          </div>

          {error && (
            <div role="alert" className="mx-auto mt-6 max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <p className="mt-10 text-center text-xs text-[var(--text-dim)]">
            Compras antigas de créditos continuam válidas e podem ser utilizadas normalmente.
          </p>
        </div>
      </main>

      <PixModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPaid={() => router.refresh()}
        pixData={pixData}
      />
    </div>
  )
}
