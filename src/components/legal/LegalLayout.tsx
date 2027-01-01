import Link from 'next/link'
import type { ReactNode } from 'react'

type LegalLayoutProps = {
  title: string
  description: string
  updatedAt: string
  children: ReactNode
}

export default function LegalLayout({ title, description, updatedAt, children }: LegalLayoutProps) {
  return (
    <main className="min-h-screen bg-bg text-text">
      <div className="mx-auto w-full max-w-5xl px-5 py-10 md:px-8 md:py-16">
        <header className="mb-10 border-b border-border pb-8">
          <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-text-muted transition-colors hover:text-orange">
            <span aria-hidden="true">←</span> Voltar ao ROTAS PRO
          </Link>
          <p className="mt-10 text-xs font-semibold uppercase tracking-[0.24em] text-orange">ROTAS PRO · Documentos legais</p>
          <h1 className="mt-3 font-barlow-cond text-4xl font-extrabold uppercase leading-tight text-white md:text-6xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-text-muted md:text-lg">{description}</p>
          <p className="mt-5 font-mono-dm text-xs text-text-dim">Última atualização: {updatedAt}</p>
        </header>

        <article className="legal-document space-y-9 text-[15px] leading-7 text-text-muted md:text-base">
          {children}
        </article>

        <footer className="mt-14 flex flex-col gap-4 border-t border-border pt-7 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} ROTAS PRO</span>
          <nav aria-label="Documentos legais" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/termos-de-uso" className="transition-colors hover:text-orange">Termos de Uso</Link>
            <Link href="/politica-de-privacidade" className="transition-colors hover:text-orange">Política de Privacidade</Link>
            <a href="mailto:pablommk@gmail.com" className="transition-colors hover:text-orange">Contato</a>
          </nav>
        </footer>
      </div>
    </main>
  )
}
