import type { Day } from '~/types/pass'
import { MAX_PDF_BYTES, MAX_PHOTO_BYTES } from '../shared/limits'

export const DAY_OPTIONS: { value: Day; short: string; long: string }[] = [
  { value: 'MON', short: 'Seg', long: 'Segunda-feira' },
  { value: 'TUE', short: 'Ter', long: 'Terça-feira' },
  { value: 'WED', short: 'Qua', long: 'Quarta-feira' },
  { value: 'THU', short: 'Qui', long: 'Quinta-feira' },
  { value: 'FRI', short: 'Sex', long: 'Sexta-feira' },
  { value: 'SAT', short: 'Sáb', long: 'Sábado' },
  { value: 'SUN', short: 'Dom', long: 'Domingo' }
]

export const onlyDigits = (v: string) => (v ?? '').replace(/\D/g, '')

export function maskCpf(v: string): string {
  const d = onlyDigits(v).slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

/** CPF parcialmente oculto para exibição na carteirinha. */
export function hideCpf(v: string): string {
  const d = onlyDigits(v)
  if (d.length !== 11) return v
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`
}

export function maskPhone(v: string): string {
  const d = onlyDigits(v).slice(0, 11)
  if (d.length <= 10) {
    return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2')
  }
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2')
}

export const firstName = (full: string) => (full ?? '').trim().split(/\s+/)[0] ?? ''

export function initials(full: string): string {
  const parts = (full ?? '').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]![0] : '')).toUpperCase()
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(iso))
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date(iso))
}

export type FileKind = 'photo' | 'pdf'

/** Validação inicial de UX. A validação definitiva (Zod + magic bytes) é do servidor. */
export function validateFile(file: File, kind: FileKind): string | null {
  if (kind === 'photo') {
    if (!['image/jpeg', 'image/webp'].includes(file.type)) return 'Envie uma imagem JPEG ou WebP.'
    if (file.size > MAX_PHOTO_BYTES) return `A foto deve ter no máximo ${MAX_PHOTO_BYTES / 1024} KB.`
    return null
  }
  if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) return 'Envie um arquivo PDF.'
  if (file.size > MAX_PDF_BYTES) return `O PDF deve ter no máximo ${(MAX_PDF_BYTES / 1024 / 1024).toFixed(1)} MB.`
  return null
}

export function readableSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}
