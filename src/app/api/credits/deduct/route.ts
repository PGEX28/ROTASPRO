import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export async function POST() {
  try {
    const sessionClient = await createClient()
    const { data: { user }, error: authError } = await sessionClient.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Não autenticado.' }, { status: 401 })
    }

    // The user ID comes only from the verified session, never from request data.
    const admin = getSupabaseAdmin()
    const { error } = await admin.rpc('deduct_credit', { user_id_input: user.id })

    if (error) {
      console.error('Credit deduction failed:', error)
      const insufficientCredits = error.message?.includes('Not enough credits')
      return NextResponse.json(
        { success: false, error: insufficientCredits ? 'Créditos insuficientes.' : 'Não foi possível descontar o crédito.' },
        { status: insufficientCredits ? 409 : 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Credit deduction API error:', error)
    return NextResponse.json({ success: false, error: 'Serviço de créditos indisponível.' }, { status: 500 })
  }
}
