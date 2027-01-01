import type { Metadata } from 'next'
import LegalLayout from '@/components/legal/LegalLayout'

export const metadata: Metadata = {
  title: 'Política de Privacidade | ROTAS PRO',
  description: 'Saiba como o ROTAS PRO trata dados pessoais e informações utilizadas na plataforma.',
  robots: { index: false, follow: true },
}

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Política de Privacidade"
      description="Esta política explica quais informações podem ser tratadas quando você cria uma conta ou utiliza o ROTAS PRO, para quais finalidades e como exercer seus direitos."
      updatedAt="1º de janeiro de 2027"
    >
      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">1. Quem é responsável pelo tratamento</h2>
        <p>Esta política se aplica ao serviço ROTAS PRO. Para assuntos sobre privacidade, o canal de contato é <a className="text-orange underline underline-offset-4" href="mailto:pablommk@gmail.com">pablommk@gmail.com</a>.</p>
        <p>A identificação completa da pessoa ou empresa responsável pelo serviço, incluindo nome empresarial ou civil, CPF/CNPJ quando aplicável e endereço para correspondência, deverá ser complementada antes da publicação definitiva desta política.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">2. Quais informações podem ser tratadas</h2>
        <ul className="list-disc space-y-2 pl-6 marker:text-orange">
          <li><strong>Cadastro e autenticação:</strong> nome, endereço de e-mail, identificadores de conta e dados necessários para login, inclusive quando o acesso é feito por meio do Google. Senhas são administradas pelo provedor de autenticação e não devem ser compartilhadas com o suporte.</li>
          <li><strong>Uso da plataforma:</strong> informações sobre processamento, histórico, preferências, saldo de créditos, compras e registros técnicos e de segurança.</li>
          <li><strong>Pagamentos:</strong> identificadores da transação, plano, valor, situação do pagamento e créditos correspondentes. Os dados de pagamento são processados pelo Mercado Pago conforme os fluxos do provedor.</li>
          <li><strong>Planilhas e endereços:</strong> dados incluídos nos arquivos enviados para processamento, que podem conter nomes, endereços, CEPs, referências de entrega e outras informações de terceiros.</li>
          <li><strong>Geocodificação:</strong> endereço consultado, localização e informações derivadas, como endereço formatado, bairro, cidade, estado, CEP e coordenadas, inclusive registros técnicos de cache para evitar consultas repetidas.</li>
          <li><strong>Preferência de marketing:</strong> registro da escolha de receber ou não comunicações promocionais por e-mail, com data, origem e versão do texto de consentimento.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">3. Para que usamos as informações</h2>
        <ul className="list-disc space-y-2 pl-6 marker:text-orange">
          <li>Criar e administrar sua conta, autenticar acessos e disponibilizar as funcionalidades contratadas.</li>
          <li>Processar planilhas, consultar e organizar informações de endereço e entregar os resultados solicitados.</li>
          <li>Controlar créditos, compras, pagamentos, prevenção a fraude e atendimento ao usuário.</li>
          <li>Manter a segurança, diagnosticar falhas, preservar registros técnicos e cumprir obrigações legais ou regulatórias.</li>
          <li>Registrar e respeitar sua escolha sobre comunicações de marketing.</li>
          <li>Enviar ofertas, novidades e comunicações promocionais somente quando houver autorização válida, respeitando o cancelamento da inscrição.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">4. Dados de terceiros presentes nas planilhas</h2>
        <p>Uma planilha de entregas pode conter dados pessoais de destinatários ou outras pessoas. Ao utilizar o ROTAS PRO, você deve garantir que possui autorização ou outra base legal adequada para inserir esses dados e solicitar seu processamento.</p>
        <p>O usuário deve limitar os dados ao necessário para a finalidade de entrega, evitar incluir informações sensíveis desnecessárias e cumprir seus próprios deveres de transparência e segurança perante as pessoas envolvidas. O ROTAS PRO trata essas informações na medida necessária para executar as operações solicitadas e proteger o serviço.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">5. Compartilhamento com fornecedores</h2>
        <p>Para operar a plataforma, determinadas informações podem ser processadas por fornecedores de tecnologia, cada qual conforme sua função:</p>
        <ul className="list-disc space-y-2 pl-6 marker:text-orange">
          <li><strong>Supabase:</strong> autenticação e armazenamento de dados da conta, perfil, histórico, compras, preferências e dados técnicos relacionados ao funcionamento.</li>
          <li><strong>Vercel:</strong> hospedagem da aplicação e infraestrutura de execução, podendo tratar dados técnicos de requisição e segurança.</li>
          <li><strong>Google:</strong> autenticação quando você escolhe entrar com Google e serviço Google Maps/Geocoding para consultar endereços enviados para essa finalidade.</li>
          <li><strong>Mercado Pago:</strong> geração e processamento de pagamentos, confirmação de transações e informações necessárias para conciliação da compra.</li>
          <li><strong>Klaviyo:</strong> dados de contato e preferência de marketing quando você autoriza receber comunicações promocionais e a integração está habilitada.</li>
        </ul>
        <p>Esses fornecedores podem tratar dados conforme seus próprios termos, políticas e instruções contratuais aplicáveis. O ROTAS PRO não declara que todos os fornecedores recebem todos os dados; o compartilhamento depende da funcionalidade utilizada.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">6. Cookies e tecnologias semelhantes</h2>
        <p>A plataforma pode utilizar cookies, armazenamento local ou tecnologias semelhantes necessários à autenticação, manutenção da sessão, segurança e funcionamento das funcionalidades. Se forem adotadas tecnologias opcionais de análise ou publicidade, esta política deverá ser atualizada para explicar suas finalidades e os meios de escolha disponíveis.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">7. Armazenamento, segurança e transferências</h2>
        <p>São adotadas medidas técnicas e organizacionais compatíveis com a natureza do serviço, como controles de acesso, autenticação, proteção de credenciais e monitoramento de eventos de segurança. Nenhum sistema conectado à internet pode garantir segurança absoluta.</p>
        <p>Os dados podem ser armazenados ou processados em infraestrutura localizada fora do Brasil, conforme a arquitetura e a localização dos fornecedores utilizados. Quando aplicável, serão observados os requisitos da LGPD para transferências internacionais de dados.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">8. Por quanto tempo mantemos os dados</h2>
        <p>Os dados são mantidos pelo período necessário às finalidades descritas nesta política, à prestação do serviço, à segurança da plataforma e ao cumprimento de obrigações legais, regulatórias ou de exercício regular de direitos. O prazo pode variar conforme a categoria de dado e a situação da conta.</p>
        <p>Não há, nesta versão, um prazo único confirmado para todas as categorias de dados. Quando a informação deixar de ser necessária e não houver fundamento legal para sua conservação, ela será eliminada ou anonimizada, observadas as limitações técnicas e legais aplicáveis.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">9. Seus direitos segundo a LGPD</h2>
        <p>Nos termos da legislação aplicável, você pode solicitar, conforme o caso, confirmação da existência de tratamento, acesso, correção, anonimização, bloqueio ou eliminação de dados, portabilidade, informação sobre compartilhamentos, revisão de decisões automatizadas e demais direitos previstos na LGPD.</p>
        <p>Quando o tratamento se basear em consentimento, você pode revogá-lo. A revogação não invalida o tratamento realizado anteriormente de forma legítima e não impede tratamentos que possuam outra base legal.</p>
        <p>Para exercer seus direitos, escreva para <a className="text-orange underline underline-offset-4" href="mailto:pablommk@gmail.com">pablommk@gmail.com</a>. Poderemos solicitar informações razoáveis para confirmar sua identidade e proteger os dados contra acesso indevido.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">10. Comunicações de serviço e marketing</h2>
        <p>Mensagens necessárias à conta, autenticação, segurança, pagamentos ou funcionamento do serviço podem ser enviadas independentemente da inscrição em marketing. Comunicações promocionais são separadas e dependem de autorização; você pode cancelar a inscrição a qualquer momento pelo mecanismo indicado na mensagem ou solicitando pelo canal de contato.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">11. Crianças e adolescentes</h2>
        <p>O ROTAS PRO é destinado a pessoas que utilizam ferramentas de organização de operações de entrega no contexto profissional. Se houver tratamento de dados pessoais de crianças ou adolescentes, ele deverá observar as exigências específicas da legislação brasileira e o melhor interesse do titular.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-barlow-cond text-2xl font-bold uppercase tracking-wide text-white">12. Atualizações desta política</h2>
        <p>Esta política poderá ser atualizada para refletir mudanças no serviço, nos fornecedores, nas práticas de tratamento ou na legislação. A data da última atualização será indicada no início da página. Alterações relevantes serão comunicadas por meios adequados, quando necessário.</p>
      </section>

      <aside className="rounded-2xl border border-orange/30 bg-orange/5 p-5 text-sm leading-6 text-text-muted">
        <strong className="block text-white">Informações a confirmar antes da publicação definitiva</strong>
        A identificação completa do controlador, prazos de retenção por categoria, localização efetiva dos dados nos fornecedores e procedimento operacional de exclusão de contas e arquivos precisam ser validados pelo responsável pelo ROTAS PRO. Recomenda-se revisão por profissional jurídico com experiência em LGPD.
      </aside>
    </LegalLayout>
  )
}
