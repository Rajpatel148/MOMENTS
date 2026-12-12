export function formatDateTime(value: string) {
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
  }).format(date)
}

export function formatAmount(value: string | number) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) {
    return 'Price unavailable'
  }

  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(amount)
}
