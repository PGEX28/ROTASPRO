import { LandingNav } from '@/components/landing/LandingNav'
import { LandingHero } from '@/components/landing/LandingHero'
import {
  LandingTrustBar,
  LandingProblem,
  LandingSolution,
  LandingSteps,
  LandingComparison,
  LandingFooter,
} from '@/components/landing/LandingSections'
import { LandingCTA } from '@/components/landing/LandingCTA'
import { LandingBenefits, LandingDifferentiators } from '@/components/landing/LandingBenefits'
import { LandingPlans } from '@/components/landing/LandingPlans'
import { LandingSEOFAQ } from '@/components/landing/LandingSEOFAQ'
import { SUBSCRIPTION_PRICE } from '@/lib/plans'

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'RotasPro',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://corretor-de-rotas-pro.vercel.app',
  description:
    'Plataforma web para organizar planilhas de entregas da Shopee e preparar os dados para o fluxo de trabalho com o Circuit.',
  offers: [{
    '@type': 'Offer',
    name: 'Assinatura mensal ROTAS PRO',
    price: SUBSCRIPTION_PRICE.toFixed(2),
    priceCurrency: 'BRL',
    description: 'Processamentos ilimitados durante um mês, com renovação manual via PIX.',
    url: 'https://corretor-de-rotas-pro.vercel.app/pricing',
  }],
  publisher: {
    '@type': 'Organization',
    name: 'RotasPro',
    url: 'https://corretor-de-rotas-pro.vercel.app',
  },
}

export default function RootPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <main className="min-h-screen bg-bg text-text selection:bg-orange selection:text-white">
        <LandingNav />
        <LandingHero />
        <LandingTrustBar />
        <LandingProblem />
        <LandingSolution />
        <LandingSteps />
        <LandingBenefits />
        <LandingComparison />
        <LandingDifferentiators />
        <LandingPlans />
        <LandingCTA />
        <LandingSEOFAQ />
        <LandingFooter />
      </main>
    </>
  )
}
