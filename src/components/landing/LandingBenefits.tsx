'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Clock, MapPin, FileSpreadsheet, Check } from 'lucide-react'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.33, 1, 0.68, 1] as const } },
}

export function LandingBenefits() {
  const benefits = [
    {
      icon: <FileSpreadsheet size={24} />,
      title: 'Planilha mais organizada',
      text: 'Estruture as informações da planilha Shopee para facilitar a conferência e a preparação das entregas.',
    },
    {
      icon: <MapPin size={24} />,
      title: 'Endereços mais claros',
      text: 'Organize os campos de endereço e deixe a leitura das paradas mais prática para sua rotina.',
    },
    {
      icon: <Clock size={24} />,
      title: 'Menos retrabalho manual',
      text: 'Reduza ajustes repetitivos na preparação da planilha antes de seguir para a operação.',
    },
  ]

  return (
    <>
      <div className="section-divider" />
      <section id="beneficios" className="section-spacing px-[5%] bg-bg">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center max-w-[760px] mx-auto mb-14">
            <div className="section-label"> // Benefícios para sua operação</div>
            <h2 className="font-barlow-cond font-extrabold text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.98] text-white uppercase">
              Comece a rota com a planilha em ordem
            </h2>
            <p className="mt-5 text-text-muted text-lg leading-relaxed">
              O RotasPro cuida da preparação dos dados para você gastar menos energia corrigindo planilhas manualmente.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={containerVariants}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 justify-items-center"
          >
            {benefits.map((benefit) => (
              <motion.div
                key={benefit.title}
                variants={itemVariants}
                className="bg-bg2 border border-border rounded-2xl p-10 transition-all hover:bg-bg3 hover:border-orange/30 overflow-hidden relative group h-full flex flex-col items-center text-center max-w-[400px]"
              >
                <div className="w-[64px] h-[64px] bg-orange/10 rounded-2xl flex items-center justify-center text-orange mb-8 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  {benefit.icon}
                </div>
                <h3 className="font-barlow-cond font-bold text-[1.5rem] tracking-tight text-white mb-5 uppercase group-hover:text-orange transition-colors">
                  {benefit.title}
                </h3>
                <p className="text-text-muted text-[1rem] leading-relaxed font-light">
                  {benefit.text}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </>
  )
}

export function LandingDifferentiators() {
  const items = [
    'Fluxo desenvolvido para planilhas Shopee',
    'Organização da estrutura dos endereços',
    'Preparação do arquivo para uso no Circuit',
    'Acesso pela plataforma web',
    'Créditos pré-pagos, sem assinatura recorrente',
    'Coordenadas originais da planilha Shopee são preservadas',
  ]

  return (
    <>
      <div className="section-divider" />
      <section className="section-spacing px-[5%] bg-bg2 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-orange/5 blur-[120px] rounded-full -mr-64 -mt-64" />

        <div className="max-w-[1200px] mx-auto flex flex-col items-center text-center relative z-10">
          <div className="mb-16 w-full">
            <div className="section-label"> // O diferencial</div>
            <h2 className="font-barlow-cond font-extrabold text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.95] tracking-tight mb-8 text-white max-w-[900px] mx-auto uppercase">
              Por que escolher o <span className="text-orange">RotasPro?</span>
            </h2>
            <p className="text-text-muted text-[1.2rem] leading-relaxed mb-12 max-w-[750px] mx-auto font-light">
              Uma ferramenta focada em preparar planilhas de entregas da Shopee e facilitar a passagem dos dados para seu fluxo de trabalho.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-[1100px] mx-auto">
              {items.map((item) => (
                <div key={item} className="flex items-center gap-4 bg-bg/40 border border-border/50 p-6 rounded-2xl text-left">
                  <div className="w-10 h-10 shrink-0 bg-green/10 rounded-full flex items-center justify-center text-green">
                    <Check size={20} strokeWidth={4} />
                  </div>
                  <span className="text-[0.98rem] font-semibold text-text-muted leading-snug">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
