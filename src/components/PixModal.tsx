'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, Copy, Check, QrCode, ShieldCheck, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

interface PixModalProps {
  isOpen: boolean
  onClose: () => void
  onPaid?: () => void
  pixData: {
    qrCode: string
    qrCodeBase64: string
    status: string
    amount: number
    orderId: string
    purchaseType?: 'subscription' | 'credits'
  } | null
}

export default function PixModal({ isOpen, onClose, onPaid, pixData }: PixModalProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState('pending')
  const [statusCheckFailed, setStatusCheckFailed] = useState(false)
  const notifiedOrderRef = useRef<string | null>(null)

  useEffect(() => {
    if (!isOpen || !pixData?.orderId) return

    let active = true
    let timeout: ReturnType<typeof setTimeout> | undefined

    setPaymentStatus('pending')
    setStatusCheckFailed(false)

    const checkStatus = async () => {
      try {
        const response = await fetch(
          `/api/checkout/pix/status?orderId=${encodeURIComponent(pixData.orderId)}`,
          { method: 'GET', cache: 'no-store', credentials: 'same-origin' }
        )

        if (!response.ok) {
          throw new Error(`Falha ao consultar pagamento (${response.status})`)
        }

        const data: { status?: string } = await response.json()
        if (!active) return

        setStatusCheckFailed(false)

        if (data.status === 'paid') {
          setPaymentStatus('paid')
          if (notifiedOrderRef.current !== pixData.orderId) {
            notifiedOrderRef.current = pixData.orderId
            onPaid?.()
            router.push(`/obrigado?orderId=${encodeURIComponent(pixData.orderId)}`)
          }
          return
        }

        setPaymentStatus(data.status || 'pending')
      } catch (error) {
        if (!active) return
        console.error('Erro ao consultar status do PIX:', error)
        setStatusCheckFailed(true)
      }

      if (active) timeout = setTimeout(checkStatus, 3000)
    }

    timeout = setTimeout(checkStatus, 1500)

    return () => {
      active = false
      if (timeout) clearTimeout(timeout)
    }
  }, [isOpen, pixData?.orderId, onPaid, router])

  if (!isOpen || !pixData) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pixData.qrCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Não foi possível copiar o código PIX:', error)
    }
  }

  const isPaid = paymentStatus === 'paid'

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="relative bg-[var(--surface)] border border-[var(--border)] rounded-3xl w-full max-w-md overflow-hidden shadow-[0_0_100px_rgba(240,58,23,0.2)] animate-in zoom-in-95 duration-200">
        <div className="p-6 pb-0 flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[rgba(240,58,23,0.1)] flex items-center justify-center border border-[rgba(240,58,23,0.2)]">
              {isPaid ? (
                <CheckCircle2 size={20} className="text-[var(--green)]" />
              ) : (
                <QrCode size={20} className="text-[var(--orange)]" />
              )}
            </div>
            <div>
              <h3 className="font-syne font-extrabold text-lg text-[var(--text)]">
                {isPaid ? 'Pagamento aprovado' : 'Pagamento PIX'}
              </h3>
              <p className="text-[var(--text-muted)] text-[11px] uppercase tracking-widest font-bold">Mercado Pago</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-full hover:bg-[var(--surface2)] transition-colors text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-8 flex flex-col items-center gap-6">
          {isPaid ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="w-20 h-20 rounded-full bg-[rgba(34,197,94,0.12)] flex items-center justify-center">
                <CheckCircle2 size={48} className="text-[var(--green)]" />
              </div>
              <p className="font-syne font-extrabold text-2xl text-[var(--text)]">Tudo certo!</p>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {pixData.purchaseType === 'subscription' ? 'Seu pagamento foi confirmado e sua assinatura mensal já está ativa.' : 'Seu pagamento foi confirmado e seus créditos já estão disponíveis na conta.'}
              </p>
            </div>
          ) : (
            <>
              <div className="relative p-4 bg-white rounded-2xl shadow-xl">
                <img
                  src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                  alt="QR Code Pix"
                  className="w-48 h-48 md:w-56 md:h-56"
                />
                <div className="absolute inset-0 border-4 border-dashed border-[rgba(240,58,23,0.1)] rounded-2xl pointer-events-none" />
              </div>

              <div className="text-center">
                <p className="text-[var(--text-muted)] text-xs mb-1 uppercase font-bold tracking-tight">Valor Total</p>
                <p className="font-syne font-extrabold text-3xl text-[var(--text)]">R$ {pixData.amount.toFixed(2).replace('.', ',')}</p>
              </div>

              <div className="w-full flex flex-col gap-2">
                <p className="text-[var(--text-muted)] text-[10px] uppercase font-bold text-center tracking-widest">Código Pix "Copia e Cola"</p>
                <div className="flex items-center gap-2 p-3 bg-[var(--surface2)] border border-[var(--border-subtle)] rounded-xl group hover:border-[var(--orange)] transition-all">
                  <input
                    readOnly
                    aria-label="Código PIX copia e cola"
                    value={pixData.qrCode}
                    className="bg-transparent border-none text-xs text-[var(--text-muted)] flex-1 focus:outline-none overflow-hidden text-ellipsis whitespace-nowrap"
                  />
                  <button
                    onClick={handleCopy}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
                      copied
                        ? 'bg-[var(--green)] text-white'
                        : 'bg-[var(--orange)] text-white hover:scale-105 active:scale-95'
                    }`}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 px-4 py-2 bg-[rgba(240,58,23,0.05)] border border-[rgba(240,58,23,0.1)] rounded-full">
                  <Loader2 size={12} className="text-[var(--orange)] animate-spin" />
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Aguardando confirmação...</span>
                </div>
                {statusCheckFailed && (
                  <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] text-center">
                    <AlertCircle size={13} />
                    Não foi possível atualizar agora. Vamos tentar novamente.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-8 py-6 bg-[rgba(0,0,0,0.2)] flex flex-col gap-4 border-t border-[var(--border)]">
          {!isPaid && (
            <div className="flex items-start gap-3">
              <ShieldCheck size={18} className="text-[var(--green)] flex-shrink-0" />
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                {pixData.purchaseType === 'subscription' ? 'Seu plano será ativado após a confirmação do PIX. Você poderá acompanhar a validade e renovar pelo Dashboard.' : 'O saldo será creditado após a confirmação do pagamento. Você pode fechar esta janela e consultar seu saldo depois.'}
              </p>
            </div>
          )}

          <button
            onClick={onClose}
            className={`w-full py-4 rounded-xl text-sm font-bold transition-colors ${
              isPaid
                ? 'bg-[var(--green)] text-white hover:opacity-90'
                : 'border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface2)]'
            }`}
          >
            {isPaid ? 'Concluir' : 'Fechar e Ver Saldo no Dashboard'}
          </button>
        </div>
      </div>
    </div>
  )
}
