import { MAX_PDF_BYTES, MAX_PHOTO_BYTES } from '../../shared/limits'

export interface UploadedFile {
  data: Buffer
  contentType: string
  ext: string
}

type Part = { name?: string; filename?: string; type?: string; data: Buffer }

const startsWith = (buf: Buffer, bytes: number[]) => bytes.every((b, i) => buf[i] === b)

function fileError(message: string) {
  return createError({ statusCode: 422, statusMessage: message, data: { message } })
}

/** Valida PDF pelo conteúdo real (magic bytes "%PDF-"), não pela extensão. */
export function validatePdf(part: Part | undefined, label: string): UploadedFile {
  if (!part?.data?.length) throw fileError(`${label}: arquivo obrigatório`)
  if (part.data.length > MAX_PDF_BYTES) {
    throw fileError(`${label}: máximo de ${(MAX_PDF_BYTES / 1024 / 1024).toFixed(1)} MB`)
  }
  if (!startsWith(part.data, [0x25, 0x50, 0x44, 0x46, 0x2d])) throw fileError(`${label}: envie um PDF válido`)
  return { data: part.data, contentType: 'application/pdf', ext: 'pdf' }
}

/** Valida foto 3x4 em JPEG ou WebP. */
export function validatePhoto(part: Part | undefined): UploadedFile {
  if (!part?.data?.length) throw fileError('Foto 3x4: arquivo obrigatório')
  if (part.data.length > MAX_PHOTO_BYTES) throw fileError(`Foto 3x4: máximo de ${MAX_PHOTO_BYTES / 1024} KB`)

  if (startsWith(part.data, [0xff, 0xd8, 0xff])) return { data: part.data, contentType: 'image/jpeg', ext: 'jpg' }
  const isWebp = startsWith(part.data, [0x52, 0x49, 0x46, 0x46]) && part.data.subarray(8, 12).toString() === 'WEBP'
  if (isWebp) return { data: part.data, contentType: 'image/webp', ext: 'webp' }

  throw fileError('Foto 3x4: envie JPEG ou WebP')
}
