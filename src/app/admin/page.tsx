import Navbar from '@/components/ui/Navbar'
import AdminNavigation from '@/components/admin/AdminNavigation'
import { requireAdminContext, getAllPurchases, brazilDateKey, sumPaid } from '@/lib/admin-dashboard'
import AdminOverview from './AdminOverview'

export default async function AdminPage() {
  const { admin } = await requireAdminContext()
  const [purchases, profileCount] = await Promise.all([
    getAllPurchases(admin),
    admin.from('profiles').select('id', { count: 'exact', head: true }),
  ])

  if (profileCount.error) {
    throw new Error('Não foi possível consultar o total de clientes: ' + profileCount.error.message)
  }

  const todayKey = brazilDateKey(new Date())
  const monthKey = todayKey.slice(0, 7)
  const paid = purchases.filter((purchase) => purchase.status === 'paid')
  const pending = purchases.filter((purchase) => purchase.status === 'pending')
  const todayPaid = paid.filter((purchase) => brazilDateKey(purchase.created_at) === todayKey)
  const monthPaid = paid.filter((purchase) => brazilDateKey(purchase.created_at).startsWith(monthKey))

  const recent = purchases.slice(0, 8)
  const userIds = [...new Set(recent.map((purchase) => purchase.user_id))]
  const { data: profiles, error: profilesError } = userIds.length
    ? await admin.from('profiles').select('id, email, full_name').in('id', userIds)
    : { data: [], error: null }

  if (profilesError) {
    throw new Error('Não foi possível carregar os clientes das compras recentes: ' + profilesError.message)
  }

  const profileById = new Map((profiles || []).map((item) => [item.id, item]))
  const recentWithCustomer = recent.map((purchase) => ({
    ...purchase,
    customer: profileById.get(purchase.user_id) || null,
  }))

  const chartDays = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(`${todayKey}T12:00:00-03:00`)
    date.setDate(date.getDate() - (13 - index))
    const key = brazilDateKey(date)
    const total = paid
      .filter((purchase) => brazilDateKey(purchase.created_at) === key)
      .reduce((sum, purchase) => sum + Number(purchase.amount_paid || 0), 0)

    return {
      key,
      label: new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'America/Sao_Paulo',
      }).format(date),
      total,
    }
  })

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-[1440px] self-center flex-col gap-8 px-4 py-6 sm:gap-8 sm:py-8 md:px-8 xl:px-10">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange sm:text-xs sm:tracking-[0.2em]">RotasPro • Administração</p>
          <h1 className="text-2xl font-black leading-tight tracking-tight text-text sm:text-3xl md:text-4xl">Visão geral do negócio</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">Acompanhe vendas, faturamento registrado e atividade dos clientes.</p>
        </div>
        <AdminNavigation active="overview" />
        <AdminOverview
          todayRevenue={sumPaid(todayPaid)}
          monthRevenue={sumPaid(monthPaid)}
          totalRevenue={sumPaid(paid)}
          approvedCount={paid.length}
          pendingCount={pending.length}
          customerCount={profileCount.count || 0}
          chartDays={chartDays}
          recent={recentWithCustomer}
        />
      </main>
    </>
  )
}
