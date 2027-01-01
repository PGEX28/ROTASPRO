import { SUBSCRIPTION_DURATION_MONTHS } from '@/lib/plans'

export type PaidSubscriptionPayment = {
  id: string
  created_at: string
  amount_paid?: number | string
}

export type SubscriptionPeriod = {
  id: string
  paidAt: string
  startsAt: string
  expiresAt: string
  amountPaid: number
}

export function addSubscriptionMonths(value: Date, months = SUBSCRIPTION_DURATION_MONTHS): Date {
  const year = value.getUTCFullYear()
  const month = value.getUTCMonth() + months
  const day = value.getUTCDate()
  const targetLastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

  return new Date(Date.UTC(
    year,
    month,
    Math.min(day, targetLastDay),
    value.getUTCHours(),
    value.getUTCMinutes(),
    value.getUTCSeconds(),
    value.getUTCMilliseconds(),
  ))
}

// Early renewals extend the current period instead of discarding already-paid days.
export function buildSubscriptionPeriods(payments: PaidSubscriptionPayment[]): SubscriptionPeriod[] {
  const ordered = [...payments].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  let previousEnd: Date | null = null

  return ordered.map((payment) => {
    const paidAt = new Date(payment.created_at)
    const startsAt = previousEnd && previousEnd.getTime() > paidAt.getTime() ? previousEnd : paidAt
    const expiresAt = addSubscriptionMonths(startsAt)
    previousEnd = expiresAt

    return {
      id: payment.id,
      paidAt: paidAt.toISOString(),
      startsAt: startsAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      amountPaid: Number(payment.amount_paid || 0),
    }
  })
}
