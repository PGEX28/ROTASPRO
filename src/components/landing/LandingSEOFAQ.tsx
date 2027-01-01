import Link from 'next/link'

const faqs = [
  {
    question: 'O que é o RotasPro?',
    answer: 'O RotasPro é uma plataforma web que prepara planilhas de entregas da Shopee, organizando a estrutura dos dados e dos endereços para facilitar o trabalho antes de iniciar a rota.',
  },
  {
    question: 'O RotasPro funciona com planilhas da Shopee?',
    answer: 'Sim. O fluxo foi desenvolvido para trabalhar com planilhas de pedidos e entregas da Shopee. Envie o arquivo compatível pela plataforma para iniciar o processamento.',
  },
  {
    question: 'O RotasPro substitui o Circuit?',
    answer: 'Não. O RotasPro prepara a planilha para o fluxo de trabalho com o Circuit. O aplicativo de navegação e execução das entregas continua sendo utilizado separadamente.',
  },
  {
    question: 'O sistema altera as coordenadas da planilha?',
    answer: 'Não. As coordenadas fornecidas pela planilha Shopee são preservadas. Quando estão ausentes ou inválidas, o RotasPro sinaliza a pendência em vez de inventar ou substituir coordenadas.',
  },
  {
    question: 'Como funciona a assinatura mensal?',
    answer: 'Por R$ 29,90, você tem processamentos ilimitados durante um mês. A renovação é manual por PIX, sem cobrança automática. Ao final do período pago, o acesso ilimitado é suspenso até a confirmação de uma nova renovação.',
  },
  {
    question: 'Como faço o pagamento?',
    answer: 'A assinatura é paga por PIX no checkout integrado ao Mercado Pago. O acesso ilimitado é liberado após a confirmação do pagamento e a cada renovação é gerado um novo PIX.',
  },
  {
    question: 'Posso usar o RotasPro pelo celular?',
    answer: 'Sim. O RotasPro é uma plataforma web e pode ser acessado pelo navegador do celular ou do computador.',
  },
]

export function LandingSEOFAQ() {
  return (
    <section id="faq" className="bg-bg2 section-spacing px-[5%]">
      <div className="max-w-[900px] mx-auto">
        <header className="text-center mb-12">
          <div className="section-label">// Perguntas frequentes</div>
          <h2 className="font-barlow-cond font-extrabold text-[clamp(2.3rem,5vw,4.5rem)] leading-[0.95] text-white uppercase">
            Dúvidas sobre planilhas e rotas Shopee
          </h2>
          <p className="mt-5 text-text-muted text-lg">
            Entenda como o RotasPro funciona antes de começar.
          </p>
        </header>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="group rounded-xl border border-border/70 bg-bg3/30 px-6 py-5">
              <summary className="cursor-pointer list-none pr-8 font-bold text-white marker:hidden group-open:text-orange">
                {faq.question}
              </summary>
              <p className="mt-4 border-t border-border/50 pt-4 text-sm leading-relaxed text-text-muted">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-text-muted">
          Quer ver o passo a passo? <Link href="/guias/planilha-shopee-circuit" className="font-semibold text-orange hover:underline">Leia o guia para preparar sua planilha Shopee para o Circuit</Link>.
        </p>
      </div>
    </section>
  )
}
