import Link from 'next/link'
import { Check, ArrowRight, Infinity } from 'lucide-react'
import { SUBSCRIPTION_PRICE } from '@/lib/plans'

const brl = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

export function LandingPlans() {
  return (
    <section id="planos" className="section-spacing px-[5%] bg-bg2">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-[760px] mx-auto mb-14">
          <div className="section-label">// Plano mensal</div>
          <h2 className="font-barlow-cond font-extrabold text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] text-white uppercase">
            Uma mensalidade. Rotas ilimitadas.
          </h2>
          <p className="mt-5 text-text-muted text-lg leading-relaxed">
            Tenha acesso a processamentos ilimitados durante o período contratado, sem comprar créditos.
          </p>
        </div>

        <article className="relative mx-auto flex max-w-[560px] flex-col rounded-3xl border-2 border-orange bg-surface p-7 shadow-[0_0_35px_rgba(255,92,26,0.16)] md:p-9">
          <span className="self-start rounded-full bg-orange px-3 py-1 text-xs font-bold text-white">Plano mensal</span>
          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-barlow-cond text-3xl font-bold text-white">ROTAS PRO</h3>
              <p className="mt-2 text-sm text-text-muted">Para sua rotina de entregas.</p>
            </div>
            <Infinity size={34} className="text-orange" />
          </div>
          <p className="mt-7 text-4xl font-extrabold text-white">{brl(SUBSCRIPTION_PRICE)}<span className="ml-1 text-sm font-medium text-text-muted">/ mês</span></p>
          <ul className="mt-7 mb-8 flex-1 space-y-3">
            {[
              'Processamentos ilimitados durante o período ativo',
              'Histórico completo de processamentos',
              'Acesso pelo celular e computador',
              'Pagamento manual via PIX',
              'Sem cobrança automática',
            ].map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-sm text-text-muted">
                <Check size={16} className="mt-0.5 shrink-0 text-green" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
          <Link href="/pricing" className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-orange px-4 py-3.5 text-sm font-bold text-white transition-colors hover:bg-orange-light">
            Assinar por {brl(SUBSCRIPTION_PRICE)} <ArrowRight size={16} />
          </Link>
        </article>
        <p className="mt-8 text-center text-xs text-text-dim">
          O plano vence ao final do período pago e pode ser renovado manualmente por PIX. Créditos comprados anteriormente continuam válidos.
        </p>
      </div>
    </section>
  )
}
