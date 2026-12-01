import { NextResponse } from 'next/server'

// Client-side correction telemetry is not authoritative. Keep this endpoint
// disabled until usage and risk can be derived from server-verified processing.
export async function POST() {
  return NextResponse.json(
    { ok: false, error: 'Registro de uso temporariamente indisponível.' },
    { status: 503 }
  )
}
