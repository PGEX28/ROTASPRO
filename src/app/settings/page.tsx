'use client'

import { useEffect } from 'react'

export default function SettingsPage() {
  useEffect(() => {
    window.location.replace('/dashboard')
  }, [])

  return <main className="min-h-screen" aria-live="polite" />
}
