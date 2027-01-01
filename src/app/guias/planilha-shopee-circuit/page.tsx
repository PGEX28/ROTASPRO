import type { Metadata } from 'next'
import Link from 'next/link'

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'

export const metadata: Metadata = {
  title: 'Como preparar a planilha Shopee para o Circuit',
  description: 'Veja como organizar os dados e endereços da planilha de entregas Shopee antes de importar o arquivo no Circuit.',
  alternates: { canonical: '/guias/planilha-shopee-circuit' },
  openGraph: {
    type: 'article',
    locale: 'pt_BR',
    url: siteUrl + '/guias/planilha-shopee-circuit',
    siteName: 'RotasPro',
    title: 'Como preparar a planilha Shopee para o Circuit',
    description: 'Um guia prático para organizar os dados da planilha de entregas Shopee antes de seguir para o Circuit.',
  },
}

export default function ShopeeCircuitGuidePage() {
  return (
    <main className="min-h-screen bg-bg text-text">
      <article className="mx-auto max-w-4xl px-5 py-20 md:px-8 md:py-28">
        <nav aria-label="Navegação estrutural" className="mb-8 text-sm text-text-muted">
          <Link href="/" className="hover:text-orange">Início</Link>
          <span className="mx-2">/</span><span>Guias</span>
        </nav>
        <header className="mb-12">
          <p className="section-label">Guia RotasPro · Planilhas de entrega</p>
          <h1 className="font-barlow-cond text-4xl font-extrabold uppercase leading-tight text-white md:text-6xl">
            Como preparar a planilha da Shopee para usar no Circuit
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-text-muted">
            Antes de abrir o aplicativo de navegação, confira se os dados da planilha estão organizados. Uma base bem estruturada facilita a leitura dos endereços e reduz correções manuais durante a preparação das entregas.
          </p>
        </header>
        <div className="space-y-10 text-base leading-8 text-text-muted">
          <section>
            <h2 className="mb-4 font-barlow-cond text-3xl font-bold uppercase text-white">Por que revisar a planilha antes de sair?</h2>
            <p>Uma planilha de entregas reúne informações que precisam continuar associadas à parada correta: endereço, bairro, cidade, CEP, identificação do pacote e, quando fornecidas, coordenadas. Campos inconsistentes ou difíceis de ler podem gerar conferências e ajustes extras antes da importação.</p>
            <p className="mt-4">O objetivo da preparação não é inventar dados que faltam. É organizar o que foi recebido, preservar as informações de origem e sinalizar o que precisa de conferência.</p>
          </section>
          <section>
            <h2 className="mb-4 font-barlow-cond text-3xl font-bold uppercase text-white">Passo a passo para preparar sua planilha Shopee</h2>
            <ol className="list-decimal space-y-5 pl-6 marker:font-bold marker:text-orange">
              <li><strong className="text-white">Separe o arquivo da operação.</strong><br />Utilize a planilha de entregas disponibilizada para sua operação e mantenha uma cópia original, sem alterações manuais desnecessárias.</li>
              <li><strong className="text-white">Confira os campos de endereço.</strong><br />Verifique se rua, número, complemento, bairro, cidade e CEP estão presentes quando fornecidos. Não deduza números ou complementos ausentes.</li>
              <li><strong className="text-white">Processe a planilha no RotasPro.</strong><br />Envie o arquivo compatível pela plataforma. O RotasPro organiza a estrutura dos dados e prepara a planilha para o próximo passo do seu fluxo.</li>
              <li><strong className="text-white">Revise os avisos e baixe o arquivo.</strong><br />Confira os itens sinalizados. Coordenadas originais da planilha Shopee são preservadas; coordenadas ausentes ou inválidas são sinalizadas, não inventadas nem substituídas automaticamente.</li>
              <li><strong className="text-white">Importe o arquivo no Circuit.</strong><br />Utilize o arquivo preparado no seu fluxo do Circuit e confira os dados importados antes de iniciar a navegação.</li>
            </ol>
          </section>
          <section>
            <h2 className="mb-4 font-barlow-cond text-3xl font-bold uppercase text-white">O RotasPro substitui o Circuit?</h2>
            <p>Não. São ferramentas com funções diferentes. O RotasPro prepara e organiza os dados da planilha. O Circuit continua sendo utilizado para a navegação e a execução da rota. O RotasPro não calcula a melhor sequência de paradas nem substitui a conferência do endereço no aplicativo de navegação.</p>
          </section>
          <section>
            <h2 className="mb-4 font-barlow-cond text-3xl font-bold uppercase text-white">Dúvidas comuns sobre planilhas Shopee</h2>
            <div className="space-y-4">
              <details className="rounded-xl border border-border bg-bg2 p-5">
                <summary className="cursor-pointer font-bold text-white">Posso corrigir coordenadas ausentes automaticamente?</summary>
                <p className="mt-3">Não. O RotasPro preserva as coordenadas recebidas da planilha Shopee e sinaliza quando estão ausentes ou inválidas. Não cria coordenadas por conta própria.</p>
              </details>
              <details className="rounded-xl border border-border bg-bg2 p-5">
                <summary className="cursor-pointer font-bold text-white">Preciso editar a planilha manualmente antes do upload?</summary>
                <p className="mt-3">Comece pelo arquivo original compatível. Se houver informação faltando ou duvidosa, confira a origem dos dados; não preencha por suposição.</p>
              </details>
              <details className="rounded-xl border border-border bg-bg2 p-5">
                <summary className="cursor-pointer font-bold text-white">Quanto custa o ROTAS PRO?</summary>
                <p className="mt-3">O plano mensal custa R$ 29,90 e libera processamentos ilimitados durante o período pago. A renovação é manual por PIX. Consulte a <Link href="/pricing" className="text-orange hover:underline">página do plano mensal</Link>.</p>
              </details>
            </div>
          </section>
        </div>
        <aside className="mt-14 rounded-2xl border border-orange/30 bg-surface p-7 md:p-10">
          <h2 className="font-barlow-cond text-3xl font-bold uppercase text-white">Prepare sua próxima planilha com o RotasPro</h2>
          <p className="mt-3 text-text-muted">Organize os dados da planilha Shopee e siga para o Circuit com um arquivo mais claro para conferir.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/signup" className="rounded-xl bg-orange px-6 py-3 font-bold text-white hover:bg-orange-light">Começar agora</Link>
            <Link href="/pricing" className="rounded-xl border border-border px-6 py-3 font-bold text-white hover:border-orange">Ver planos</Link>
          </div>
        </aside>
        <footer className="mt-10 border-t border-border pt-6 text-sm text-text-muted">
          <Link href="/" className="hover:text-orange">Voltar para o RotasPro</Link>
        </footer>
      </article>
    </main>
  )
}
