'use server'

import { createClient } from '@/lib/supabase-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('Não autenticado')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (profileError || !profile?.is_admin) {
    throw new Error('Acesso negado')
  }

  return user
}

export async function fetchAllUsersAction() {
  try {
    await requireAdmin()

    const adminSupabase = getSupabaseAdmin()
    const { data: users, error } = await adminSupabase
      .from('profiles')
      .select('email, full_name, credits')
      .order('email', { ascending: true })

    if (error) throw error

    return { success: true, users: users || [] }
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Falha ao carregar usuários',
    }
  }
}

export async function addCreditsManualAction(targetEmail: string, amount: number) {
  try {
    const currentUser = await requireAdmin()

    if (typeof targetEmail !== 'string' || !targetEmail.trim()) {
      throw new Error('E-mail do usuário inválido.')
    }

    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 2147483647) {
      throw new Error('A quantidade de créditos deve ser um inteiro positivo válido.')
    }

    const adminSupabase = getSupabaseAdmin()
    const { data, error } = await adminSupabase.rpc('admin_adjust_credits', {
      p_admin_id: currentUser.id,
      p_target_email: targetEmail.trim(),
      p_action: 'manual_credit_add',
      p_amount: amount,
      p_auth_method: 'SESSION',
    })

    if (error) {
      console.error('Atomic admin credit addition failed:', error)
      throw new Error('Não foi possível adicionar os créditos. Nenhuma alteração foi confirmada.')
    }

    if (!data?.[0]) {
      throw new Error('O banco não confirmou a atualização dos créditos.')
    }

    revalidatePath('/admin/credits')
    return {
      success: true,
      message: `${amount} créditos adicionados ao usuário ${targetEmail.trim()}`,
    }
  } catch (error: unknown) {
    console.error('Admin Credit Action Error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao adicionar créditos',
    }
  }
}

export async function resetCreditsAction(targetEmail: string) {
  try {
    const currentUser = await requireAdmin()

    if (typeof targetEmail !== 'string' || !targetEmail.trim()) {
      throw new Error('E-mail do usuário inválido.')
    }

    const adminSupabase = getSupabaseAdmin()
    const { data, error } = await adminSupabase.rpc('admin_adjust_credits', {
      p_admin_id: currentUser.id,
      p_target_email: targetEmail.trim(),
      p_action: 'manual_credit_reset',
      p_amount: 0,
      p_auth_method: 'SESSION',
    })

    if (error) {
      console.error('Atomic admin credit reset failed:', error)
      throw new Error('Não foi possível zerar os créditos. Nenhuma alteração foi confirmada.')
    }

    if (!data?.[0]) {
      throw new Error('O banco não confirmou a zeragem dos créditos.')
    }

    revalidatePath('/admin/credits')
    return {
      success: true,
      message: `Créditos do usuário ${targetEmail.trim()} foram zerados.`,
    }
  } catch (error: unknown) {
    console.error('Admin Reset Action Error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao zerar créditos',
    }
  }
}
