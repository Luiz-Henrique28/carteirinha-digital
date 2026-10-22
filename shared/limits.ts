/**
 * Limites de upload. A Vercel recusa corpos acima de ~4,5 MB e o cadastro
 * envia 3 PDFs + foto numa única chamada multipart.
 * 3 × 1,2 MB + 300 KB ≈ 3,9 MB.
 */
export const MAX_PDF_BYTES = 1.2 * 1024 * 1024
export const MAX_PHOTO_BYTES = 300 * 1024

export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
export type Day = (typeof DAYS)[number]

export const DOC_FIELDS = ['id_doc_path', 'residence_doc_path', 'enrollment_doc_path'] as const
export type DocField = (typeof DOC_FIELDS)[number]
