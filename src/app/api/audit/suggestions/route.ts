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

function calculateConfidence(occurrences: number, avgDistanceKm: number, streetMismatchCount: number): number {
  let score = 50
  score += Math.min(occurrences * 5, 25)

  if (avgDistanceKm <= 0.2) score += 15
  else if (avgDistanceKm > 2.0) score -= 20

  if (streetMismatchCount > 0) score -= Math.min(streetMismatchCount * 10, 30)

  return Math.max(10, Math.min(score, 100))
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

    const addressHashesForSearch = issues.map(issue =>
      Buffer.from(`${issue.raw_address}_${issue.city || ''}`.toLowerCase().trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')).toString('base64')
    )

    const { data: blacklistedItems, error: blacklistError } = await supabase
      .from('address_corrections')
      .select('normalized_address')
      .in('normalized_address', addressHashesForSearch)
      .eq('blacklisted', true)

    if (blacklistError) throw blacklistError

    const blacklistedSet = new Set(blacklistedItems?.map(item => item.normalized_address) || [])
    let updatedCount = 0
    let autoApprovedCountThisRun = 0

    for (const issue of issues) {
      const normalized = `${issue.raw_address}_${issue.city || ''}`.toLowerCase().trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
      const addressHash = Buffer.from(normalized).toString('base64')

      const { data: existing, error: existingError } = await supabase
        .from('address_suggestions')
        .select('*')
        .eq('normalized_address', addressHash)
        .maybeSingle()

      if (existingError) throw existingError

      if (existing) {
        if (existing.status !== 'PENDING') continue

        const occurrences = existing.occurrences + 1
        const totalOldDistance = existing.avg_distance_km * existing.occurrences
        const newAverageDistance = Math.round(((totalOldDistance + issue.distance_km) / occurrences) * 1000) / 1000
        const streetMatchCount = existing.street_match_count + (issue.match_reason === 'MATCH_STREET_ONLY' ? 1 : 0)
        const numberMismatchCount = existing.number_mismatch_count + (issue.match_reason === 'NUMBER_MISMATCH' ? 1 : 0)
        const streetMismatchCount = existing.street_mismatch_count + (issue.match_reason === 'STREET_MISMATCH' ? 1 : 0)
        const confidence = calculateConfidence(occurrences, newAverageDistance, streetMismatchCount)
        const isBlacklisted = blacklistedSet.has(addressHash)

        const updatedSuggestion = {
          id: existing.id,
          normalized_address: addressHash,
          status: 'PENDING',
          occurrences,
          avg_distance_km: newAverageDistance,
          confidence_score: confidence,
          last_google_lat: issue.google_lat,
          last_google_lng: issue.google_lng,
          location_type: issue.location_type || 'UNKNOWN',
        }

        const { error: updateError } = await supabase
          .from('address_suggestions')
          .update({
            occurrences,
            avg_distance_km: newAverageDistance,
            street_match_count: streetMatchCount,
            number_mismatch_count: numberMismatchCount,
            street_mismatch_count: streetMismatchCount,
            last_google_lat: issue.google_lat,
            last_google_lng: issue.google_lng,
            last_shopee_lat: issue.shopee_lat,
            last_shopee_lng: issue.shopee_lng,
            confidence_score: confidence,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .eq('status', 'PENDING')

        if (updateError) throw updateError

        if (config.auto_learning_enabled &&
            autoApprovedCountThisRun < 20 &&
            shouldAutoApprove(updatedSuggestion, config, isBlacklisted)) {
          const approved = await autoApproveSuggestion(updatedSuggestion, supabase)
          if (approved) autoApprovedCountThisRun++
        }

        updatedCount++
      } else {
        const streetMatchCount = issue.match_reason === 'MATCH_STREET_ONLY' ? 1 : 0
        const numberMismatchCount = issue.match_reason === 'NUMBER_MISMATCH' ? 1 : 0
        const streetMismatchCount = issue.match_reason === 'STREET_MISMATCH' ? 1 : 0
        const confidence = calculateConfidence(1, issue.distance_km, streetMismatchCount)
        const isBlacklisted = blacklistedSet.has(addressHash)

        const { data: newSuggestion, error: insertError } = await supabase
          .from('address_suggestions')
          .insert({
            normalized_address: addressHash,
            occurrences: 1,
            avg_distance_km: issue.distance_km,
            street_match_count: streetMatchCount,
            number_mismatch_count: numberMismatchCount,
            street_mismatch_count: streetMismatchCount,
            last_google_lat: issue.google_lat,
            last_google_lng: issue.google_lng,
            last_shopee_lat: issue.shopee_lat,
            last_shopee_lng: issue.shopee_lng,
            confidence_score: confidence,
            status: 'PENDING',
          })
          .select()
          .single()

        if (insertError) throw insertError
        if (!newSuggestion) throw new Error('Banco não retornou a sugestão criada')

        if (config.auto_learning_enabled &&
            autoApprovedCountThisRun < 20) {
          const evalSuggestion = {
            ...newSuggestion,
            location_type: issue.location_type || 'UNKNOWN',
          }
          if (shouldAutoApprove(evalSuggestion, config, isBlacklisted)) {
            const approved = await autoApproveSuggestion(evalSuggestion, supabase)
            if (approved) autoApprovedCountThisRun++
          }
        }

        updatedCount++
      }
    }

    return NextResponse.json({ success: true, updatedCount, autoApprovedCount: autoApprovedCountThisRun })
  } catch (err: unknown) {
    console.error('API Audit Suggestions Error:', err)
    return NextResponse.json({ error: 'Erro ao registrar sugestões de auditoria' }, { status: 500 })
  }
}
