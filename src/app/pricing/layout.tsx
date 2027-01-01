import type { Metadata } from 'next'

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'

export const metadata: Metadata = {
  title: 'Assinatura mensal para organizar planilhas Shopee',
  description:
    'Tenha processamentos ilimitados no ROTAS PRO por R$ 29,90 ao mês, com renovação manual via PIX.',
  alternates: {
    canonical: '/pricing',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: `${siteUrl}/pricing`,
    siteName: 'RotasPro',
    title: 'Plano mensal | RotasPro',
    description:
      'Assinatura mensal com processamentos ilimitados e pagamento manual por PIX.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children
}
