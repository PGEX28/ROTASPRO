import Link from 'next/link'
import { Check, ArrowRight } from 'lucide-react'
import { PLANS } from '@/lib/plans'

const brl = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

export function LandingPlans() {
  return (
    <section id="planos" className="section-spacing px-[5%] bg-bg2">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-[760px] mx-auto mb-14">
          <div className="section-label">// Planos e créditos</div>
          <h2 className="font-barlow-cond font-extrabold text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] text-white uppercase">
            Escolha o tamanho da sua operação
          </h2>
          <p className="mt-5 text-text-muted text-lg leading-relaxed">
            Compre créditos conforme sua necessidade. Cada processamento completo utiliza 1 crédito e não há assinatura recorrente.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {PLANS.map((plan) => (
            <article
              key={plan.id}
              className={`relative flex flex-col rounded-2xl border p-6 bg-surface ${plan.highlight ? 'border-orange shadow-[0_0_35px_rgba(255,92,26,0.16)]' : 'border-border'}`}
            >
              {plan.badge && (
                <span className={`self-start mb-4 rounded-full px-3 py-1 text-xs font-bold ${plan.highlight ? 'bg-orange text-white' : 'bg-surface2 text-orange'}`}>
                  {plan.badge}
                </span>
              )}
              <h3 className="font-barlow-cond font-bold text-2xl text-white">{plan.name}</h3>
              <p className="mt-2 min-h-12 text-sm text-text-muted">{plan.description}</p>
              <p className="mt-6 text-3xl font-bold text-white">{brl(plan.price)}</p>
              <p className="mt-1 text-sm font-semibold text-orange">{plan.credits} créditos</p>
              <p className="mt-1 text-xs text-text-muted">{brl(plan.pricePerCredit)} por processamento</p>
              <ul className="mt-6 mb-8 flex-1 space-y-3">
                {plan.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm text-text-muted">
                    <Check size={16} className="mt-0.5 shrink-0 text-green" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/pricing"
                className={`mt-auto flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${plan.highlight ? 'bg-orange text-white hover:bg-orange-light' : 'border border-border bg-surface2 text-white hover:border-orange'}`}
              >
                Ver detalhes <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-text-dim">
          Os créditos são pré-pagos. Consulte os detalhes e conclua sua compra na página de planos.
        </p>
      </div>
    </section>
  )
}
