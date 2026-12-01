import test from 'node:test'
import assert from 'node:assert/strict'
import { errorMessage } from '../src/lib/api.ts'

function axiosError(status, message) {
  return {
    isAxiosError: true,
    response: { status, data: message === undefined ? {} : { message } },
  }
}

test('framework HTTP errors are presented in Indonesian', () => {
  assert.equal(errorMessage(axiosError(401, 'Unauthenticated.'), 'Gagal.'), 'Sesi Anda telah berakhir. Silakan masuk kembali.')
  assert.equal(errorMessage(axiosError(403, 'This action is unauthorized.'), 'Gagal.'), 'Anda tidak memiliki izin untuk melakukan tindakan ini.')
  assert.equal(errorMessage(axiosError(404, 'Not Found'), 'Gagal.'), 'Data yang diminta tidak ditemukan.')
  assert.equal(errorMessage(axiosError(419, 'CSRF token mismatch.'), 'Gagal.'), 'Sesi keamanan telah berakhir. Muat ulang halaman lalu coba kembali.')
  assert.equal(errorMessage(axiosError(429, 'Too Many Requests'), 'Gagal.'), 'Terlalu banyak permintaan. Tunggu sebentar lalu coba kembali.')
})

test('empty framework responses use an Indonesian status message', () => {
  assert.equal(errorMessage(axiosError(409), 'Gagal.'), 'Data sudah berubah. Muat ulang lalu coba kembali.')
  assert.equal(errorMessage(axiosError(422), 'Gagal.'), 'Data yang dimasukkan belum valid. Periksa kolom yang ditandai.')
})

test('specific Indonesian API messages remain intact', () => {
  assert.equal(errorMessage(axiosError(403, 'Akun sekolah tidak aktif.'), 'Gagal.'), 'Akun sekolah tidak aktif.')
  assert.equal(errorMessage(axiosError(409, 'Status sekolah sudah berubah. Muat ulang halaman.'), 'Gagal.'), 'Status sekolah sudah berubah. Muat ulang halaman.')
})
