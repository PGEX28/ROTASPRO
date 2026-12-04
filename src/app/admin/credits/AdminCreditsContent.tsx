'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Navbar from '@/components/ui/Navbar'
import AdminNavigation from '@/components/admin/AdminNavigation'
import { addCreditsManualAction, fetchAllUsersAction, resetCreditsAction } from './actions'
import { PlusCircle, Search, ShieldCheck, Mail, Loader2, CheckCircle2, AlertCircle, User, Trash2, Coins, ArrowLeft } from 'lucide-react'

export default function AdminCreditsContent() {
  const [email, setEmail] = useState('')
  const [credits, setCredits] = useState('10')
  const [selectedUserBalance, setSelectedUserBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  
  // Estados para o Autocomplete
  const [allUsers, setAllUsers] = useState<{email: string, full_name?: string, credits?: number}[]>([])
  const [filteredUsers, setFilteredUsers] = useState<{email: string, full_name?: string, credits?: number}[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  const loadUsers = async () => {
    const result = await fetchAllUsersAction()
    if (result.success && result.users) {
      setAllUsers(result.users)
    }
  }

  useEffect(() => {
    loadUsers()

    // Fechar sugestões ao clicar fora
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setEmail(value)
    setSelectedUserBalance(null)
    
    if (value.length > 0) {
      const filtered = allUsers.filter(u => 
        u.email.toLowerCase().includes(value.toLowerCase()) || 
        (u.full_name && u.full_name.toLowerCase().includes(value.toLowerCase()))
      ).slice(0, 5)
      setFilteredUsers(filtered)
      setShowSuggestions(true)
    } else {
      setShowSuggestions(false)
    }
  }

  const selectUser = (u: { email: string, credits?: number }) => {
    setEmail(u.email)
    setSelectedUserBalance(u.credits ?? 0)
    setShowSuggestions(false)
  }

  const handleAddCredits = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    setShowSuggestions(false)

    const amount = parseInt(credits)
    if (isNaN(amount) || amount <= 0) {
      setStatus({ type: 'error', message: 'Quantidade de créditos inválida.' })
      setLoading(false)
      return
    }

    const result = await addCreditsManualAction(email, amount)

    if (result.success) {
      setStatus({ type: 'success', message: result.message! })
      setEmail('')
      setCredits('10')
      setSelectedUserBalance(null)
      loadUsers() // Recarregar lista
    } else {
      setStatus({ type: 'error', message: result.error || 'Erro ao adicionar créditos.' })
    }

    setLoading(false)
  }

  const handleResetCredits = async () => {
    if (!email) return
    if (!window.confirm(`TEM CERTEZA? Isso vai ZERAR todos os créditos do usuário ${email}. Esta ação não pode ser desfeita.`)) {
      return
    }

    setResetLoading(true)
    setStatus(null)

    const result = await resetCreditsAction(email)

    if (result.success) {
      setStatus({ type: 'success', message: result.message! })
      setSelectedUserBalance(0)
      loadUsers()
    } else {
      setStatus({ type: 'error', message: result.error || 'Erro ao zerar créditos.' })
    }
    setResetLoading(false)
  }

  return (
    <>
      <Navbar />
      <main className="flex min-h-screen w-full flex-col items-center bg-[#0F0D0C] px-4 py-6 font-dm-sans text-[#F5F0ED] sm:px-6 sm:py-9">
        <div className="mx-auto w-full max-w-4xl self-center">
          <div className="mb-0 flex flex-col gap-5 sm:gap-6">
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 w-fit items-center gap-2 rounded-xl border border-border bg-surface/70 px-3.5 py-2 text-sm font-semibold text-text-muted shadow-sm transition hover:border-orange/30 hover:bg-surface hover:text-text"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar ao Dashboard
            </Link>

            <div className="rounded-3xl border border-border bg-surface/70 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.16)] sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div className="max-w-2xl">
                  <p className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-orange sm:text-xs">
                    <span className="h-px w-6 bg-orange" />
                    Painel administrativo
                  </p>
                  <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                    Gestão de <span className="text-orange">créditos</span>
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">
                    Consulte o saldo de um cliente e faça ajustes manuais com registro de auditoria.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-orange/20 bg-orange/5 px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-orange">
                  <ShieldCheck className="h-4 w-4" />
                  Acesso restrito
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 mb-10 sm:mt-8 sm:mb-12">
            <AdminNavigation active="credits" />
          </div>

          <div className="flex flex-col gap-8 sm:gap-10">
          <section className="relative overflow-visible rounded-3xl border border-border bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-orange/80 to-transparent" />

            <div className="border-b border-border-subtle px-5 py-5 sm:px-8 sm:py-7">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-orange/20 bg-orange/10 text-orange sm:h-12 sm:w-12">
                  <Coins className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-white sm:text-xl">Adicionar créditos</h2>
                  <p className="mt-1 text-sm leading-relaxed text-text-muted">
                    Localize a conta, informe a quantidade e confirme a operação.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-5 sm:space-y-7 sm:p-8">
              {selectedUserBalance !== null && (
                <div className="relative overflow-hidden rounded-2xl border border-orange/20 bg-gradient-to-br from-orange/10 via-surface2 to-surface2 p-4 sm:p-5">
                  <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-orange/10 blur-3xl" />
                  <div className="relative flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange/10 text-orange">
                        <User className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">Saldo do cliente selecionado</p>
                        <p className="mt-1 truncate text-xs text-text-dim">{email}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">{selectedUserBalance}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-orange">créditos</p>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleAddCredits} className="space-y-6">
                <div className="relative space-y-2.5" ref={suggestionsRef}>
                  <label className="flex items-center gap-2 text-sm font-bold text-text">
                    <Mail className="h-4 w-4 text-orange" />
                    E-mail do cliente
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="cliente@exemplo.com"
                      className="input-base min-h-12 rounded-xl border-border bg-bg2 py-3.5 pl-4 pr-11 text-base focus:border-orange sm:text-sm"
                      value={email}
                      onChange={handleEmailChange}
                      onFocus={() => email.length > 0 && setShowSuggestions(true)}
                      autoComplete="off"
                      required
                    />
                    <Search className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-dim" />
                  </div>

                  {showSuggestions && filteredUsers.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl">
                      {filteredUsers.map((u, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => selectUser(u)}
                          className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 text-left transition hover:bg-orange-subtle last:border-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface2 text-text-muted">
                              <User className="h-4 w-4" />
                            </div>
                            <div className="flex min-w-0 flex-col">
                              {u.full_name && <span className="truncate text-sm font-bold text-text">{u.full_name}</span>}
                              <span className="truncate text-xs text-text-muted">{u.email}</span>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-orange/10 px-2.5 py-1.5 text-[10px] font-black text-orange">
                            {u.credits || 0} CR
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-end sm:gap-4">
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-sm font-bold text-text">
                      <PlusCircle className="h-4 w-4 text-orange" />
                      Quantidade de créditos
                    </label>
                    <input
                      type="number"
                      placeholder="Ex.: 50"
                      className="input-base min-h-12 rounded-xl border-border bg-bg2 py-3.5 text-base focus:border-orange sm:text-sm"
                      value={credits}
                      onChange={(e) => setCredits(e.target.value)}
                      min="1"
                      required
                    />
                    <p className="text-xs text-text-dim">Informe um número inteiro maior que zero.</p>
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-orange px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(255,92,26,0.18)] transition hover:bg-orange-light hover:shadow-[0_10px_30px_rgba(255,92,26,0.25)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={loading || resetLoading}
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlusCircle className="h-5 w-5" />}
                    {loading ? 'Processando recarga...' : 'Confirmar recarga'}
                  </button>
                </div>

                {status && (
                  <div className={`flex items-start gap-3 rounded-2xl border p-4 ${status.type === 'success' ? 'border-green/30 bg-green-glow text-green' : 'border-red-500/20 bg-red-500/10 text-red-400'} animate-pop-in`}>
                    {status.type === 'success' ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                    <p className="text-sm font-semibold leading-relaxed">{status.message}</p>
                  </div>
                )}
              </form>
            </div>
          </section>

          <section className="rounded-3xl border border-red-500/25 bg-gradient-to-br from-red-500/[0.07] to-red-500/[0.025] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.18)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-400">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-red-300">Ação de risco: zerar saldo</h3>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-text-muted">
                  Remove todos os créditos da conta informada. Use somente após conferir cuidadosamente o cliente.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetCredits}
              disabled={!email || loading || resetLoading}
              className="mt-4 flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30 sm:mt-0 sm:w-auto"
            >
              {resetLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {resetLoading ? 'Zerando...' : 'Zerar saldo'}
            </button>
          </section>

          <section className="rounded-3xl border border-border bg-surface/70 p-6 shadow-[0_18px_50px_rgba(0,0,0,0.16)] sm:p-8">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-orange" />
              <h3 className="text-xs font-black uppercase tracking-[0.16em] text-text-muted">Diretrizes administrativas</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                <p className="text-xs leading-relaxed text-text-muted">Toda adição manual é registrada no log de auditoria com o ID do administrador.</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                <p className="text-xs leading-relaxed text-text-muted">Confira o e-mail do cliente antes de confirmar qualquer alteração de saldo.</p>
              </div>
            </div>
          </section>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-border-subtle pt-6 pb-4 text-[10px] font-bold uppercase tracking-[0.12em] text-text-dim sm:flex-row sm:items-center sm:justify-between sm:tracking-[0.16em]">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-green shadow-[0_0_8px_var(--green)]" />
              Operações protegidas no servidor
            </span>
            <span className="opacity-60">RotasPro • Administração</span>
          </div>
        </div>
      </main>
    </>
  )
}
