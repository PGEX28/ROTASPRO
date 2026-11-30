import { z } from 'zod'
import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const addCreditsSchema = z.object({
  email: z.string().email('E-mail inválido'),
  credits: z.number().int().positive('A quantidade deve ser um número inteiro positivo').max(2147483647),
}).strict()

function constantTimeSecretMatch(supplied: string, configured: string): boolean {
  const suppliedBuffer = Buffer.from(supplied)
  const configuredBuffer = Buffer.from(configured)
  return suppliedBuffer.length === configuredBuffer.length &&
    timingSafeEqual(suppliedBuffer, configuredBuffer)
}

export async function POST(request: Request) {
  try {
    const sessionClient = await createClient()
    const { data: { user }, error: authError } = await sessionClient.auth.getUser()

    let adminId: string | null = null
    let authorizedBySession = false

    if (!authError && user) {
      const { data: profile, error: profileError } = await sessionClient
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single()

      if (!profileError && profile?.is_admin) {
        adminId = user.id
        authorizedBySession = true
      }
    }

    if (!authorizedBySession) {
      const suppliedSecret = request.headers.get('X-Admin-Secret')
      const configuredSecret = process.env.ADMIN_SECRET
      if (!configuredSecret || !suppliedSecret || !constantTimeSecretMatch(suppliedSecret, configuredSecret)) {
        return NextResponse.json({
          error: 'Não autorizado. Acesso restrito a administradores.',
        }, { status: 401 })
      }
    }

    const body = await request.json().catch(() => null)
    const result = addCreditsSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json({
        error: 'Payload inválido',
        details: result.error.format(),
      }, { status: 400 })
    }

    const { email, credits } = result.data
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.rpc('admin_adjust_credits', {
      p_admin_id: adminId,
      p_target_email: email,
      p_action: 'manual_credit_add',
      p_amount: credits,
      p_auth_method: authorizedBySession ? 'SESSION' : 'ADMIN_SECRET',
    })

    if (error) {
      console.error('API admin credit adjustment failed:', error)
      return NextResponse.json({
        error: 'Não foi possível adicionar os créditos. Nenhuma alteração foi confirmada.',
      }, { status: 500 })
    }

    const adjustment = data?.[0]
    if (!adjustment) {
      return NextResponse.json({ error: 'O banco não confirmou a atualização.' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `${credits} créditos adicionados com sucesso ao usuário ${email}!`,
      saldo_anterior: adjustment.previous_credits,
      saldo_novo: adjustment.new_credits,
    })
  } catch (error: unknown) {
    console.error('Admin add-credits API Error:', error)
    return NextResponse.json({
      error: 'Erro interno no servidor ou corpo da requisição malformado',
    }, { status: 500 })
  }
}
