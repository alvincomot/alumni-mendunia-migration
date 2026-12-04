import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { LoaderCircle } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { PasswordInput } from '../components/ui'

type RequestKind = 'school-activation' | 'school-recovery' | 'dinas-recovery'
type MailFlow = 'school_activation' | 'school_recovery' | 'dinas_invite' | 'dinas_recovery'
type MailResponse = { message?: string; retry_at?: string; retry_after?: number; source?: string }
type LinkContext = { flow: MailFlow; identity: string; token: string }

const requestDetails: Record<RequestKind, { title: string; description: string; path: string }> = {
  'school-activation': { title: 'Minta tautan aktivasi Sekolah', description: 'Masukkan NPSN dan email sekolah untuk menerima tautan aktivasi.', path: '/api/auth/schools/activation' },
  'school-recovery': { title: 'Pulihkan kata sandi Sekolah', description: 'Masukkan NPSN sekolah. Tautan pemulihan dikirim ke email akun yang terdaftar.', path: '/api/auth/schools/recovery' },
  'dinas-recovery': { title: 'Pulihkan kata sandi Dinas', description: 'Masukkan email akun Dinas yang terdaftar.', path: '/api/auth/dinas/recovery' },
}

function retrySeconds(cause: unknown): number | null {
  if (!axios.isAxiosError(cause) || cause.response?.status !== 429) return null
  const value = cause.response.data as MailResponse | undefined
  return typeof value?.retry_after === 'number' && Number.isFinite(value.retry_after) ? Math.max(1, Math.ceil(value.retry_after)) : null
}

export function AuthRequestPage({ kind }: { kind: RequestKind }) {
  const details = requestDetails[kind]
  const isSchool = kind !== 'dinas-recovery'
  const [npsn, setNpsn] = useState(() => new URLSearchParams(window.location.search).get('npsn')?.replace(/\D/g, '').slice(0, 8) ?? '')
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [waitUntil, setWaitUntil] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const busy = useRef(false)
  const npsnRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    if (waitUntil === null) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [waitUntil])
  const remaining = waitUntil === null ? 0 : Math.max(0, Math.ceil((waitUntil - now) / 1000))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || remaining > 0) return
    if (isSchool && !/^\d{8}$/.test(npsn)) { setError('NPSN harus terdiri dari 8 digit.'); npsnRef.current?.focus(); return }
    if ((!isSchool || kind === 'school-activation') && !email.trim()) { setError('Email wajib diisi.'); emailRef.current?.focus(); return }
    busy.current = true; setPending(true); setError(''); setSuccess('')
    try {
      await api.get('/sanctum/csrf-cookie')
      const payload = isSchool ? { npsn, ...(kind === 'school-activation' ? { email: email.trim() } : {}) } : { email: email.trim() }
      const { data } = await api.post<MailResponse>(details.path, payload)
      setSuccess(data.message ?? 'Jika permintaan valid, tautan telah dikirim.')
      if (typeof data.retry_after === 'number') { setNow(Date.now()); setWaitUntil(Date.now() + Math.max(0, data.retry_after) * 1000) }
    } catch (cause) {
      const seconds = retrySeconds(cause)
      if (seconds !== null) {
        setNow(Date.now()); setWaitUntil(Date.now() + seconds * 1000)
        const source = axios.isAxiosError(cause) ? (cause.response?.data as MailResponse | undefined)?.source : undefined
        setError(source === 'school' ? 'Permintaan sekolah ini masih dalam masa tunggu.' : 'Terlalu banyak permintaan. Coba lagi nanti.')
      } else setError(errorMessage(cause, 'Permintaan belum dapat diproses. Coba lagi nanti.'))
    } finally { busy.current = false; setPending(false) }
  }
  return <main className="password-page"><section className="login-card"><div className="auth-brand-compact"><img src="/images/smk-bisa-hebat.webp" alt="SMK Bisa Hebat" width="92" height="60" /><span>Alumni Mendunia</span></div><p className="eyebrow">AKUN {isSchool ? 'SEKOLAH' : 'DINAS'}</p><h1>{details.title}</h1><p className="supporting">{details.description}</p><form onSubmit={submit} aria-busy={pending}>{isSchool && <div className="field"><label htmlFor="mail-npsn">NPSN</label><input ref={npsnRef} id="mail-npsn" inputMode="numeric" autoComplete="off" value={npsn} onChange={event => { setNpsn(event.target.value.replace(/\D/g, '').slice(0, 8)); setError('') }} maxLength={8} required disabled={pending} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'mail-error' : undefined} /></div>}{(kind === 'school-activation' || kind === 'dinas-recovery') && <div className="field"><label htmlFor="mail-email">Email</label><input ref={emailRef} id="mail-email" type="email" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setError('') }} required disabled={pending} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'mail-error' : undefined} /></div>}{error && <p className="form-error" id="mail-error" role="alert">{error}{remaining > 0 ? ` Coba lagi dalam ${remaining} detik.` : ''}</p>}{success && <p className="saved-notice" role="status">{success}</p>}<button className="primary-button full-width" type="submit" disabled={pending || remaining > 0}>{pending && <LoaderCircle size={17} className="spin" aria-hidden="true" />}{pending ? 'Memproses...' : remaining > 0 ? `Coba lagi dalam ${remaining} detik` : 'Kirim tautan'}</button></form><Link className="back-button password-exit" to="/auth/login">Kembali ke login</Link></section></main>
}

