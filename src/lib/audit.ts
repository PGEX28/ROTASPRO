import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let auditClient: SupabaseClient | null = null

function getAuditClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  // Keep imports/builds independent from runtime secrets. Missing configuration
  // should skip the best-effort security log, not crash Next.js page collection.
  if (!supabaseUrl || !serviceRoleKey) return null

  if (!auditClient) {
    auditClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }

  return auditClient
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
    if (!supabase) {
      console.warn('Security audit event was not persisted: server Supabase configuration is unavailable.')
      return
    }

    await supabase.from('security_audit_logs').insert([
      {
        ...params,
        created_at: new Date().toISOString()
      }
    ])
  } catch (err) {
    console.error('Failed to log security event:', err)
  }
}
