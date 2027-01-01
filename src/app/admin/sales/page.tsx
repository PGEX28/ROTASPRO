import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Search, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react'
import Navbar from '@/components/ui/Navbar'
import AdminNavigation from '@/components/admin/AdminNavigation'
import { requireAdminContext, formatBRL, formatDateTime } from '@/lib/admin-dashboard'
import { PLANS, SUBSCRIPTION_PLAN_NAME } from '@/lib/plans'

type SearchParams = {
  q?: string
  status?: string
  plan?: string
  from?: string
  to?: string
  page?: string
}

const PAGE_SIZE = 20
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isValidDate(value?: string) {
  if (!value || !DATE_PATTERN.test(value)) return false
  const date = new Date(`${value}T00:00:00-03:00`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function localDateBoundary(value: string, end = false) {
  const date = new Date(`${value}T00:00:00-03:00`)
  if (end) date.setDate(date.getDate() + 1)
  return date.toISOString()
}

function makeHref(params: SearchParams, page: number) {
  const search = new URLSearchParams()
  if (params.q) search.set('q', params.q)
  if (params.status) search.set('status', params.status)
  if (params.plan) search.set('plan', params.plan)
  if (params.from) search.set('from', params.from)
  if (params.to) search.set('to', params.to)
  search.set('page', String(page))
  return `/admin/sales?${search.toString()}`
}

export default async function AdminSalesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const q = (params.q || '').trim().replace(/[^a-zA-Z0-9@.+_-]/g, '').slice(0, 120)
  const status = ['paid', 'pending'].includes(params.status || '') ? params.status! : ''
  const plan = [...PLANS.map((item) => item.name), SUBSCRIPTION_PLAN_NAME].includes(params.plan || '') ? params.plan! : ''
  const from = isValidDate(params.from) ? params.from! : ''
  const to = isValidDate(params.to) ? params.to! : ''
  const requestedPage = Math.max(1, Number.parseInt(params.page || '1', 10) || 1)
  const { admin } = await requireAdminContext()

  let query = admin
    .from('purchases')
    .select('id, user_id, plan_name, amount_paid, credits_added, status, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (status) query = query.eq('status', status)
  if (plan) query = query.eq('plan_name', plan)
  if (from) query = query.gte('created_at', localDateBoundary(from))
  if (to) query = query.lt('created_at', localDateBoundary(to, true))

  if (q && UUID_PATTERN.test(q)) {
    query = query.eq('id', q)
  } else if (q) {
    const { data: matchingProfiles, error: searchError } = await admin
      .from('profiles')
      .select('id')
      .ilike('email', `%${q}%`)
      .limit(100)

    if (searchError) throw new Error('Falha ao pesquisar clientes: ' + searchError.message)
    const userIds = (matchingProfiles || []).map((item) => item.id)
    if (userIds.length) query = query.in('user_id', userIds)
    else query = query.eq('id', '00000000-0000-0000-0000-000000000000')
  }

  const { data: purchases, count, error } = await query
    .range((requestedPage - 1) * PAGE_SIZE, requestedPage * PAGE_SIZE - 1)

  if (error) throw new Error('Não foi possível carregar as vendas: ' + error.message)

  const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE))
  if (requestedPage > totalPages) redirect(makeHref(params, totalPages))

  const userIds = [...new Set((purchases || []).map((purchase) => purchase.user_id))]
  const { data: customers, error: customerError } = userIds.length
    ? await admin.from('profiles').select('id, email, full_name').in('id', userIds)
    : { data: [], error: null }

  if (customerError) throw new Error('Não foi possível carregar os dados dos clientes: ' + customerError.message)
  const customerById = new Map((customers || []).map((customer) => [customer.id, customer]))

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:py-8 md:px-6">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange sm:text-xs sm:tracking-[0.2em]">RotasPro • Administração</p>
          <h1 className="text-2xl font-black leading-tight tracking-tight text-text sm:text-3xl md:text-4xl">Central de vendas e pagamentos</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">Consulte compras, clientes, planos, valores registrados e situação dos pagamentos.</p>
        </div>
        <AdminNavigation active="sales" />

        <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <form method="GET" action="/admin/sales" className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-6">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-text-muted md:col-span-2">
              E-mail ou ID da compra
              <span className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input name="q" defaultValue={q} placeholder="Buscar compra ou cliente" className="min-h-11 w-full rounded-lg border border-border bg-bg2 py-2.5 pl-9 pr-3 text-base text-text outline-none focus:border-orange sm:text-sm" />
              </span>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-text-muted">
              Situação
              <select name="status" defaultValue={status} className="min-h-11 w-full rounded-lg border border-border bg-bg2 px-3 py-2.5 text-base text-text outline-none focus:border-orange sm:text-sm">
                <option value="">Todas</option>
                <option value="paid">Aprovado</option>
                <option value="pending">PIX pendente</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-text-muted">
              Plano
              <select name="plan" defaultValue={plan} className="rounded-lg border border-border bg-bg2 px-3 py-2.5 text-sm text-text outline-none focus:border-orange">
                <option value="">Todos</option>
                {PLANS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                <option value={SUBSCRIPTION_PLAN_NAME}>Assinatura mensal ROTAS PRO</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-text-muted">
              De
              <input type="date" name="from" defaultValue={from} className="rounded-lg border border-border bg-bg2 px-3 py-2.5 text-sm text-text outline-none focus:border-orange" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-text-muted">
              Até
              <input type="date" name="to" defaultValue={to} className="rounded-lg border border-border bg-bg2 px-3 py-2.5 text-sm text-text outline-none focus:border-orange" />
            </label>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row md:col-span-6">
              <button type="submit" className="min-h-11 w-full rounded-lg bg-orange px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-light sm:w-auto">Aplicar filtros</button>
              <Link href="/admin/sales" className="min-h-11 w-full rounded-lg border border-border px-5 py-2.5 text-center text-sm font-semibold text-text-muted hover:bg-surface2 sm:w-auto">Limpar</Link>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <h2 className="font-extrabold text-text">Compras encontradas</h2>
              <p className="mt-1 text-xs text-text-muted">{(count || 0).toLocaleString('pt-BR')} registro(s) • página {requestedPage} de {totalPages}</p>
            </div>
            <span className="rounded-full bg-orange/10 px-3 py-1.5 text-xs font-bold text-orange">Somente consulta</span>
          </div>

          {!purchases?.length ? (
            <div className="px-5 py-14 text-center">
              <p className="font-semibold text-text">Nenhuma compra encontrada</p>
              <p className="mt-1 text-sm text-text-muted">Tente remover algum filtro ou alterar o termo pesquisado.</p>
            </div>
          ) : (
            <>
            <div className="space-y-3 p-4 sm:hidden">
              {purchases.map((purchase) => {
                const customer = customerById.get(purchase.user_id)
                return (
                  <article key={purchase.id} className="space-y-3 rounded-xl border border-border bg-bg2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-semibold text-text">{customer?.full_name || 'Cliente'}</p>
                        <p className="mt-1 break-all text-xs text-text-muted">{customer?.email || 'E-mail indisponível'}</p>
                      </div>
                      <span className={purchase.status === 'paid' ? 'shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400' : purchase.status === 'pending' ? 'shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300' : 'shrink-0 rounded-full bg-surface2 px-2.5 py-1 text-[10px] font-bold text-text-muted'}>
                        {purchase.status === 'paid' ? 'Aprovado' : purchase.status === 'pending' ? 'PIX pendente' : purchase.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-border-subtle pt-3 text-sm">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Plano</p>
                        <p className="mt-1 break-words text-text">{purchase.plan_name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Valor registrado</p>
                        <p className="mt-1 font-bold text-text">{formatBRL(Number(purchase.amount_paid || 0))}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Créditos</p>
                        <p className="mt-1 text-text">{purchase.plan_name === SUBSCRIPTION_PLAN_NAME ? "1 mês ilimitado" : purchase.credits_added}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Data</p>
                        <p className="mt-1 text-xs text-text-muted">{formatDateTime(purchase.created_at)}</p>
                      </div>
                    </div>
                    <p className="border-t border-border-subtle pt-2 text-[11px] text-text-dim">Compra: <code>{purchase.id.slice(0, 8)}…</code></p>
                  </article>
                )
              })}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-bg2 text-[10px] uppercase tracking-wider text-text-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Compra</th>
                    <th className="px-5 py-3 font-bold">Cliente</th>
                    <th className="px-5 py-3 font-bold">Plano</th>
                    <th className="px-5 py-3 font-bold">Créditos / período</th>
                    <th className="px-5 py-3 font-bold">Valor registrado</th>
                    <th className="px-5 py-3 font-bold">Data</th>
                    <th className="px-5 py-3 font-bold">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((purchase) => {
                    const customer = customerById.get(purchase.user_id)
                    return (
                      <tr key={purchase.id} className="border-t border-border-subtle hover:bg-bg2/60">
                        <td className="px-5 py-4">
                          <code className="text-[11px] text-text-muted" title={purchase.id}>{purchase.id.slice(0, 8)}…</code>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-text">{customer?.full_name || 'Cliente'}</p>
                          <p className="mt-0.5 text-xs text-text-muted">{customer?.email || 'E-mail indisponível'}</p>
                        </td>
                        <td className="px-5 py-4 text-text">{purchase.plan_name}</td>
                        <td className="px-5 py-4 text-text">{purchase.plan_name === SUBSCRIPTION_PLAN_NAME ? "1 mês ilimitado" : purchase.credits_added}</td>
                        <td className="px-5 py-4 font-semibold text-text">{formatBRL(Number(purchase.amount_paid || 0))}</td>
                        <td className="px-5 py-4 text-xs text-text-muted">{formatDateTime(purchase.created_at)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${purchase.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' : purchase.status === 'pending' ? 'bg-amber-500/10 text-amber-300' : 'bg-surface2 text-text-muted'}`}>
                            {purchase.status === 'paid' ? 'Aprovado' : purchase.status === 'pending' ? 'PIX pendente' : purchase.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}

          <div className="flex flex-col items-start gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span className="text-xs text-text-muted">Exibindo até {PAGE_SIZE} compras por página</span>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              {requestedPage > 1 ? (
                <Link href={makeHref(params, requestedPage - 1)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text hover:bg-surface2 sm:flex-none"><ChevronLeft size={14} /> Anterior</Link>
              ) : (
                <span className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-border px-3 py-2 text-xs text-text-dim sm:flex-none"><ChevronLeft size={14} /> Anterior</span>
              )}
              {requestedPage < totalPages ? (
                <Link href={makeHref(params, requestedPage + 1)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text hover:bg-surface2 sm:flex-none">Próxima <ChevronRight size={14} /></Link>
              ) : (
                <span className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-border px-3 py-2 text-xs text-text-dim sm:flex-none">Próxima <ChevronRight size={14} /></span>
              )}
            </div>
          </div>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-text-muted">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-400" />
          <p>
            <strong className="text-amber-300">Limite dos dados atuais:</strong> a tabela <code>purchases</code> não armazena o ID do pagamento nem o valor efetivamente liquidado pelo Mercado Pago. O valor exibido é o valor registrado no checkout. Esta tela não altera status, créditos ou pagamentos.
          </p>
        </div>
      </main>
    </>
  )
}
