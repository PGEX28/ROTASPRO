import type { ComponentType } from 'react'
import Link from 'next/link'
import { ArrowRight, CircleDollarSign, ShoppingBag, Users, Clock3, TrendingUp, AlertCircle } from 'lucide-react'
import { formatBRL, formatDateTime } from '@/lib/admin-dashboard'

type PurchaseWithCustomer = {
  id: string
  plan_name: string
  amount_paid: number | string
  status: string
  created_at: string
  customer: { email?: string | null; full_name?: string | null } | null
}

type Props = {
  todayRevenue: number
  monthRevenue: number
  totalRevenue: number
  approvedCount: number
  pendingCount: number
  customerCount: number
  chartDays: { key: string; label: string; total: number }[]
  recent: PurchaseWithCustomer[]
}

function MetricCard({ label, value, hint, icon: Icon }: {
  label: string
  value: string
  hint: string
  icon: ComponentType<{ size?: number; className?: string }>
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-text-muted">{label}</p>
        <span className="rounded-xl bg-orange/10 p-2 text-orange"><Icon size={18} /></span>
      </div>
      <p className="break-words text-[1.65rem] font-black tracking-tight text-text sm:text-2xl md:text-3xl">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-text-muted">{hint}</p>
    </section>
  )
}

function statusLabel(status: string) {
  if (status === 'paid') return 'Aprovado'
  if (status === 'pending') return 'PIX pendente'
  return status
}

export default function AdminOverview(props: Props) {
  const maxBarValue = Math.max(...props.chartDays.map((day) => day.total), 0)
  const scale = Math.max(maxBarValue, 1)

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        <MetricCard label="Faturamento hoje" value={formatBRL(props.todayRevenue)} hint="Compras aprovadas hoje" icon={CircleDollarSign} />
        <MetricCard label="Faturamento do mês" value={formatBRL(props.monthRevenue)} hint="Compras aprovadas no mês atual" icon={TrendingUp} />
        <MetricCard label="Faturamento acumulado" value={formatBRL(props.totalRevenue)} hint="Soma histórica das compras aprovadas" icon={CircleDollarSign} />
        <MetricCard label="Vendas aprovadas" value={props.approvedCount.toLocaleString('pt-BR')} hint="Compras com status paid" icon={ShoppingBag} />
        <MetricCard label="Clientes cadastrados" value={props.customerCount.toLocaleString('pt-BR')} hint="Total de perfis registrados" icon={Users} />
        <MetricCard label="PIX pendentes" value={props.pendingCount.toLocaleString('pt-BR')} hint="Compras aguardando confirmação" icon={Clock3} />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5 md:p-6">
        <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-extrabold leading-snug text-text sm:text-lg">Vendas aprovadas • últimos 14 dias</h2>
            <p className="mt-1 text-xs text-text-muted">Valores agrupados pela data de criação da compra, no fuso de Brasília.</p>
          </div>
          <Link href="/admin/sales?status=paid" className="inline-flex items-center gap-2 text-xs font-bold text-orange hover:text-orange-light">
            Ver vendas <ArrowRight size={14} />
          </Link>
        </div>
        <div className="flex h-44 items-end gap-1.5 border-b border-border pb-2 sm:h-52 sm:gap-2">
          {props.chartDays.map((day) => (
            <div key={day.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <div className="flex h-full w-full items-end">
                <div
                  title={`${day.label}: ${formatBRL(day.total)}`}
                  className="w-full rounded-t-md bg-orange/80 transition-all"
                  style={{ height: `${day.total > 0 ? Math.max(6, (day.total / scale) * 100) : 2}%` }}
                />
              </div>
              <span className="text-[9px] text-text-muted md:text-[10px]">{day.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] text-text-muted">
          <span>14 dias até hoje</span>
          <span>Máximo diário: {maxBarValue > 0 ? formatBRL(maxBarValue) : '—'}</span>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-col items-start justify-between gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <h2 className="font-extrabold text-text">Compras recentes</h2>
            <p className="mt-1 text-xs text-text-muted">Últimas movimentações registradas no sistema.</p>
          </div>
          <Link href="/admin/sales" className="inline-flex items-center gap-2 text-xs font-bold text-orange hover:text-orange-light">
            Central de vendas <ArrowRight size={14} />
          </Link>
        </div>
        {props.recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-text-muted">Ainda não há compras registradas.</p>
        ) : (
          <>
          <div className="space-y-3 p-4 sm:hidden">
            {props.recent.map((purchase) => (
              <article key={purchase.id} className="space-y-3 rounded-xl border border-border bg-bg2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-text">{purchase.customer?.full_name || 'Cliente'}</p>
                    <p className="mt-1 break-all text-xs text-text-muted">{purchase.customer?.email || 'E-mail indisponível'}</p>
                  </div>
                  <span className={purchase.status === 'paid' ? 'shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400' : purchase.status === 'pending' ? 'shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300' : 'shrink-0 rounded-full bg-surface2 px-2.5 py-1 text-[10px] font-bold text-text-muted'}>
                    {statusLabel(purchase.status)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Plano</p>
                    <p className="mt-1 break-words text-sm text-text">{purchase.plan_name}</p>
                    <p className="mt-1 text-[11px] text-text-muted">{formatDateTime(purchase.created_at)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-text">{formatBRL(Number(purchase.amount_paid || 0))}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-bg2 text-[10px] uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="px-5 py-3 font-bold">Cliente</th>
                  <th className="px-5 py-3 font-bold">Plano</th>
                  <th className="px-5 py-3 font-bold">Data</th>
                  <th className="px-5 py-3 font-bold">Valor registrado</th>
                  <th className="px-5 py-3 font-bold">Situação</th>
                </tr>
              </thead>
              <tbody>
                {props.recent.map((purchase) => (
                  <tr key={purchase.id} className="border-t border-border-subtle">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-text">{purchase.customer?.full_name || 'Cliente'}</p>
                      <p className="mt-0.5 text-xs text-text-muted">{purchase.customer?.email || 'E-mail indisponível'}</p>
                    </td>
                    <td className="px-5 py-4 text-text">{purchase.plan_name}</td>
                    <td className="px-5 py-4 text-xs text-text-muted">{formatDateTime(purchase.created_at)}</td>
                    <td className="px-5 py-4 font-semibold text-text">{formatBRL(Number(purchase.amount_paid || 0))}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${purchase.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' : purchase.status === 'pending' ? 'bg-amber-500/10 text-amber-300' : 'bg-surface2 text-text-muted'}`}>
                        {statusLabel(purchase.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            </>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-text-muted">
        <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-400" />
        <p>
          <strong className="text-amber-300">Observação financeira:</strong> o checkout grava em <code>amount_paid</code> o preço do plano antes da confirmação. O webhook confirma o status no Mercado Pago, mas atualmente não salva o valor efetivamente liquidado nem o ID do pagamento na tabela de compras. Por isso, os valores acima são o total registrado nas compras aprovadas, não uma conciliação bancária.
        </p>
      </div>
    </>
  )
}
