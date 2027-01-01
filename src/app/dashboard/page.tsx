'use client'

// Deploy Trigger: Syncing with Supabase schema update (is_basic column)
import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Link from 'next/link'
import {
  Upload, FileSpreadsheet, X, Zap, AlertTriangle, Mail,
  CheckCircle2, Download, RotateCcw, Clock, CreditCard, TrendingUp,
  MapPin, Navigation, LocateFixed, ShieldCheck, Search, Activity, Settings2, BrainCircuit,
  Smartphone
} from 'lucide-react'
import Navbar from '@/components/ui/Navbar'
import InstallBanner from '@/components/ui/InstallBanner'
import { transformRows, type OutputRow, type ProcessedRowResult, type QualityStats } from '@/lib/processor'

type Screen = 'upload' | 'processing' | 'success'
type StepState = 'idle' | 'active' | 'done'
type SubscriptionState = {
  status: 'active' | 'pending' | 'expired' | 'none'
  isActive: boolean
  hasPreviousSubscription: boolean
  expiresAt: string | null
  daysRemaining: number | null
  paymentHistory: Array<{ id: string; paidAt: string; startsAt: string; expiresAt: string; amountPaid: number }>
}

export default function DashboardPage() {
  const [credits, setCredits] = useState<number>(0)
  const [subscription, setSubscription] = useState<SubscriptionState | null>(null)
  const [processedCount, setProcessedCount] = useState<number>(0)
  const [userId, setUserId] = useState<string | null>(null)
  const [screen, setScreen] = useState<Screen>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [steps, setSteps] = useState<StepState[]>(['idle', 'idle', 'idle'])
  const [result, setResult] = useState<{ paradas: number; pacotes: number; semOrdem: number } | null>(null)
  const [processedWB, setProcessedWB] = useState<unknown>(null)
  const [isBasicMember, setIsBasicMember] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [processedRows, setProcessedRows] = useState<ProcessedRowResult[]>([])
  const [currentAddress, setCurrentAddress] = useState<string>('')
  const [stats, setStats] = useState({ total: 0, rooftop: 0, corrected: 0, errors: 0 })
  const [isLoading, setIsLoading] = useState(false)
  const [showMarketingConsent, setShowMarketingConsent] = useState(false)
  const [marketingConsentSaving, setMarketingConsentSaving] = useState(false)
  const [marketingConsentError, setMarketingConsentError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const processingLockRef = useRef(false)
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const refreshCredits = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Erro ao atualizar saldo após pagamento:', error)
      return
    }

    if (data) setCredits(data.credits || 0)
  }, [supabase, userId])

  useEffect(() => {
    function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout')), ms)
        promise
          .then((value) => {
            clearTimeout(timer)
            resolve(value)
          })
          .catch((err) => {
            clearTimeout(timer)
            reject(err)
          })
      })
    }

    async function resolveAuthenticatedUser() {
      try {
        // 1. Tenta pegar a sessão (mais rápido) via getSession
        const { data: { session } } = await withTimeout(Promise.resolve(supabase.auth.getSession()))
        if (session?.user) return session.user

        // 2. Fallback imediato para getUser (mais seguro)
        const { data: { user } } = await withTimeout(Promise.resolve(supabase.auth.getUser()))
        return user || null
      } catch (e) {
        console.error('Falha na resolução do usuário (timeout ou erro):', e)
        return null
      }
    }

    async function load() {
      try {
        setIsLoading(true)
        setError(null)

        const user = await resolveAuthenticatedUser()

        if (!user) {
          setError('Sessão não encontrada no momento. Toque em "Tentar novamente".')
          setIsLoading(false)
          return
        }

        setUserId(user.id)

        // Show the consent prompt only when this account has no recorded decision.
        try {
          const consentResponse = await fetch('/api/marketing-consent', { cache: 'no-store' })
          if (!consentResponse.ok) throw new Error('Não foi possível consultar a preferência de marketing.')
          const consentPreference = await consentResponse.json()
          if (consentPreference.decided !== true) setShowMarketingConsent(true)
        } catch (consentError) {
          // A consent lookup failure must never block access to the app.
          console.error('[Marketing consent] Could not check existing decision:', consentError)
        }

        // 1. Carrega primeiro apenas o PERFIL (Indispensável para créditos)
        const profileResult = await withTimeout(
          Promise.resolve(supabase.from('profiles').select('credits, is_basic').eq('id', user.id).single())
        ) as any

        const { data: profile, error: profileErr } = profileResult

        if (profileErr) {
          console.error('Erro crítico ao carregar perfil (profiles):', profileErr)
          console.error('Contexto do erro - User ID:', user.id)
          setError('Não foi possível carregar seus créditos agora.')
          setIsLoading(false)
          return
        }

        if (profile) {
          setCredits(profile.credits || 0)
          setIsBasicMember(!!profile.is_basic)
        }

        try {
          const subscriptionResponse = await fetch('/api/subscription/status', { cache: 'no-store' })
          if (subscriptionResponse.ok) {
            setSubscription(await subscriptionResponse.json())
          }
        } catch (subscriptionError) {
          console.error('[Subscription] Não foi possível carregar o status do plano:', subscriptionError)
        }

        // LIBERA A TELA IMEDIATAMENTE (O histórico pode falhar sem travar o app)
        setIsLoading(false)

        // 2. Carrega HISTÓRICO em background (Não-bloqueante)
        Promise.resolve(
          supabase.from('processing_history')
            .select('id')
            .eq('user_id', user.id)
        ).then(({ data, error: histErr }) => {
            if (histErr) {
              console.error('Erro (não-bloqueante) ao carregar histórico:', histErr)
              return
            }
            if (data) setProcessedCount(data.length)
          })
          .catch(err => console.error('Falha na rede ao tentar buscar histórico:', err))

      } catch (err) {
        console.error('Erro inesperado no boot do dashboard:', err)
        setError('Erro de conectividade. Verifique seu sinal de internet.')
        setIsLoading(false)
      }
    }

    load()
  }, [])

  async function saveMarketingConsent(accepted: boolean) {
    setMarketingConsentSaving(true)
    setMarketingConsentError(null)

    try {
      const response = await fetch('/api/marketing-consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscribed: accepted, source: 'dashboard_prompt' }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.error || 'Não foi possível registrar sua escolha. Tente novamente.')
      }

      if (!result?.klaviyoSynced) {
        console.warn('[Marketing consent] Preference saved in ROTAS PRO; Klaviyo sync is pending:', result?.syncReason)
      }

      setShowMarketingConsent(false)
    } catch (saveError) {
      setMarketingConsentError(saveError instanceof Error ? saveError.message : 'Não foi possível registrar sua escolha.')
    } finally {
      setMarketingConsentSaving(false)
    }
  }

  const handleFile = useCallback((f: File) => {
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) { setError('Formato inválido. Use .xlsx, .xls ou .csv'); return }
    setFile(f); setError(null)
  }, [])

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  function fmtSize(b: number) {
    if (b < 1024) return b + ' B'
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'
    return (b / 1048576).toFixed(1) + ' MB'
  }

  function animateProgress(from: number, to: number, duration = 700): Promise<void> {
    return new Promise((resolve) => {
      const start = performance.now()
      function frame(now: number) {
        const p = Math.min((now - start) / duration, 1)
        const ease = 1 - Math.pow(1 - p, 3)
        setProgress(Math.round(from + (to - from) * ease))
        if (p < 1) requestAnimationFrame(frame); else resolve()
      }
      requestAnimationFrame(frame)
    })
  }

  function setStep(i: number, state: StepState) {
    setSteps((s) => s.map((v, idx) => idx === i ? state : v))
  }

  async function startProcessing() {
    if (!file || !userId) return
    if (credits < 1 && !subscription?.isActive) { setError('Seu acesso está sem créditos ou assinatura ativa. Escolha o plano mensal para continuar.'); return }
    if (processingLockRef.current) return
    processingLockRef.current = true

    const fileFingerprint = [file.name, file.size, file.lastModified].join(':')
    const pendingRequestStorageKey = 'rotaspro.pending-credit-deduction'
    let deductionRequestId = ''
    try {
      const pendingRequest = JSON.parse(sessionStorage.getItem(pendingRequestStorageKey) || 'null') as { fileFingerprint?: string; requestId?: string } | null
      if (pendingRequest?.fileFingerprint === fileFingerprint && typeof pendingRequest.requestId === 'string') {
        deductionRequestId = pendingRequest.requestId
      }
    } catch {
      // Storage can be unavailable; this attempt still gets an in-memory request ID.
    }
    if (!deductionRequestId) deductionRequestId = crypto.randomUUID()
    try {
      sessionStorage.setItem(pendingRequestStorageKey, JSON.stringify({ fileFingerprint, requestId: deductionRequestId }))
    } catch {
      // The API still enforces idempotency for retries within this page session.
    }

    setError(null); setScreen('processing'); setProgress(0); setSteps(['active', 'idle', 'idle'])
    setStats({ total: 0, rooftop: 0, corrected: 0, errors: 0 })
    setProcessedRows([])
    setCurrentAddress('')

    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const XLSX = await import('xlsx')
        await animateProgress(0, 25)
        const wb = XLSX.read(e.target!.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(ws, { defval: null }) as Record<string, unknown>[]

        setStep(0, 'done'); setStep(1, 'active')
        
        const { out: transformed, unsequencedCount, qualityStats } = await transformRows(rows, (res) => {
          // Progress mapping: 25-65%
          // res is ProcessedRowResult (individual row), passed from inside loop
          setProcessedRows(prev => [res, ...prev].slice(0, 10))
          setCurrentAddress(res.original.address)
          setStats(prev => ({
            total: prev.total + 1,
            rooftop: res.status === 'ROOFTOP' ? prev.rooftop + 1 : prev.rooftop,
            corrected: (res.changed.bairro || res.changed.zip || res.changed.coords) ? prev.corrected + 1 : prev.corrected,
            errors: res.status === 'ERROR' ? prev.errors + 1 : prev.errors
          }))
          // Optional: handle overall progress if transformRows provides it
        })

        setStep(1, 'done'); setStep(2, 'active')

        await animateProgress(65, 100)

        const wbOut = XLSX.utils.book_new()
        const wsOut = XLSX.utils.json_to_sheet(transformed, {
          header: ['AT ID', 'Destination Address', 'Bairro', 'City', 'Zipcode/Postal code', 'Latitude', 'Longitude', 'Address Line 2', 'Pacotes na Parada'],
        })
        XLSX.utils.book_append_sheet(wbOut, wsOut, 'Planilha Processada')
        setProcessedWB(wbOut)

        const totalPacotes = transformed.reduce((acc: number, r: OutputRow) => acc + String(r['Pacotes na Parada']).split(',').length, 0)

        // The server authenticates the user and performs an idempotent debit.
        // Repeating this request ID cannot consume a second credit.
        let deductionConfirmed = false
        let usedSubscription = false
        let deductionFailure: Error | null = null
        for (let attempt = 0; attempt < 2 && !deductionConfirmed; attempt++) {
          let deductionResponse: Response
          try {
            deductionResponse = await fetch('/api/credits/deduct', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ requestId: deductionRequestId }),
            })
          } catch (networkError) {
            deductionFailure = networkError instanceof Error ? networkError : new Error('Falha de conexão ao confirmar o crédito.')
            if (attempt === 1) throw deductionFailure
            continue
          }

          const deductionResult = await deductionResponse.json().catch(() => null)
          if (deductionResponse.ok && deductionResult?.success) {
            usedSubscription = deductionResult.subscription === true
            deductionConfirmed = true
            break
          }

          deductionFailure = new Error(deductionResult?.error || 'Não foi possível confirmar o desconto do crédito.')
          if (deductionResponse.status < 500 || attempt === 1) throw deductionFailure
        }
        if (!deductionConfirmed) {
          throw deductionFailure || new Error('Não foi possível confirmar o desconto do crédito. Tente novamente.')
        }

        if (!usedSubscription) setCredits((c) => Math.max(0, c - 1))
        setProcessedCount((c) => c + 1)

        const date = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')
        const fileNameToSave = `Rota Corrigida - ${date}`

        const XLSX_WRITE = await import('xlsx')
        const xlsxBuffer = XLSX_WRITE.write(wbOut, { bookType: 'xlsx', type: 'array' })
        const blob = new Blob([xlsxBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
        const filePath = `${userId}/${Date.now()}-${fileNameToSave}.xlsx`
        await supabase.storage.from('processed-files').upload(filePath, blob, { contentType: blob.type })

        await supabase.from('processing_history').insert({ 
          user_id: userId, 
          file_name: fileNameToSave, 
          packages_processed: totalPacotes, 
          stops_count: transformed.length,
          manual_additions_count: unsequencedCount,
          credits_used: usedSubscription ? 0 : 1,
          file_path: filePath,
          quality_summary: qualityStats
        })

        // Audit & Suggestions
        try {
          const auditIssues = transformed
            .filter((r: any) => r._shopee_audit_checked && r._shopee_audit_ok === false && r._shopee_audit_match_reason)
            .map((r: any) => ({
              raw_address: r['Destination Address'] || '',
              city: r['City'] || '',
              match_reason: r._shopee_audit_match_reason,
              distance_km: r._shopee_audit_distance_km || 0,
              google_lat: r._shopee_audit_google_lat,
              google_lng: r._shopee_audit_google_lng,
              shopee_lat: Number(r['Latitude']) || 0,
              shopee_lng: Number(r['Longitude']) || 0
            }));

          if (auditIssues.length > 0) {
            fetch('/api/audit/suggestions', {
              method: 'POST',
              body: JSON.stringify({ issues: auditIssues }),
              headers: { 'Content-Type': 'application/json' }
            }).catch(e => console.error("Falha ao enviar sugestoes", e));
          }
        } catch (suggErr) {
          console.error("Falha silenciosa ao processar sugestoes:", suggErr);
        }

        // Usage Tracking
        try {
          const uniqueUsageLogs = Array.from(
             transformed
               .filter((r: any) => r._persistent_hit && r._persistent_id)
               .reduce((acc: Map<string, string>, r: any) => {
                  const risk = r._persistent_risk || 'OK';
                  const exist = acc.get(r._persistent_id);
                  if (!exist || risk === 'INVALID' || (risk === 'SUSPECT' && exist !== 'INVALID')) {
                     acc.set(r._persistent_id, risk);
                  }
                  return acc;
               }, new Map<string, string>())
               .entries()
           ).map(([id, risk]) => ({ id, risk }));

          if (uniqueUsageLogs.length > 0) {
            fetch('/api/corrections/usage', {
              method: 'POST',
              body: JSON.stringify({ metrics: uniqueUsageLogs }),
              headers: { 'Content-Type': 'application/json' }
            }).catch(e => console.error("Falha ao registrar uso de correcao", e));
          }
        } catch (usageErr) {
          console.error("Falha silenciosa ao registrar uso:", usageErr);
        }

        setStep(2, 'done')
        setTimeout(() => {
          setResult({ paradas: transformed.length, pacotes: totalPacotes, semOrdem: unsequencedCount })
          setScreen('success')
          try { sessionStorage.removeItem(pendingRequestStorageKey) } catch { /* Non-fatal cleanup. */ }
        }, 500)
      } catch (err: unknown) {
        setError('Erro ao processar: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
        setScreen('upload')
      } finally {
        processingLockRef.current = false
      }
    }
    reader.onerror = () => {
      setError('Não foi possível ler o arquivo selecionado. Tente novamente.')
      setScreen('upload')
      processingLockRef.current = false
    }
    reader.readAsArrayBuffer(file)
  }

  async function downloadFile() {
    if (!processedWB || !file) return
    const XLSX = await import('xlsx')
    const date = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')
    const fileName = `Rota Corrigida - ${date}.xlsx`
    XLSX.writeFile(processedWB as Parameters<typeof XLSX.writeFile>[0], fileName)
  }

  function resetApp() {
    setScreen('upload'); setFile(null); setProgress(0); setSteps(['idle', 'idle', 'idle'])
    setResult(null); setProcessedWB(null); setError(null)
    setStats({ total: 0, rooftop: 0, corrected: 0, errors: 0 })
    setProcessedRows([])
    setCurrentAddress('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const stepLabels = ['Lendo arquivo e validando dados', 'Calculando distâncias e otimizando rotas', 'Gerando planilha de saída']


  if (error && !userId) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center p-6 bg-bg text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6">
          <AlertTriangle size={32} className="text-red-400" />
        </div>
        <h2 className="font-syne font-extrabold text-2xl mb-2">Erro de Conectividade</h2>
        <p className="text-[var(--text-muted)] text-sm mb-8 max-w-xs">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="bg-[var(--surface2)] text-[var(--text)] border border-[var(--border)] rounded-xl px-8 py-3 font-bold hover:bg-[var(--surface)] transition-all flex items-center gap-2"
        >
          <RotateCcw size={16} /> Tentar Novamente
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar credits={subscription?.isActive ? -1 : credits} />

      <main className="flex-1 flex items-start md:items-center justify-center px-4 py-6 md:py-10 w-full">
        <div className="w-full max-w-2xl flex flex-col gap-6">

          <div className="flex flex-col items-center text-center animate-fade-up">
            <div className="inline-flex items-center gap-2 bg-[rgba(240,58,23,0.1)] border border-[rgba(240,58,23,0.25)] rounded-full px-4 py-1.5 text-[11px] font-semibold text-[var(--orange-light)] uppercase tracking-widest mb-4">
              <Zap size={11} fill="currentColor" /> Processador de Planilhas
            </div>
            <h1 className="font-syne font-extrabold text-2xl md:text-3xl lg:text-4xl text-[var(--text)] tracking-tight leading-tight mb-3">
              Processe suas <span className="text-[var(--orange)]">rotas</span><br className="hidden md:block" /> com precisão
            </h1>
            <p
              className="block w-full max-w-sm text-center text-[var(--text-muted)] text-xs md:text-sm leading-relaxed"
              style={{ display: 'block', width: '100%', textAlign: 'center', alignSelf: 'center', marginInline: 'auto' }}
            >
              Envie sua planilha Shopee e receba as rotas organizadas em segundos.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 animate-slide-in" style={{ animationDelay: '0.05s' }}>
            {[
              { icon: Zap,         label: subscription?.isActive ? 'Plano mensal' : 'Créditos',    value: subscription?.isActive ? 'Ilimitado' : credits,        color: 'text-[var(--orange)]', bg: 'bg-[rgba(240,58,23,0.1)]',  href: '/pricing' },
              { icon: TrendingUp,  label: 'Processadas', value: processedCount, color: 'text-[var(--green)]',  bg: 'bg-[rgba(34,197,94,0.1)]',  href: '/history' },
              { icon: FileSpreadsheet,  label: 'Histórico',   value: 'Ver',          color: 'text-blue-400',        bg: 'bg-[rgba(96,165,250,0.1)]', href: '/history' },
            ].map(({ icon: Icon, label, value, color, bg, href }) => (
              <Link key={label} href={href} className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-3 md:p-4 flex flex-col items-center gap-1 hover:border-[rgba(240,58,23,0.3)] transition-all text-center">
                <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl ${bg} flex items-center justify-center`}>
                  <Icon size={14} className={color} />
                </div>
                <div className={`font-syne font-bold text-lg md:text-xl leading-none ${color}`}>{value}</div>
                <div className="text-[9px] md:text-[10px] text-[var(--text-muted)] uppercase tracking-wider">{label}</div>
              </Link>
            ))}
          </div>

          {subscription?.isActive && (
            <section className="rounded-2xl border border-[rgba(34,197,94,0.28)] bg-[var(--surface)] p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--green)]">Assinatura ativa</p>
                  <h2 className="mt-1 font-syne text-xl font-extrabold text-[var(--text)]">Processamentos ilimitados</h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {subscription.daysRemaining === 0
                      ? 'Seu plano vence hoje.'
                      : subscription.daysRemaining !== null && subscription.daysRemaining <= 7
                        ? 'Atenção: seu plano está perto do vencimento.'
                        : 'Seu plano está ativo e pronto para uso.'}
                  </p>
                </div>
                <Link href="/pricing" className="rounded-xl bg-[var(--orange)] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90">
                  Renovar plano
                </Link>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
                <span className="text-[var(--text-muted)]">Válido até <strong className="text-[var(--text)]">{subscription.expiresAt ? new Date(subscription.expiresAt).toLocaleDateString('pt-BR') : '—'}</strong></span>
                <span className="font-semibold text-[var(--green)]">{subscription.daysRemaining === 0 ? 'Vence hoje' : (subscription.daysRemaining ?? 0) + ' dias restantes'}</span>
              </div>
              {subscription.paymentHistory.length > 0 && (
                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Pagamentos recentes</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {subscription.paymentHistory.slice(0, 3).map((payment) => (
                      <span key={payment.id} className="text-xs text-[var(--text-muted)]">
                        {new Date(payment.paidAt).toLocaleDateString('pt-BR')} · R$ {payment.amountPaid.toFixed(2).replace('.', ',')}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {subscription?.status === 'pending' && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
              <div>
                <p className="font-bold text-amber-400">PIX aguardando confirmação</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">Seu plano será liberado automaticamente após a confirmação do Mercado Pago.</p>
              </div>
              <Link href="/pricing" className="rounded-xl border border-amber-500/40 px-4 py-2.5 text-sm font-bold text-amber-300">Gerar novo PIX</Link>
            </section>
          )}

          {subscription?.status === 'expired' && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/25 bg-red-500/5 p-5">
              <div>
                <p className="font-bold text-red-300">Sua assinatura expirou</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">Renove por R$ 29,90 para voltar a ter processamentos ilimitados. Seus créditos antigos continuam disponíveis.</p>
              </div>
              <Link href="/pricing" className="rounded-xl bg-[var(--orange)] px-4 py-2.5 text-sm font-bold text-white">Renovar assinatura</Link>
            </section>
          )}

          <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden relative animate-slide-in" style={{ animationDelay: '0.1s' }}>
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--orange)] to-transparent" />
            <div className="p-6 md:p-10">

              {screen === 'upload' && (
                <div className="flex flex-col gap-6">
                  <div className="text-center">
                    <h2 className="font-syne font-extrabold text-xl md:text-2xl text-[var(--text)] mb-2">Enviar planilha</h2>
                    <p className="text-[var(--text-muted)] text-sm md:text-base">Selecione ou arraste sua planilha de rotas</p>
                  </div>

                  {!file ? (
                    <div
                      onDrop={onDrop} onDragOver={(e) => e.preventDefault()}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-[rgba(240,58,23,0.3)] rounded-2xl p-10 flex flex-col items-center gap-4 cursor-pointer hover:border-[var(--orange)] hover:bg-[rgba(240,58,23,0.03)] transition-all text-center group"
                    >
                      <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-[rgba(240,58,23,0.1)] border border-[rgba(240,58,23,0.2)] flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload size={24} className="text-[var(--orange)]" />
                      </div>
                      <div>
                        <p className="font-syne font-bold text-[var(--text)] mb-1">Selecionar planilha</p>
                        <p className="text-[var(--text-muted)] text-xs">.xlsx · .xls · .csv — Arraste ou clique aqui</p>
                      </div>
                      <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 bg-[rgba(240,58,23,0.07)] border border-[rgba(240,58,23,0.25)] rounded-2xl px-5 py-4">
                      <div className="w-12 h-12 rounded-xl bg-[rgba(240,58,23,0.15)] flex items-center justify-center flex-shrink-0">
                        <FileSpreadsheet size={24} className="text-[var(--orange)]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)] truncate">{file.name}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">{fmtSize(file.size)}</p>
                      </div>
                      <button onClick={resetApp} className="text-[var(--text-muted)] hover:text-red-400 p-2 rounded-xl hover:bg-[var(--surface2)] transition-all">
                        <X size={16} />
                      </button>
                    </div>
                  )}

                  {credits === 0 && !subscription?.isActive && (
                    <Link href="/pricing" className="flex items-center gap-3 bg-[rgba(240,58,23,0.08)] border border-[rgba(240,58,23,0.3)] rounded-xl px-4 py-3.5 hover:bg-[rgba(240,58,23,0.12)] transition-all">
                      <AlertTriangle size={18} className="text-[var(--orange)] flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[var(--orange)]">Sem créditos disponíveis</p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">Assine por R$ 29,90 e tenha processamentos ilimitados</p>
                      </div>
                    </Link>
                  )}

                  {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm text-red-400 flex items-center gap-2">
                       <AlertTriangle size={15} className="flex-shrink-0" /> {error}
                    </div>
                  )}

                  <button
                    onClick={startProcessing}
                    disabled={!file || (credits === 0 && !subscription?.isActive)}
                    className="w-full bg-[var(--orange)] text-white rounded-xl py-4 md:py-5 font-syne font-extrabold text-base md:text-lg flex items-center justify-center gap-2.5 shadow-[0_4px_24px_rgba(240,58,23,0.4)] hover:bg-[var(--orange-light)] active:scale-[0.98] transition-all disabled:bg-[var(--surface2)] disabled:text-[var(--text-dim)] disabled:border disabled:shadow-none disabled:cursor-not-allowed"
                  >
                    <Zap size={18} fill="currentColor" />
                    <span className="tracking-wide">Processar Planilha</span>
                    <span className="text-[10px] font-bold tracking-wider opacity-80 bg-black/20 px-2 py-0.5 rounded-full uppercase ml-1">{subscription?.isActive ? "Ilimitado" : "1 crédito"}</span>
                  </button>

                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
                    {[
                      { icon: Zap, label: 'Rápido', color: 'text-yellow-400' },
                      { icon: Smartphone, label: 'Mobile', color: 'text-blue-400' },
                      { icon: ShieldCheck, label: 'Privado', color: 'text-green-400' },
                      { icon: FileSpreadsheet, label: 'Excel', color: 'text-emerald-400' }
                    ].map((f) => (
                      <div 
                        key={f.label} 
                        className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/[0.05] hover:bg-white/[0.08] hover:border-white/[0.1] hover:scale-105 transition-all cursor-default group"
                      >
                        <f.icon size={12} className={`${f.color} opacity-80 group-hover:opacity-100 transition-opacity`} />
                        <span className="text-[10px] font-bold tracking-wider text-[var(--text-dim)] group-hover:text-[var(--text)] uppercase transition-colors">{f.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {screen === 'processing' && (
                <div className="flex flex-col gap-8 animate-fade-in">
                  <div className="flex flex-col items-center gap-6 py-6 border-b border-[rgba(255,255,255,0.05)]">
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 rounded-full border-[3px] border-[rgba(240,58,23,0.12)] border-t-[var(--orange)]" style={{ animation: 'spin 0.85s linear infinite' }} />
                      <div className="absolute inset-3 rounded-full border-2 border-[rgba(240,58,23,0.08)] border-b-[var(--orange-light)]" style={{ animation: 'spin 0.55s linear infinite reverse' }} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Zap size={18} className="text-[var(--orange)]" fill="currentColor" />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="font-syne font-bold text-xl text-[var(--text)]">Processando planilha...</p>
                      <p className="text-[var(--text-muted)] text-sm mt-1">Aguarde enquanto otimizamos suas rotas</p>
                    </div>
                  </div>
                  <div className="w-full">
                    <div className="flex justify-between items-center mb-2.5">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[80%] uppercase tracking-wider">
                        Progresso
                      </span>
                      <span className="text-xs font-bold text-[var(--orange)]">{progress}%</span>
                    </div>
                    <div className="h-2 bg-[var(--surface2)] rounded-full overflow-hidden">
                      <div className="h-full rounded-full shadow-[0_0_10px_var(--orange-glow)]" style={{ width: `${progress}%`, background: 'linear-gradient(90deg,var(--orange-dark),var(--orange-light))', transition: 'width 0.1s ease' }} />
                    </div>
                  </div>
                  
                  <div className="w-full flex flex-col gap-3 pb-[10px]">
                    {stepLabels.map((label, i) => (
                      <div key={i} className={`flex items-center gap-3 text-sm transition-colors duration-300 ${steps[i] === 'done' ? 'text-[var(--green)]' : steps[i] === 'active' ? 'text-[var(--text)]' : 'text-[var(--text-dim)]'}`}>
                        <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all ${steps[i] === 'done' ? 'border-[var(--green)] bg-[rgba(34,197,94,0.12)]' : steps[i] === 'active' ? 'border-[var(--orange)] bg-[rgba(240,58,23,0.15)]' : 'border-[rgba(255,255,255,0.08)]'}`} style={steps[i] === 'active' ? { animation: 'pulse-dot 1s infinite' } : {}}>
                          {steps[i] === 'done' ? '✓' : i + 1}
                        </div>
                        {label}
                      </div>
                    ))}
                  </div>

                      {/* Real-time processing log */}
                      <div className="bg-[var(--surface2)] rounded-xl border border-[var(--border-subtle)] p-4 overflow-hidden animate-fade-up">
                         <div className="flex justify-between items-center">
                           <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Processamento em Tempo Real</span>
                           <div className="flex gap-4">
                             <div className="flex items-center gap-1.5">
                               <div className="w-1.5 h-1.5 rounded-full bg-[var(--orange)]" />
                               <span className="text-[10px] font-bold text-[var(--text)]">{stats.total} total</span>
                             </div>
                             <div className="flex items-center gap-1.5">
                               <div className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                               <span className="text-[10px] font-bold text-[var(--text)]">{stats.rooftop} precisão</span>
                             </div>
                           </div>
                         </div>
                      </div>
                </div>
              )}

              {screen === 'success' && result && (
                <div className="flex flex-col gap-8 animate-fade-up">
                  <div className="flex flex-col items-center gap-4 text-center">
                    <div className="w-20 h-20 rounded-full border-[3px] border-[var(--green)] flex items-center justify-center shadow-[0_0_32px_var(--green-glow)] animate-pop-in">
                      <CheckCircle2 size={42} className="text-[var(--green)]" />
                    </div>
                    <div>
                      <h2 className="font-syne font-extrabold text-2xl text-[var(--text)] mb-1.5">Processamento Concluído!</h2>
                      <p className="text-[var(--text-muted)] text-sm">Sua planilha foi otimizada com sucesso.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 py-2">
                    <div className="flex flex-col items-center justify-center p-4 bg-[var(--surface2)] border border-[var(--border-subtle)] rounded-2xl animate-fade-up" style={{ animationDelay: '0.1s' }}>
                      <span className="text-3xl font-syne font-extrabold text-[var(--orange)] mb-1">{result.paradas}</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--text-muted)]">Paradas</span>
                    </div>
                    <div className="flex flex-col items-center justify-center p-4 bg-[var(--surface2)] border border-[var(--border-subtle)] rounded-2xl animate-fade-up" style={{ animationDelay: '0.2s' }}>
                      <span className="text-3xl font-syne font-extrabold text-[var(--orange)] mb-1">{result.pacotes}</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--text-muted)]">Pacotes</span>
                    </div>
                    <div className="flex flex-col items-center justify-center p-4 bg-[var(--surface2)] border border-[var(--border-subtle)] rounded-2xl animate-fade-up" style={{ animationDelay: '0.3s' }}>
                      <span className="text-3xl font-syne font-extrabold text-[var(--orange)] mb-1">{result.semOrdem}</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--text-muted)]">Sem Ordem</span>
                    </div>
                  </div>

                  <button onClick={downloadFile} className="w-full flex items-center justify-center gap-2.5 bg-[var(--green)] text-white rounded-xl py-6 md:py-8 font-syne font-bold text-base shadow-[0_4px_24px_rgba(34,197,94,0.35)] hover:brightness-110 active:scale-[0.98] transition-all">
                    <Download size={20} /> Baixar Planilha Processada
                  </button>
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                    <span className="text-xs text-[var(--text-muted)]">ou</span>
                    <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                  </div>
                  <button onClick={resetApp} className="w-full flex items-center justify-center gap-2 bg-[var(--surface2)] border border(--border-subtle)] text-[var(--text-muted)] rounded-xl py-3.5 text-sm font-semibold hover:text-[var(--text)] transition-all">
                    <RotateCcw size={14} /> Processar nova planilha
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--surface)]/70 px-4 py-5">
        <nav aria-label="Links legais" className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
          <Link href="/termos-de-uso" className="transition-colors hover:text-[var(--text)]">
            Termos de Uso
          </Link>
          <Link href="/politica-de-privacidade" className="transition-colors hover:text-[var(--text)]">
            Política de Privacidade
          </Link>
        </nav>
        <p className="mt-3 text-center text-[10px] text-[var(--text-dim)]">
          © {new Date().getFullYear()} ROTAS PRO. Todos os direitos reservados.
        </p>
      </footer>
      <InstallBanner />
      {showMarketingConsent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketing-consent-title"
            className="w-full max-w-lg rounded-3xl border border-[rgba(240,58,23,0.35)] bg-[var(--surface)] p-6 shadow-[0_24px_100px_rgba(0,0,0,0.65)] sm:p-8"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(240,58,23,0.35)] bg-[rgba(240,58,23,0.13)] text-[var(--orange)]">
              <Mail size={27} />
            </div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[var(--orange)]">Preferências de comunicação</p>
            <h2 id="marketing-consent-title" className="font-syne text-2xl font-extrabold leading-tight text-[var(--text)] sm:text-3xl">
              Quer receber novidades do ROTAS PRO?
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Estamos adotando esta autorização para melhorar nossa comunicação com você e poder avisar por e-mail sobre futuras promoções, novidades e melhorias do ROTAS PRO.
            </p>

            <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface2)] p-4 text-sm leading-6 text-[var(--text)]">
              Ao aceitar, você autoriza o ROTAS PRO a enviar e-mails com ofertas promocionais, campanhas especiais, dicas, atualizações e informações sobre novas funcionalidades e melhorias do aplicativo. Você pode cancelar o recebimento quando quiser.
            </div>

            <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">
              Esta autorização é opcional. Sua escolha não altera seus créditos, sua assinatura ou o acesso às funcionalidades do aplicativo.
            </p>

            {marketingConsentError && (
              <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                {marketingConsentError}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => saveMarketingConsent(true)}
                disabled={marketingConsentSaving}
                className="flex-[1.4] rounded-xl border-2 border-[var(--orange)] bg-[var(--orange)] px-5 py-5 text-base font-black tracking-wide text-white shadow-[0_0_0_3px_rgba(240,58,23,0.16),0_8px_28px_rgba(240,58,23,0.42)] transition-all hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {marketingConsentSaving ? 'SALVANDO…' : 'SIM, EU ACEITO'}
              </button>
              <button
                type="button"
                onClick={() => saveMarketingConsent(false)}
                disabled={marketingConsentSaving}
                className="flex-1 rounded-xl border border-[var(--border)] bg-transparent px-5 py-4 text-sm font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-50"
              >
                {marketingConsentSaving ? 'AGUARDE…' : 'NÃO ACEITO'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
