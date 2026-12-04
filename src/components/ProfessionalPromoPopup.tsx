'use client'

import { useEffect, useState } from 'react'
import { X, Zap, ShieldCheck, Clock } from 'lucide-react'
import PixModal from '@/components/PixModal'

type PixData = {
  qrCode: string
  qrCodeBase64: string
  status: string
  amount: number
  orderId: string
}

const PROMOTION_CODE = 'PROFISSIONAL30'
const PROMOTION_END = Date.parse('2027-01-01T03:00:00.000Z')

export default function ProfessionalPromoPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pixData, setPixData] = useState<PixData | null>(null)
  const [pixOpen, setPixOpen] = useState(false)

  useEffect(() => {
    if (Date.now() < PROMOTION_END) setIsOpen(true)
  }, [])

  function handleClose() {
    setIsOpen(false)
  }

  async function handlePurchase() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/checkout/pix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id: 'profissional', promotionCode: PROMOTION_CODE }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível gerar o PIX.')
      if (!data.qrCode || !data.qrCodeBase64 || !data.orderId) {
        throw new Error('O Mercado Pago não retornou os dados completos do PIX.')
      }
      setPixData(data)
      setPixOpen(true)
      setIsOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar o pagamento.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="professional-promo-title">
          <button type="button" aria-label="Fechar promoção" className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={handleClose} />
          <section className="relative w-full max-w-md overflow-visible rounded-3xl border border-[rgba(249,115,22,0.45)] bg-[var(--surface)] shadow-[0_0_90px_rgba(249,115,22,0.22)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-orange-500 via-amber-300 to-orange-500" />
            <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-orange-400">
              Oferta especial RotasPro
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Fechar" className="absolute right-4 top-4 rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface2)]">
              <X size={19} />
            </button>
            <div className="relative z-10 flex flex-col items-center px-6 pb-7 pt-5 text-center sm:px-8">
              <div className="mb-5 rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-orange-400">
                Oferta especial RotasPro
              </div>
              <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                <Zap size={28} fill="currentColor" />
              </div>
              <h2 id="professional-promo-title" className="font-syne text-3xl font-extrabold leading-tight text-[var(--text)] sm:text-4xl">
                30% DE DESCONTO!
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">Aproveite o Plano Profissional com uma condição especial.</p>

              <div className="my-6 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface2)] px-5 py-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Plano Profissional · 60 créditos</p>
                <div className="mt-3 flex items-center justify-center gap-3">
                  <span className="text-lg text-[var(--text-muted)] line-through">R$ 50,00</span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-emerald-400">-30%</span>
                </div>
                <p className="mt-1 font-syne text-5xl font-extrabold tracking-tight text-emerald-400">R$ 35,00</p>
                <p className="mt-2 text-sm font-semibold text-[var(--text-muted)]">Você economiza R$ 15,00</p>
              </div>

              <div className="mb-5 flex items-center gap-2 text-xs font-semibold text-amber-400">
                <Clock size={14} /> Válido somente até 31/12/2026
              </div>
              {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
              <button type="button" onClick={handlePurchase} disabled={loading} className="w-full rounded-xl bg-orange-500 px-5 py-4 font-syne text-base font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? 'GERANDO PIX...' : 'QUERO APROVEITAR POR R$ 35'}
              </button>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <ShieldCheck size={13} className="text-emerald-400" /> Pagamento seguro via PIX · 60 créditos
              </p>
              <button type="button" onClick={() => setIsOpen(false)} className="mt-3 px-3 py-1 text-xs text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text)]">
                Talvez depois
              </button>
            </div>
          </section>
        </div>
      )}
      <PixModal isOpen={pixOpen} onClose={() => setPixOpen(false)} pixData={pixData} />
    </>
  )
}
