/** Remove máscara e valida CPF (dígitos verificadores). */
export function normalizeCpf(input: string): string {
  return (input ?? '').replace(/\D/g, '')
}

export function isValidCpf(input: string): boolean {
  const cpf = normalizeCpf(input)
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
  const calc = (len: number) => {
    let sum = 0
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i)
    const r = (sum * 10) % 11
    return r === 10 ? 0 : r
  }
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10])
}

/** Supabase Auth exige e-mail; derivamos um interno a partir do CPF. */
export function cpfToEmail(cpf: string): string {
  return `${normalizeCpf(cpf)}@carteirinha.local`
}
