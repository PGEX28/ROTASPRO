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
      <main className="min-h-screen bg-[#0F0D0C] px-4 py-6 font-dm-sans text-[#F5F0ED] sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-3xl">
        
        {/* Botão Voltar */}
        <div className="mb-5 animate-fade-up sm:mb-6">
          <Link 
            href="/dashboard" 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface2 border border-border text-text-muted hover:text-white hover:bg-surface transition-all group shadow-sm hover:shadow-md"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold">Voltar ao Dashboard</span>
          </Link>
        </div>

        <div className="mb-6">
          <AdminNavigation active="credits" />
        </div>

        <div className="card-base relative overflow-visible p-5 shadow-2xl animate-slide-in sm:p-8 lg:p-10">
          <div className="mb-8 flex flex-col items-start gap-5 animate-fade-up sm:mb-10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="shrink-0 rounded-2xl border border-border bg-orange-subtle p-3 shadow-[0_0_20px_var(--orange-glow)] sm:p-4">
                <ShieldCheck className="h-8 w-8 text-orange sm:h-10 sm:w-10" />
              </div>
              <div>
                <h1 className="text-2xl font-syne font-extrabold leading-tight tracking-tight sm:text-3xl">Gerenciamento de créditos</h1>
                <p className="mt-2 text-sm leading-relaxed text-text-muted sm:text-base">Adicione créditos ou ajuste o saldo de um cliente.</p>
              </div>
            </div>
            
            {/* Display de Saldo Atual */}
            {selectedUserBalance !== null && (
              <div className="flex w-full items-center gap-3 rounded-2xl border border-orange/20 bg-surface2 p-3 shadow-xl animate-pop-in sm:w-auto sm:gap-4 sm:p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange/20 bg-orange/10 text-orange sm:h-12 sm:w-12">
                  <Coins className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-text-dim font-bold">Saldo Atual</p>
                  <p className="text-xl font-syne font-black text-white sm:text-2xl">
                    {selectedUserBalance} <span className="text-sm font-medium text-orange">créditos</span>
                  </p>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleAddCredits} className="relative z-10 space-y-7 sm:space-y-8">
            <div className="space-y-3 relative">
              <label className="text-sm font-semibold text-text-muted flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4 text-orange" /> E-mail do Cliente
              </label>
              <div className="relative group">
                <input 
                  type="email" 
                  placeholder="cliente@exemplo.com"
                  className="input-base min-h-12 pr-12 py-4 text-base sm:py-5 sm:text-lg"
                  value={email}
                  onChange={handleEmailChange}
                  onFocus={() => email.length > 0 && setShowSuggestions(true)}
                  autoComplete="off"
                  required
                />
                <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-dim transition-colors group-focus-within:text-orange sm:right-5 sm:h-6 sm:w-6" />
              </div>

              {/* Sugestões de E-mail (Autocomplete) */}
              {showSuggestions && filteredUsers.length > 0 && (
                <div 
                  ref={suggestionsRef}
                  className="absolute z-50 left-0 right-0 mt-2 bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden animate-fade-up max-h-[300px] overflow-y-auto"
                >
                  {filteredUsers.map((u, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectUser(u)}
                      className="flex w-full items-center justify-between gap-3 border-b border-border-subtle px-4 py-4 text-left transition-all hover:bg-orange-subtle last:border-0 group/item sm:px-6"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-surface2 flex items-center justify-center border border-border group-hover/item:border-orange/30 transition-colors">
                          <User className="w-5 h-5 text-text-muted group-hover/item:text-orange transition-colors" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          {u.full_name && (
                            <span className="text-sm font-bold text-text truncate">
                              {u.full_name}
                            </span>
                          )}
                          <span className="text-sm text-text-muted truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-black text-orange bg-orange/10 px-2 py-1 rounded-md uppercase">
                          {u.credits || 0} CR
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 md:gap-8">
              <div className="space-y-3">
                <label className="text-sm font-semibold text-text-muted flex items-center gap-2 mb-1">
                  <PlusCircle className="w-4 h-4 text-orange" /> Adicionar Créditos
                </label>
                <input 
                  type="number" 
                  placeholder="Ex: 50"
                  className="input-base min-h-12 py-4 text-base sm:py-5 sm:text-lg"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  min="1"
                  required
                />
              </div>

              <div className="space-y-3 flex flex-col justify-end">
                <button 
                  type="submit" 
                  className="btn-primary min-h-12 py-4 text-base sm:py-5 sm:text-lg"
                  disabled={loading || resetLoading}
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <PlusCircle className="w-6 h-6" />}
                  Confirmar Recarga
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 sm:gap-4 sm:pt-4">
              <div className="flex-1 h-[1px] bg-border-subtle" />
              <span className="text-center text-[9px] font-black uppercase tracking-[0.14em] text-text-dim sm:text-[10px] sm:tracking-[0.2em]">Ou Auditoria de Saldo</span>
              <div className="flex-1 h-[1px] bg-border-subtle" />
            </div>

            {/* Ações de Perigo */}
            <div className="flex justify-stretch sm:justify-center">
              <button
                type="button"
                onClick={handleResetCredits}
                disabled={!email || loading || resetLoading}
                className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-red-500/20 px-5 py-3 text-center text-sm font-bold text-red-500 transition-all hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30 group sm:w-auto sm:px-8 sm:py-4"
              >
                {resetLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Trash2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                )}
                Zerar Saldo deste Usuário
              </button>
            </div>

            {status && (
              <div className={`flex items-start gap-3 rounded-2xl border p-4 shadow-lg sm:items-center sm:gap-4 sm:p-5 ${
                status.type === 'success' 
                  ? 'bg-green-glow border-green/30 text-green' 
                  : 'bg-red-500/10 border-red-500/20 text-red-500'
              } animate-pop-in`}>
                {status.type === 'success' ? <CheckCircle2 className="w-6 h-6 flex-shrink-0" /> : <AlertCircle className="w-6 h-6 flex-shrink-0" />}
                <p className="text-sm font-bold">{status.message}</p>
              </div>
            )}
          </form>

          <div className="mt-9 border-t border-border-subtle pt-7 sm:mt-12 sm:pt-10">
            <h3 className="mb-5 flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-text-dim sm:mb-6 sm:tracking-[0.2em]">
              <div className="w-8 h-[1px] bg-border-subtle" />
              Diretrizes Administrativas
            </h3>
            <ul className="space-y-4">
              <li className="flex gap-4 text-sm text-text-muted leading-relaxed">
                <div className="w-2 h-2 rounded-full bg-orange mt-1.5 flex-shrink-0 shadow-[0_0_8px_var(--orange)]" />
                Todas as adições manuais são registradas no log de auditoria com seu ID de admin.
              </li>
              <li className="flex gap-4 text-sm text-text-muted leading-relaxed">
                <div className="w-2 h-2 rounded-full bg-orange mt-1.5 flex-shrink-0 shadow-[0_0_8px_var(--orange)]" />
                Verifique o e-mail do cliente cuidadosamente antes de confirmar.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-start gap-3 text-[10px] font-bold uppercase tracking-[0.12em] text-text-dim animate-fade-up sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:text-[11px] sm:tracking-[0.15em]">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green animate-pulse shadow-[0_0_8px_var(--green)]" />
            Backend Protegido (Server-Side)
          </div>
          <div className="opacity-60">RotasPro v2.0 • Admin Shield</div>
        </div>
      </div>
      </main>
    </>
  )
}
