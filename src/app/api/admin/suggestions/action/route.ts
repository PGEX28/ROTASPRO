import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    const id = body?.id
    const action = body?.action

    if (typeof id !== 'string' || !UUID_PATTERN.test(id) ||
        !['APPROVE', 'REJECT'].includes(action)) {
      return NextResponse.json({ error: 'Ação inválida!' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.rpc('resolve_address_suggestion', {
      p_suggestion_id: id,
      p_action: action,
      p_admin_id: null,
    })

    if (error) {
      console.error('Atomic admin suggestion action failed:', error)
      return NextResponse.json({ error: 'Não foi possível concluir a ação.' }, { status: 500 })
    }

    if (data === 'not_found') {
      return NextResponse.json({ error: 'Sugestão não encontrada' }, { status: 404 })
    }

    if (data === 'already_resolved') {
      return NextResponse.json({ error: 'Esta sugestão já foi resolvida.' }, { status: 409 })
    }

    if (data !== 'approved' && data !== 'rejected') {
      return NextResponse.json({ error: 'O banco não confirmou a ação.' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      newStatus: data === 'approved' ? 'APPROVED' : 'REJECTED',
    })
  } catch (err: unknown) {
    console.error('Admin Suggestion Action Error:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
