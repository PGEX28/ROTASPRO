import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { getAutoLearningConfig, shouldAutoApprove, autoApproveSuggestion } from '@/lib/auto-learning'
import { isAdmin } from '@/lib/supabase-server'

type AuditIssue = {
  raw_address: string
  city?: string
  match_reason: 'MATCH_STREET_ONLY' | 'NUMBER_MISMATCH' | 'STREET_MISMATCH'
  distance_km: number
  google_lat: number
  google_lng: number
  shopee_lat: number
  shopee_lng: number
  location_type?: string
}

function isCoordinate(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isValidIssue(value: unknown): value is AuditIssue {
  if (!value || typeof value !== 'object') return false
  const issue = value as Record<string, unknown>

  return typeof issue.raw_address === 'string' &&
    issue.raw_address.trim().length > 0 &&
    issue.raw_address.length <= 500 &&
    (issue.city === undefined || (typeof issue.city === 'string' && issue.city.length <= 200)) &&
    ['MATCH_STREET_ONLY', 'NUMBER_MISMATCH', 'STREET_MISMATCH'].includes(String(issue.match_reason)) &&
    typeof issue.distance_km === 'number' &&
    Number.isFinite(issue.distance_km) &&
    issue.distance_km >= 0 &&
    issue.distance_km <= 1000 &&
    isCoordinate(issue.google_lat, -90, 90) &&
    isCoordinate(issue.google_lng, -180, 180) &&
    isCoordinate(issue.shopee_lat, -90, 90) &&
    isCoordinate(issue.shopee_lng, -180, 180) &&
    (issue.location_type === undefined || (typeof issue.location_type === 'string' && issue.location_type.length <= 80))
}

function getAddressHash(issue: AuditIssue): string {
  const normalized = \`\${issue.raw_address}_\${issue.city || ''}\`
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  return Buffer.from(normalized).toString('base64')
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    if (!body || !Array.isArray(body.issues) || body.issues.length === 0 || body.issues.length > 500) {
      return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })
    }

    if (!body.issues.every(isValidIssue)) {
      return NextResponse.json({ error: 'Uma ou mais ocorrências possuem dados inválidos' }, { status: 400 })
    }

    const issues = body.issues as AuditIssue[]
    const supabase = getSupabaseAdmin()
    const config = await getAutoLearningConfig(supabase)
    const addressHashes = [...new Set(issues.map(getAddressHash))]

    const { data: blacklistedItems, error: blacklistError } = await supabase
      .from('address_corrections')
      .select('normalized_address')
      .in('normalized_address', addressHashes)
      .eq('blacklisted', true)

    if (blacklistError) throw blacklistError

    const blacklistedSet = new Set(blacklistedItems?.map(item => item.normalized_address) || [])
    let updatedCount = 0
    let autoApprovedCountThisRun = 0

    for (const issue of issues) {
      const addressHash = getAddressHash(issue)
      const { data: rows, error: recordError } = await supabase.rpc('record_address_suggestion', {
        p_normalized_address: addressHash,
        p_match_reason: issue.match_reason,
        p_distance_km: issue.distance_km,
        p_google_lat: issue.google_lat,
        p_google_lng: issue.google_lng,
        p_shopee_lat: issue.shopee_lat,
        p_shopee_lng: issue.shopee_lng,
      })

      if (recordError) throw recordError

      // No row means the suggestion was resolved concurrently; do not reopen it.
      const suggestion = rows?.[0]
      if (!suggestion) continue

      const evaluatedSuggestion = {
        ...suggestion,
        location_type: issue.location_type || 'UNKNOWN',
      }

      if (config.auto_learning_enabled &&
          autoApprovedCountThisRun < 20 &&
          shouldAutoApprove(evaluatedSuggestion, config, blacklistedSet.has(addressHash))) {
        const approved = await autoApproveSuggestion(evaluatedSuggestion, supabase)
        if (approved) autoApprovedCountThisRun++
      }

      updatedCount++
    }

    return NextResponse.json({
      success: true,
      updatedCount,
      autoApprovedCount: autoApprovedCountThisRun,
    })
  } catch (err: unknown) {
    console.error('API Audit Suggestions Error:', err)
    return NextResponse.json({ error: 'Erro ao registrar sugestões de auditoria' }, { status: 500 })
  }
}
