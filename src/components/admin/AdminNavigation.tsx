import Link from 'next/link'
import { LayoutDashboard, ReceiptText, Coins } from 'lucide-react'

const links = [
  { href: '/admin', label: 'Visão geral', icon: LayoutDashboard, key: 'overview' },
  { href: '/admin/sales', label: 'Vendas e pagamentos', icon: ReceiptText, key: 'sales' },
  { href: '/admin/credits', label: 'Créditos', icon: Coins, key: 'credits' },
]

export default function AdminNavigation({ active }: { active: string }) {
  return (
    <nav aria-label="Navegação administrativa" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {links.map(({ href, label, icon: Icon, key }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === key ? 'page' : undefined}
          className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold shadow-sm transition-colors ${active === key
            ? 'border-orange/40 bg-orange/10 text-orange shadow-[0_8px_24px_rgba(255,92,26,0.08)]'
            : 'border-border bg-surface text-text-muted hover:border-orange/30 hover:text-text'}`}
        >
          <Icon size={17} />
          {label}
        </Link>
      ))}
    </nav>
  )
}
