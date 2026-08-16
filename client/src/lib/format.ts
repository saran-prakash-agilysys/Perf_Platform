export function formatCurrency(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value)
}

export function truncate(str: string, max = 60): string {
  return str.length <= max ? str : `${str.slice(0, max)}…`
}
