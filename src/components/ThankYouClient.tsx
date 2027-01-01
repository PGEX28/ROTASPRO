'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  LoaderCircle,
  ReceiptText,
  ShieldCheck,
  Wallet,
} from 'lucide-react'

type PurchaseConfirmation = {
  status: 'paid'
  purchase: {
    id: string
    planName: string
    credits: number
    amountPaid: number
    createdAt: string
    paymentMethod: string
    isSubscription?: boolean
    subscriptionPeriod?: { startsAt: string; expiresAt: string } | null
  }
  currentCredits: number
}

type ViewState = 'loading' | 'pending' | 'success' | 'error'

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(value))
}

export default function ThankYouClient() {
  const [view, setView] = useState<ViewState>('loading')
  const [confirmation, setConfirmation] = useState<PurchaseConfirmation | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [pendingMessage, setPendingMessage] = useState('Seu pagamento ainda está sendo processado pelo banco. Esta página verifica automaticamente o status a cada poucos segundos.')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const orderId = new URLSearchParams(window.location.search).get('orderId')

    if (!orderId) {
      setErrorMessage('Não encontramos o número do pedido nesta página.')
      setView('error')
      return
    }

    let active = true
    let timeout: ReturnType<typeof setTimeout> | undefined

    const checkPayment = async () => {
      try {
        const response = await fetch(
          `/api/checkout/pix/confirmation?orderId=${encodeURIComponent(orderId)}`,
          {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
          }
        )

        const data = await response.json()
        if (!active) return

        if (response.status === 202) {
          setPendingMessage('Seu pagamento ainda está sendo processado pelo banco. Esta página verifica automaticamente o status a cada poucos segundos.')
          setView('pending')
          timeout = setTimeout(checkPayment, 3000)
          return
        }

        // O webhook grava o status antes de concluir a atualização do saldo.
        // Nesse intervalo, mantemos o estado de verificação em vez de exibir um saldo antigo.
        if (response.status === 503) {
          setPendingMessage('Pagamento confirmado. Estamos finalizando a ativação do seu plano ou saldo.')
          setView('pending')
          timeout = setTimeout(checkPayment, 2000)
          return
        }

        if (!response.ok) {
          throw new Error(data.error || 'Não foi possível localizar este pedido.')
        }

        if (data.status === 'paid' && data.purchase) {
          setConfirmation(data as PurchaseConfirmation)
          setView('success')
          return
        }

        setPendingMessage('Seu pagamento ainda está sendo processado pelo banco. Esta página verifica automaticamente o status a cada poucos segundos.')
        setView('pending')
        timeout = setTimeout(checkPayment, 3000)
      } catch (error) {
        if (!active) return
        setErrorMessage(error instanceof Error ? error.message : 'Ocorreu um erro ao verificar o pedido.')
        setView('error')
      }
    }

    void checkPayment()

    return () => {
      active = false
      if (timeout) clearTimeout(timeout)
    }
  }, [])

  async function copyOrderId() {
    if (!confirmation) return

    try {
      await navigator.clipboard.writeText(confirmation.purchase.id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setErrorMessage('Não foi possível copiar o número do pedido neste navegador.')
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[var(--bg)] px-4 py-8 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(255,106,0,0.13),transparent_68%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,106,0,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,106,0,0.08)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />

      <div className="relative z-10 flex w-full max-w-[540px] flex-col items-center">
        <Link href="/dashboard" className="mb-8 inline-flex items-center gap-2 text-sm font-extrabold tracking-[0.2em] text-[var(--text)] transition hover:opacity-80">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6A00] text-white">
            <ArrowRight size={17} strokeWidth={3} />
          </span>
          ROTAS<span className="text-[#FF6A00]">PRO</span>
        </Link>

        {view === 'loading' && (
          <section className="w-full rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[0_24px_90px_rgba(0,0,0,0.35)] sm:p-10" aria-live="polite">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF6A00]/10 text-[#FF6A00]">
              <LoaderCircle size={32} className="animate-spin" />
            </div>
            <h1 className="font-barlow-cond text-3xl font-extrabold text-[var(--text)]">Verificando pagamento</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">Estamos consultando a confirmação do seu pedido. Só exibiremos a aprovação quando ela estiver registrada.</p>
          </section>
        )}

        {view === 'pending' && (
          <section className="w-full rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[0_24px_90px_rgba(0,0,0,0.35)] sm:p-10" aria-live="polite">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF6A00]/10 text-[#FF6A00]">
              <Clock3 size={32} />
            </div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#FF6A00]">RotasPro · PIX</p>
            <h1 className="font-barlow-cond text-3xl font-extrabold text-[var(--text)]">{pendingMessage.startsWith('Pagamento confirmado') ? 'Atualizando seu acesso' : 'Aguardando confirmação'}</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">{pendingMessage}</p>
            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)]">
              <LoaderCircle size={14} className="animate-spin text-[#FF6A00]" />
              Não feche esta página enquanto aguarda
            </div>
            <Link href="/dashboard" className="mt-7 block text-sm font-semibold text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-4 transition hover:text-[var(--text)]">
              Voltar ao painel
            </Link>
          </section>
        )}

        {view === 'error' && (
          <section className="w-full rounded-[28px] border border-red-500/20 bg-[var(--surface)] p-8 text-center shadow-[0_24px_90px_rgba(0,0,0,0.35)] sm:p-10" aria-live="assertive">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
              <AlertCircle size={32} />
            </div>
            <h1 className="font-barlow-cond text-3xl font-extrabold text-[var(--text)]">Não foi possível verificar</h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{errorMessage}</p>
            <div className="mt-7 flex flex-col gap-3">
              <Link href="/login" className="rounded-xl bg-[#FF6A00] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#ff7b1a]">
                Entrar na minha conta
              </Link>
              <Link href="/history" className="rounded-xl border border-[var(--border)] px-5 py-3.5 text-sm font-bold text-[var(--text-muted)] transition hover:bg-[var(--surface2)] hover:text-[var(--text)]">
                Ver meus pedidos
              </Link>
            </div>
          </section>
        )}

        {view === 'success' && confirmation && (
          <section className="w-full rounded-[28px] border border-[rgba(34,208,122,0.2)] bg-[var(--surface)] p-6 shadow-[0_24px_90px_rgba(0,0,0,0.38)] sm:p-9" aria-live="polite">
            <div className="flex flex-col items-center text-center">
              <div className="animate-pop-in mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[rgba(34,208,122,0.35)] bg-[rgba(34,208,122,0.12)] text-[var(--green)] shadow-[0_0_44px_rgba(34,208,122,0.16)] motion-reduce:animate-none">
                <CheckCircle2 size={44} strokeWidth={2.2} />
              </div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--green)]">Pagamento confirmado</p>
              <h1 className="font-barlow-cond text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl">Pagamento aprovado!</h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
                {confirmation.purchase.isSubscription ? 'Obrigado pela confiança! Sua assinatura mensal foi ativada e já libera processamentos ilimitados.' : 'Obrigado pela sua compra! Seus créditos já estão disponíveis.'}
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <ReceiptText size={17} className="text-[#FF6A00]" />
                <h2 className="font-barlow-cond text-lg font-bold text-[var(--text)]">Resumo da compra</h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs text-[var(--text-muted)]">Plano adquirido</span>
                  <span className="max-w-[60%] break-words text-right text-sm font-bold text-[var(--text)]">{confirmation.purchase.planName}</span>
                </div>
                {confirmation.purchase.isSubscription ? (
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[var(--text-muted)]">Validade do plano</span>
                    <span className="text-right text-sm font-bold text-[var(--green)]">
                      {confirmation.purchase.subscriptionPeriod?.expiresAt ? 'Até ' + formatDate(confirmation.purchase.subscriptionPeriod.expiresAt) : '1 mês'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[var(--text-muted)]">Créditos recebidos</span>
                    <span className="text-right text-sm font-bold text-[var(--green)]">+{confirmation.purchase.credits}</span>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs text-[var(--text-muted)]">Valor pago</span>
                  <span className="text-right text-sm font-bold text-[var(--text)]">{formatCurrency(confirmation.purchase.amountPaid)}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs text-[var(--text-muted)]">Forma de pagamento</span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                    <CreditCard size={14} className="text-[var(--text-muted)]" /> {confirmation.purchase.paymentMethod}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs text-[var(--text-muted)]">Data e hora</span>
                  <span className="text-right text-sm font-semibold text-[var(--text)]">{formatDate(confirmation.purchase.createdAt)}</span>
                </div>
                <div className="border-t border-[var(--border)] pt-4">
                  <span className="mb-2 block text-xs text-[var(--text-muted)]">Número do pedido</span>
                  <div className="flex min-w-0 items-center gap-2">
                    <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-[var(--text)]">{confirmation.purchase.id}</code>
                    <button
                      type="button"
                      onClick={copyOrderId}
                      aria-label="Copiar número do pedido"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition hover:border-[#FF6A00]/50 hover:text-[#FF6A00] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF6A00]"
                    >
                      {copied ? <Check size={15} className="text-[var(--green)]" /> : <Copy size={15} />}
                    </button>
                  </div>
                  {copied && <p className="mt-1 text-right text-[10px] font-semibold text-[var(--green)]">Número copiado</p>}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[rgba(255,106,0,0.22)] bg-[rgba(255,106,0,0.07)] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF6A00]/15 text-[#FF6A00]">
                  <Wallet size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">{confirmation.purchase.isSubscription ? 'Acesso ilimitado ativo até' : 'Seu saldo atual'}</p>
                  <p className="font-barlow-cond text-2xl font-extrabold leading-none text-[var(--text)]">
                    {confirmation.purchase.isSubscription && confirmation.purchase.subscriptionPeriod?.expiresAt
                      ? formatDate(confirmation.purchase.subscriptionPeriod.expiresAt)
                      : <>{confirmation.currentCredits} <span className="text-base font-semibold text-[var(--text-muted)]">créditos</span></>}
                  </p>
                </div>
                <ShieldCheck size={19} className="shrink-0 text-[var(--green)]" />
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3">
              <Link href="/dashboard" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6A00] px-5 py-4 text-center text-sm font-extrabold text-white shadow-[0_8px_26px_rgba(255,106,0,0.2)] transition hover:-translate-y-0.5 hover:bg-[#ff7b1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A00]">
                {confirmation.purchase.isSubscription ? 'Acessar meu painel' : 'Começar a usar meus créditos'} <ArrowRight size={17} />
              </Link>
              <Link href="/history" className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] px-5 py-3.5 text-sm font-bold text-[var(--text-muted)] transition hover:border-[var(--text-muted)] hover:bg-[var(--surface2)] hover:text-[var(--text)]">
                Ver meus pedidos
              </Link>
            </div>
          </section>
        )}

        <footer className="mt-7 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-[var(--text-muted)]">
          <ShieldCheck size={13} className="text-[var(--green)]" />
          Precisa de ajuda? Fale com o suporte.
        </footer>
      </div>
    </main>
  )
}
