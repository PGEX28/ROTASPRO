import type { Metadata } from 'next'

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'

export const metadata: Metadata = {
  title: 'Planos e créditos para organizar planilhas Shopee',
  description:
    'Compare os pacotes de créditos do RotasPro. Escolha entre Piloto, Básico, Profissional e Frota para preparar suas planilhas de entregas da Shopee.',
  alternates: {
    canonical: '/pricing',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: `${siteUrl}/pricing`,
    siteName: 'RotasPro',
    title: 'Planos e créditos | RotasPro',
    description:
      'Compare os pacotes de créditos e escolha o plano ideal para a frequência das suas entregas.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children
}
