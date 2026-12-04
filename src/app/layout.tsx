import type { Metadata } from 'next'
import { Barlow, Barlow_Condensed, DM_Mono } from 'next/font/google'
import './globals.css'

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-barlow',
  display: 'swap',
})

const barlowCond = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-barlow-cond',
  display: 'swap',
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
})

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'RotasPro | Prepare planilhas Shopee para o Circuit',
  description:
    'Organize os dados e endereços da planilha de entregas Shopee e prepare o arquivo para seu fluxo de trabalho com o Circuit. Reduza ajustes manuais antes de sair para a rua.',
  applicationName: 'RotasPro',
  keywords: [
    'planilha Shopee',
    'preparar planilha Shopee para Circuit',
    'planilha SPX Shopee',
    'organizar endereços Shopee',
    'rotas de entrega',
    'entregadores Shopee',
    'corrigir endereços Shopee',
    'planilha para Circuit',
    'organização de entregas',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: siteUrl,
    siteName: 'RotasPro',
    title: 'RotasPro | Prepare planilhas Shopee para o Circuit',
    description:
      'Prepare sua planilha de entregas Shopee para usar no Circuit. Organize os endereços e reduza o retrabalho manual.',
  },
  twitter: {
    card: 'summary',
    title: 'RotasPro | Prepare planilhas Shopee para o Circuit',
    description:
      'Prepare sua planilha de entregas Shopee para usar no Circuit. Organize os endereços e reduza o retrabalho manual.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
  },
}

export const viewport = {
  themeColor: '#0F0D0C',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${barlowCond.variable} ${dmMono.variable}`}>
      <body suppressHydrationWarning className="bg-bg text-text font-barlow antialiased">
        <div className="relative z-10 min-h-screen flex flex-col">
          {children}
        </div>

        {/* Remove registros antigos de Service Worker para evitar cache legado. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(registrations) {
                  for (let registration of registrations) {
                    registration.unregister();
                  }
                });
              }
            `,
          }}
        />
      </body>
    </html>
  )
}
