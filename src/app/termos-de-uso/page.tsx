import type { Metadata } from 'next'
import LegalLayout from '@/components/legal/LegalLayout'

export const metadata: Metadata = {
  title: 'Termos de Uso | ROTAS PRO',
  description: 'Condições para utilização da plataforma ROTAS PRO.',
  robots: { index: false, follow: true },
}

export default function TermsOfUsePage() {
  return (
    <LegalLayout
      title="Termos de Uso"
      description="Leia as condições aplicáveis ao acesso e à utilização da plataforma ROTAS PRO."
      updatedAt="1º de janeiro de 2027"
    >
      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">1. Sobre o ROTAS PRO e estes termos</h2>
        <p>O ROTAS PRO é uma plataforma digital que auxilia entregadores e operadores logísticos a organizar informações de planilhas de entregas, tratar dados de endereços e preparar arquivos para utilização no fluxo de trabalho do usuário com ferramentas de roteirização, como o Circuit.</p>
        <p>Ao criar uma conta, acessar ou utilizar a plataforma, você declara que leu estes Termos. Se não concordar com as condições, não utilize o serviço. Direitos assegurados pela legislação brasileira, especialmente pelo Código de Defesa do Consumidor quando aplicável, permanecem preservados.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">2. Independência de outras marcas</h2>
        <p>O ROTAS PRO é um serviço independente. Salvo indicação expressa em contrato ou autorização formal, não é afiliado, patrocinado, endossado ou operado pela Shopee, pela SPX, pelo Circuit ou por seus respectivos titulares. Marcas e nomes de terceiros são mencionados apenas para identificar compatibilidades ou fluxos de trabalho.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">3. Conta, acesso e segurança</h2>
        <ul className="list-disc space-y-2 pl-6 marker:text-orange">
          <li>Você deve fornecer informações verdadeiras e manter seu e-mail de acesso atualizado.</li>
          <li>Você é responsável por proteger suas credenciais e pelas atividades realizadas em sua conta, ressalvadas falhas atribuíveis ao serviço ou hipóteses previstas em lei.</li>
          <li>Não compartilhe sua senha nem permita acesso não autorizado à conta. Avise o suporte ao suspeitar de uso indevido.</li>
          <li>O ROTAS PRO pode solicitar confirmação de informações quando isso for necessário para segurança, prevenção a fraude ou cumprimento de obrigações legais.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">4. Funcionalidades e limites do serviço</h2>
        <p>A plataforma processa arquivos de planilha compatíveis, organiza campos e informações de endereço e disponibiliza um arquivo resultante para conferência e uso posterior. A disponibilidade de funcionalidades pode variar conforme a versão do produto, o plano contratado e as condições técnicas.</p>
        <p>O resultado é uma ferramenta de apoio. A qualidade do processamento depende, entre outros fatores, da estrutura, integridade e atualidade dos dados de origem, bem como da disponibilidade e precisão dos serviços externos de geocodificação. O ROTAS PRO não garante que todo endereço será localizado ou corrigido, nem que o arquivo será aceito sem ajustes por ferramentas de terceiros.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">5. Responsabilidades do usuário sobre arquivos e resultados</h2>
        <ul className="list-disc space-y-2 pl-6 marker:text-orange">
          <li>Você declara possuir autorização e base legal para utilizar e inserir no ROTAS PRO os dados contidos nas planilhas, inclusive dados pessoais de destinatários e terceiros.</li>
          <li>Você deve conferir endereços, CEPs, bairros, coordenadas, agrupamentos e demais informações antes de utilizá-los em uma operação de entrega.</li>
          <li>Mantenha uma cópia original dos arquivos e não dependa exclusivamente do resultado processado para decisões operacionais.</li>
          <li>Você é responsável por respeitar direitos de terceiros, regras de plataformas de origem e legislação aplicável ao uso dos dados.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">6. Planos, créditos e pagamentos</h2>
        <p>O ROTAS PRO pode oferecer créditos gratuitos de experimentação. Créditos pagos adquiridos antes da adoção do plano mensal permanecem vinculados à conta e podem ser utilizados conforme as condições vigentes na data da compra.</p>
        <p>O plano comercial mensal custa R$ 29,90 por período de um mês e libera processamentos ilimitados enquanto estiver ativo. A contratação e cada renovação são feitas manualmente por PIX. Não há cobrança automática, débito recorrente ou renovação sem uma nova iniciativa de pagamento pelo usuário.</p>
        <p>O período da assinatura começa após a confirmação do pagamento pelo Mercado Pago. Pagamentos antecipados de renovação estendem o período vigente; períodos pagos não utilizados não são convertidos em créditos nem acumulam processamentos para depois do vencimento. Ao final do período pago, o acesso ilimitado da assinatura é suspenso até que uma nova renovação seja confirmada. Créditos antigos que ainda existirem continuam disponíveis.</p>
        <p>O acesso à assinatura somente é liberado após a confirmação do pagamento pelo provedor. Para processar o PIX, o Mercado Pago pode exigir dados de identificação do pagador, como CPF; esses dados são enviados ao provedor para a finalidade de pagamento. Preços e condições comerciais aplicáveis são apresentados antes da confirmação da compra.</p>
        <p>Em caso de cobrança não reconhecida, pagamento aprovado sem liberação correspondente, falha técnica ou divergência de saldo, entre em contato pelo e-mail <a className="text-orange underline underline-offset-4" href="mailto:pablommk@gmail.com">pablommk@gmail.com</a>, informando os dados necessários para localizar a operação, sem enviar senhas ou dados completos de cartão.</p>
        <p>Solicitações de cancelamento, estorno e reembolso serão analisadas conforme as condições da oferta, a natureza do serviço e os direitos previstos na legislação aplicável. Nada nestes Termos elimina ou restringe direitos obrigatórios do consumidor.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">7. Uso proibido</h2>
        <p>É proibido utilizar a plataforma para fins ilícitos, violar direitos de terceiros, inserir dados sem autorização, tentar acessar contas ou sistemas alheios, comprometer a segurança ou disponibilidade do serviço, explorar vulnerabilidades, realizar engenharia reversa em desacordo com a lei ou automatizar acessos de modo abusivo.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">8. Disponibilidade, suporte e alterações</h2>
        <p>O ROTAS PRO busca manter a plataforma disponível, mas podem ocorrer interrupções para manutenção, atualizações, falhas de infraestrutura ou indisponibilidade de fornecedores externos. Quando viável, serão adotadas medidas para reduzir impactos e restabelecer o serviço.</p>
        <p>Funcionalidades, telas e condições comerciais podem ser atualizadas. Alterações relevantes destes Termos serão comunicadas por meios adequados e, quando necessário, será solicitada nova manifestação do usuário. A versão vigente ficará disponível nesta página.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">9. Propriedade intelectual e conteúdo do usuário</h2>
        <p>Os elementos da plataforma, incluindo software, identidade visual, textos e componentes, são protegidos pela legislação aplicável e não podem ser copiados ou explorados sem autorização, exceto nos limites legais. Você mantém os direitos sobre os arquivos e dados que fornece. Você autoriza o tratamento técnico desses dados na medida necessária para executar as funcionalidades solicitadas, conforme a Política de Privacidade.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">10. Suspensão e encerramento</h2>
        <p>O acesso poderá ser limitado ou suspenso diante de suspeita fundamentada de fraude, risco à segurança, uso ilícito ou violação destes Termos. Sempre que possível e adequado, o usuário será informado e poderá esclarecer a situação. O encerramento da conta não afasta obrigações pendentes nem direitos de solicitar informações ou exercer direitos previstos em lei.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">11. Legislação e contato</h2>
        <p>Estes Termos são interpretados de acordo com as leis da República Federativa do Brasil, respeitadas as regras legais de competência e proteção do consumidor.</p>
        <p>Dúvidas, suporte ou solicitações relacionadas a estes Termos: <a className="text-orange underline underline-offset-4" href="mailto:pablommk@gmail.com">pablommk@gmail.com</a>.</p>
      </section>

    </LegalLayout>
  )
}
