const SAFE_REDIRECT_ORIGIN = 'https://safe-next.invalid'

export function safeNext(value: string | null) {
  if (!value || value.length > 2048 || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) {
    return '/'
  }

  try {
    const destination = new URL(value, SAFE_REDIRECT_ORIGIN)
    if (destination.origin !== SAFE_REDIRECT_ORIGIN) return '/'
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return '/'
  }
}
