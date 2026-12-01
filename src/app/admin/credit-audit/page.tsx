import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

type AuditRow = {
  user_id: string
  request_id: string
  status: 'pending' | 'deducted' | 'failed'
  failure_code: string | null
  created_at: string
  updated_at: string
}

export const dynamic = 'force-dynamic'

export default async function CreditAuditPage() {
  const sessionClient = await createClient()
  const { data: { user } } = await sessionClient.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await sessionClient
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/dashboard')

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return <main className="min-h-screen p-8"><h1 className="text-2xl font-bold">Auditoria de créditos</h1><p className="mt-4 text-red-500">Configuração administrativa indisponível.</p></main>
  }

  const admin = getSupabaseAdmin()
  const { data, error } = await admin
    .from('credit_processing_audit')
    .select('user_id, request_id, status, failure_code, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    return <main className="min-h-screen p-8"><h1 className="text-2xl font-bold">Auditoria de créditos</h1><p className="mt-4 text-red-500">A tabela de auditoria ainda não está disponível. A migration precisa ser aplicada antes de ativar esta tela.</p></main>
  }

  const rows = (data || []) as AuditRow[]
  const requestIds = [...new Set(rows.map((row) => row.request_id))]
  const { data: deductions } = requestIds.length
    ? await admin
        .from('credit_deduction_requests')
        .select('user_id, request_id')
        .in('request_id', requestIds)
    : { data: [] as { user_id: string; request_id: string }[] }

  const confirmed = new Set((deductions || []).map((row) => `${row.user_id}:${row.request_id}`))
  const now = Date.now()
  const results = rows.map((row) => {
    const debitConfirmed = confirmed.has(`${row.user_id}:${row.request_id}`)
    const stalePending = row.status === 'pending' && now - new Date(row.updated_at).getTime() > 5 * 60 * 1000
    let label = 'Em andamento'
    let alert = false

    if (debitConfirmed) label = 'Débito confirmado'
    else if (row.failure_code === 'insufficient_credits') label = 'Créditos insuficientes (sem débito)'
    else if (row.status === 'failed') { label = 'Débito não confirmado'; alert = true }
    else if (stalePending) { label = 'Pendente há mais de 5 minutos'; alert = true }
    else if (row.status === 'deducted') { label = 'Inconsistência: débito não localizado'; alert = true }

    return { ...row, debitConfirmed, label, alert }
  })

  const alerts = results.filter((row) => row.alert).length

  return (
    <main className="min-h-screen bg-[var(--bg,#0b0b0b)] p-4 text-[var(--text,#fff)] md:p-8">
      <div className="mx-auto max-w-6xl">
        <a href="/dashboard" className="text-sm text-[var(--text-muted,#aaa)] hover:underline">← Painel</a>
        <h1 className="mt-4 text-2xl font-bold">Auditoria de créditos</h1>
        <p className="mt-2 text-sm text-[var(--text-muted,#aaa)]">Conferência entre tentativas de processamento e registros idempotentes de débito. Nenhum saldo é ajustado automaticamente.</p>

        <section className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 p-4"><p className="text-sm opacity-70">Tentativas registradas</p><p className="mt-1 text-2xl font-bold">{rows.length}</p></div>
          <div className="rounded-xl border border-white/10 p-4"><p className="text-sm opacity-70">Débitos confirmados</p><p className="mt-1 text-2xl font-bold">{results.filter((row) => row.debitConfirmed).length}</p></div>
          <div className="rounded-xl border border-white/10 p-4"><p className="text-sm opacity-70">Ocorrências para análise</p><p className={`mt-1 text-2xl font-bold ${alerts ? 'text-red-400' : 'text-green-400'}`}>{alerts}</p></div>
        </section>

        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-white/5"><tr><th className="p-3">Data</th><th className="p-3">Usuário</th><th className="p-3">Solicitação</th><th className="p-3">Situação</th><th className="p-3">Código</th></tr></thead>
            <tbody>
              {results.map((row) => (
                <tr key={`${row.user_id}:${row.request_id}`} className="border-t border-white/10">
                  <td className="p-3 whitespace-nowrap">{new Date(row.created_at).toLocaleString('pt-BR')}</td>
                  <td className="p-3 font-mono text-xs">{row.user_id}</td>
                  <td className="p-3 font-mono text-xs">{row.request_id}</td>
                  <td className={`p-3 font-semibold ${row.alert ? 'text-red-400' : row.debitConfirmed ? 'text-green-400' : ''}`}>{row.label}</td>
                  <td className="p-3">{row.failure_code || '—'}</td>
                </tr>
              ))}
              {!results.length && <tr><td colSpan={5} className="p-8 text-center opacity-60">Nenhuma tentativa registrada após a ativação do monitoramento.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs opacity-60">A tela mostra até 100 registros mais recentes. Ocorrências exigem conferência antes de qualquer ajuste manual de saldo.</p>
      </div>
    </main>
  )
}
