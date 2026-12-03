import Link from 'next/link'
import { LayoutDashboard, ReceiptText, Coins } from 'lucide-react'

const links = [
  { href: '/admin', label: 'Visão geral', icon: LayoutDashboard, key: 'overview' },
  { href: '/admin/sales', label: 'Vendas e pagamentos', icon: ReceiptText, key: 'sales' },
  { href: '/admin/credits', label: 'Créditos', icon: Coins, key: 'credits' },
]

export default function AdminNavigation({ active }: { active: string }) {
  return (
    <nav aria-label="Navegação administrativa" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
      {links.map(({ href, label, icon: Icon, key }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === key ? 'page' : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${active === key
            ? 'border-orange/40 bg-orange/10 text-orange'
            : 'border-border bg-surface text-text-muted hover:border-orange/30 hover:text-text'}`}
        >
          <Icon size={15} />
          {label}
        </Link>
      ))}
    </nav>
  )
}