function readLink(): LinkContext | null {
  const url = new URL(window.location.href)
  const flow = url.searchParams.get('flow')
  const token = new URLSearchParams(url.hash.slice(1)).get('token') ?? url.searchParams.get('token')
  const identity = flow?.startsWith('school_') ? url.searchParams.get('npsn') : url.searchParams.get('email')
  url.search = ''
  url.hash = ''
  window.history.replaceState(window.history.state, '', url.pathname)
  if (!flow || !['school_activation', 'school_recovery', 'dinas_invite', 'dinas_recovery'].includes(flow) || !token || !identity) return null
  return { flow: flow as MailFlow, identity, token }
}

export function TokenRedeemPage() {
  const [link, setLink] = useState<LinkContext | null>(null)
  const [checked, setChecked] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const busy = useRef(false)
  const captured = useRef(false)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmationRef = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => { if (captured.current) return; captured.current = true; setLink(readLink()); setChecked(true) }, [])
  if (!checked) return <main className="loading-screen" role="status">Mempersiapkan tautan...</main>
  if (success) return <main className="password-page"><section className="login-card"><h1>Kata sandi berhasil disimpan</h1><p className="supporting">Masuk menggunakan kata sandi baru Anda.</p><div className="mt-5 flex justify-center"><Link className="primary-button" to="/auth/login">Kembali ke login</Link></div></section></main>
  if (!link) return <main className="password-page"><section className="login-card"><h1>Tautan tidak dapat diproses</h1><p className="supporting">Tautan tidak lengkap. Minta tautan baru dari halaman login.</p><Link className="primary-button" to="/auth/login">Kembali ke login</Link></section></main>
  const schoolFlow = link.flow.startsWith('school_')
  const recoveryPath = schoolFlow ? `/auth/school-recovery?npsn=${encodeURIComponent(link.identity)}` : '/auth/dinas-recovery'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || !link) return
    if (password.length < 8 || password.length > 128) { setError('Kata sandi baru harus 8 sampai 128 karakter.'); passwordRef.current?.focus(); return }
    if (password !== confirmation) { setError('Konfirmasi kata sandi tidak cocok.'); confirmationRef.current?.focus(); return }
    busy.current = true; setPending(true); setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      const body = { flow: link.flow, token: link.token, password, password_confirmation: confirmation, ...(schoolFlow ? { npsn: link.identity } : { email: link.identity }) }
      await api.post(schoolFlow ? '/api/auth/schools/redeem' : '/api/auth/dinas/redeem', body)
      setLink(null); setPassword(''); setConfirmation(''); setSuccess(true)
    } catch (cause) { setError(errorMessage(cause, 'Tautan tidak valid atau kedaluwarsa.')) }
    finally { busy.current = false; setPending(false) }
  }
  return <main className="password-page"><section className="login-card"><div className="auth-brand-compact"><img src="/images/smk-bisa-hebat.webp" alt="SMK Bisa Hebat" width="92" height="60" /><span>Alumni Mendunia</span></div><p className="eyebrow">{schoolFlow ? 'AKUN SEKOLAH' : 'AKUN DINAS'}</p><h1>Buat kata sandi baru</h1><p className="supporting">{link.flow === 'school_activation' || link.flow === 'dinas_invite' ? 'Aktifkan akun dengan membuat kata sandi.' : 'Atur ulang kata sandi akun Anda.'}</p><form onSubmit={submit} aria-busy={pending}><div className="field"><label htmlFor="new-password">Kata sandi baru</label><PasswordInput id="new-password" value={password} onChange={value => { setPassword(value); setError('') }} disabled={pending} autoComplete="new-password" inputRef={passwordRef} minLength={8} maxLength={128} required invalid={Boolean(error)} describedBy={error ? 'redeem-error' : 'redeem-hint'} /><p className="field-hint" id="redeem-hint">Gunakan 8 sampai 128 karakter.</p></div><div className="field"><label htmlFor="confirm-password">Konfirmasi kata sandi</label><PasswordInput id="confirm-password" value={confirmation} onChange={value => { setConfirmation(value); setError('') }} disabled={pending} autoComplete="new-password" inputRef={confirmationRef} minLength={8} maxLength={128} required invalid={Boolean(error)} describedBy={error ? 'redeem-error' : undefined} /></div>{error && <p className="form-error" id="redeem-error" role="alert">{error}</p>}<button className="primary-button full-width" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan kata sandi'}</button></form><Link className="back-button password-exit" to={recoveryPath}>Minta tautan baru</Link></section></main>
}
