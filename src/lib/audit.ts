import { createClient } from '@supabase/supabase-js'

function getAuditClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Supabase admin configuration is missing for security audit logging')
    return null
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function logSecurityEvent(params: {
  event_type: string
  user_id?: string
  actor_id?: string
  metadata?: any
  severity?: 'info' | 'warning' | 'critical'
}) {
  try {
    const supabase = getAuditClient()
    if (!supabase) return

    const { error } = await supabase.from('security_audit_logs').insert([
      {
        ...params,
        created_at: new Date().toISOString()
      }
    ])

    if (error) {
      console.error('Failed to log security event:', error)
    }
  } catch (err) {
    console.error('Failed to log security event:', err)
  }
}
