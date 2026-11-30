/** Aceita somente caminhos internos seguros (ex: /presenca/123), bloqueando URLs externas. */
export function safeInternalRedirect(target: unknown): string | null {
  if (typeof target !== 'string') return null
  const trimmed = target.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null
  if (/[\x00-\x1f]/.test(trimmed) || trimmed.includes('://')) return null
  return trimmed
}

export function useEntryFlow() {
  /** CPF digitado na tela inicial (apenas em memória, nunca persistido). */
  const cpf = useState<string>('entry-cpf', () => '')
  const firstName = useState<string>('entry-first-name', () => '')
  const redirectTo = useState<string>('entry-redirect', () => '')
  const clear = () => {
    cpf.value = ''
    firstName.value = ''
    redirectTo.value = ''
  }
  return { cpf, firstName, redirectTo, clear }
}
