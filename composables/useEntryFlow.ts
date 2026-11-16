export function useEntryFlow() {
  /** CPF digitado na tela inicial (apenas em memória, nunca persistido). */
  const cpf = useState<string>('entry-cpf', () => '')
  const firstName = useState<string>('entry-first-name', () => '')
  const clear = () => {
    cpf.value = ''
    firstName.value = ''
  }
  return { cpf, firstName, clear }
}
