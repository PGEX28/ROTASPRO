import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    {
      error: 'Os pacotes de créditos não estão mais disponíveis para novas compras. Escolha a assinatura mensal ROTAS PRO.',
      code: 'LEGACY_CREDIT_CHECKOUT_DISABLED',
    },
    { status: 410 }
  )
}
