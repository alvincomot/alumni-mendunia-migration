import axios from 'axios'

export type Role = 'petugas_sekolah' | 'admin_dinas' | 'viewer_dinas'
export type User = { id: string; full_name: string; role: Role; school_id?: string | null; school_name?: string | null; must_change_password: boolean }
export type School = { npsn: string; name: string; status: 'UNCLAIMED' | 'PENDING_ACTIVATION' | 'ACTIVE' | 'SUSPENDED' }

export const api = axios.create({
  baseURL: import.meta.env?.VITE_API_ORIGIN || undefined,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
  timeout: 15000,
})

const defaultHttpErrors: Record<number, string> = {
  400: 'Permintaan tidak valid. Periksa data lalu coba kembali.',
  401: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
  404: 'Data yang diminta tidak ditemukan.',
  405: 'Tindakan ini tidak tersedia.',
  408: 'Permintaan membutuhkan waktu terlalu lama. Coba kembali.',
  409: 'Data sudah berubah. Muat ulang lalu coba kembali.',
  413: 'Data yang dikirim terlalu besar.',
  415: 'Format data tidak didukung.',
  419: 'Sesi keamanan telah berakhir. Muat ulang halaman lalu coba kembali.',
  422: 'Data yang dimasukkan belum valid. Periksa kolom yang ditandai.',
  429: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba kembali.',
}

const frameworkDefaultMessages = new Set([
  'bad request',
  'conflict',
  'csrf token mismatch.',
  'forbidden',
  'method not allowed',
  'not found',
  'page expired',
  'request entity too large',
  'server error',
  'the given data was invalid.',
  'this action is unauthorized.',
  'too many attempts.',
  'too many requests',
  'unauthenticated.',
  'unauthorized',
  'unprocessable content',
  'unprocessable entity',
  'unsupported media type',
])

export function errorMessage(cause: unknown, fallback: string): string {
  if (!axios.isAxiosError(cause)) return fallback
  if (!cause.response) return 'Layanan belum dapat dihubungi. Periksa koneksi dan coba kembali.'
  if (cause.response.status >= 500) return fallback
  const message = cause.response?.data?.message
  const normalizedMessage = typeof message === 'string' ? message.trim() : ''
  const localizedDefault = defaultHttpErrors[cause.response.status]
  if (localizedDefault && (!normalizedMessage || frameworkDefaultMessages.has(normalizedMessage.toLowerCase()))) {
    return localizedDefault
  }
  if (normalizedMessage.length > 0 && normalizedMessage.length < 300) return normalizedMessage
  return fallback
}
