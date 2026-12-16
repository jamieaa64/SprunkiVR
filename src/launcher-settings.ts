// Only the Dev keypad posts digits. Neither the maths answer nor a Dev PIN is
// recorded in a profile, URL, analytics event or Simon Says session.
export async function devRequest(data: { pin: string } | { logout: true }) {
  try {
    const result = await fetch('/api/dev-tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (result.status === 204) return ''
    if (result.status === 401) return 'Incorrect code. Try again.'
    if (result.status === 429) return 'Too many tries. Wait a minute.'
  } catch {
    /* No server on a standalone or offline build. */
  }
  return 'Cheat tools are unavailable on this server.'
}

export const requiresPhase = (id: string) => id === 'blaster' || id === 'hop'
export const warning = 'This game contains gore that may be unsuitable for children.'
export const requestPermission = 'Ask a grown-up to solve the sum, then turn on Phase 2.'
