export function formatDateTime(value: string, timeZone?: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Date to be announced'
  }

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).format(date)
}

export function formatDate(value: string, timeZone?: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Date to be announced'
  }

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  }).format(date)
}

export function formatAmount(value: string | number, currency?: string) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) {
    return 'Price unavailable'
  }

  const options = currency
    ? {
        style: 'currency' as const,
        currency,
        maximumFractionDigits: 2,
      }
    : { maximumFractionDigits: 2 }

  return new Intl.NumberFormat(undefined, options).format(amount)
}

export function formatCount(value: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value)
}
