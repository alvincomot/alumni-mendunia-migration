import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Users } from 'lucide-react'
import axios from 'axios'
import { DataSkeleton, FormField, MobileRecord, MobileRecordList, Modal, PageHeader, RequestState, StatusBadge } from '../components/ui'
import { api, errorMessage, type Role, type User } from '../lib/api'

type ManagedUser = { user_id: string; full_name: string; email: string; role: Role; school_id: string | null; school_name: string | null; is_active: boolean | number; email_verified_at: string | null }
type UserPage = { data: ManagedUser[]; current_page: number; last_page: number; total: number }
const roles: Record<Role, string> = { admin_dinas: 'Admin Dinas', viewer_dinas: 'Viewer Dinas', petugas_sekolah: 'Petugas Sekolah' }
function validation(cause: unknown): Record<string, string> {
  if (!axios.isAxiosError(cause) || cause.response?.status !== 422) return {}
  const fields = cause.response.data?.errors as Record<string, string[]> | undefined
  return fields ? Object.fromEntries(Object.entries(fields).map(([key, values]) => [key, values[0]])) : {}
}

export function UsersPage() {
  const user = useOutletContext<User>()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const q = params.get('q') ?? ''
  const role = params.get('role') ?? ''
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; data: UserPage | null; error: string }>({ key: '', data: null, error: '' })
  const [editing, setEditing] = useState<ManagedUser | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const inviteTrigger = useRef<HTMLButtonElement>(null)
  const editTrigger = useRef<HTMLButtonElement>(null)
  const key = `${page}:${q}:${role}:${revision}`
  const loading = result.key !== key
  useEffect(() => {
    if (user.role !== 'admin_dinas') return
    const controller = new AbortController()
    api.get<UserPage>('/api/users', { params: { page, ...(q ? { q } : {}), ...(role ? { role } : {}) }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ key, data, error: '' }) })
      .catch(cause => { if (!controller.signal.aborted) setResult({ key, data: null, error: errorMessage(cause, 'Data pengguna belum dapat dimuat.') }) })
    return () => controller.abort()
  }, [key, page, q, role, user.role])
  if (user.role !== 'admin_dinas') return <RequestState kind="permission" title="Akses ditolak" message="Manajemen pengguna hanya tersedia untuk Admin Dinas." />
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const nextQ = String(fields.get('q') ?? '').trim()
    const nextRole = String(fields.get('role') ?? '')
    setParams({ ...(nextQ ? { q: nextQ } : {}), ...(nextRole ? { role: nextRole } : {}) })
    setFiltersOpen(false)
  }
  function go(next: number) { setParams({ ...(q ? { q } : {}), ...(role ? { role } : {}), page: String(next) }) }
  const edit = (record: ManagedUser, trigger: HTMLButtonElement) => { editTrigger.current = trigger; setEditing(record); setInviteOpen(false) }
  return <section className="records-page">
    <PageHeader title="Manajemen Pengguna" context="Kelola akses pengguna Dinas dan profil petugas sekolah" icon={<Users size={23} aria-hidden="true" />} actions={<button ref={inviteTrigger} className="primary-button" type="button" onClick={() => { setInviteOpen(true); setEditing(null) }}><Plus size={17} aria-hidden="true" />Undang pengguna Dinas</button>} />
    <form className="management-filters" onSubmit={apply}><FormField id="user-search" label="Cari nama atau email"><input key={q} name="q" type="search" defaultValue={q} maxLength={100} /></FormField><button className="outline-button mobile-filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="user-filter-options" onClick={() => setFiltersOpen(value => !value)}>Filter{role ? ' (1)' : ''}</button><div id="user-filter-options" className={`management-filter-options${filtersOpen ? ' open' : ''}`}><FormField id="user-role" label="Peran"><select key={role} name="role" defaultValue={role}><option value="">Semua</option>{Object.entries(roles).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></FormField><button className="primary-button" type="submit">Terapkan filter</button><button className="outline-button" type="button" onClick={() => { setParams({}); setFiltersOpen(false) }}>Reset filter</button></div></form>
    <Modal open={inviteOpen} onOpenChange={open => setInviteOpen(open)} title="Undang pengguna Dinas" description="Kirim undangan dan tentukan tingkat akses pengguna Dinas." size="md" variant="management" returnFocusRef={inviteTrigger}>
      <InviteForm onCancel={() => setInviteOpen(false)} onSaved={() => { setInviteOpen(false); setRevision(value => value + 1) }} />
    </Modal>
    <Modal open={Boolean(editing)} onOpenChange={open => { if (!open) setEditing(null) }} title="Edit profil pengguna" description={editing ? `Perbarui nama, peran, dan status akses untuk ${editing.email}.` : undefined} size="md" variant="management" returnFocusRef={editTrigger}>
      {editing && <EditUserForm key={editing.user_id} record={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); setRevision(value => value + 1) }} />}
    </Modal>
    {loading ? <DataSkeleton label="Memuat pengguna..." /> : result.error ? <RequestState kind="error" title="Data pengguna belum dapat dimuat" message={result.error} action={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}>Coba lagi</button>} /> : !result.data?.data.length ? <RequestState kind="empty" title="Belum ada pengguna sesuai filter" message="Ubah pencarian untuk melihat akun lain." /> : <>
      <div className="table-scroll desktop-table" role="region" aria-label="Tabel pengguna" tabIndex={0}><table className="records-table management-table"><caption className="sr-only">Daftar pengguna</caption><thead><tr><th scope="col">Nama</th><th scope="col">Email</th><th scope="col">Peran</th><th scope="col">Sekolah</th><th scope="col">Status</th><th scope="col">Tindakan</th></tr></thead><tbody>{result.data.data.map(record => <tr key={record.user_id}><td className="name-cell">{record.full_name}</td><td>{record.email}</td><td>{roles[record.role]}</td><td>{record.school_name ?? 'Tidak ditugaskan'}</td><td><StatusBadge tone={record.is_active ? 'success' : 'danger'}>{record.is_active ? 'Aktif' : 'Tidak aktif'}</StatusBadge></td><td><button className="outline-button table-action" type="button" onClick={event => edit(record, event.currentTarget)}>Edit profil</button></td></tr>)}</tbody></table></div>
      <MobileRecordList label="Daftar pengguna">{result.data.data.map(record => <MobileRecord key={record.user_id}><div className="mobile-record-heading"><div><h2>{record.full_name}</h2><p>{record.email}</p></div><StatusBadge tone={record.is_active ? 'success' : 'danger'}>{record.is_active ? 'Aktif' : 'Tidak aktif'}</StatusBadge></div><dl><div><dt>Peran</dt><dd>{roles[record.role]}</dd></div><div><dt>Sekolah</dt><dd>{record.school_name ?? 'Tidak ditugaskan'}</dd></div></dl><button className="outline-button" type="button" onClick={event => edit(record, event.currentTarget)}>Edit profil</button></MobileRecord>)}</MobileRecordList>
      <div className="pagination"><p>{result.data.total} data · Halaman {result.data.current_page} dari {result.data.last_page}</p><div><button className="outline-button" type="button" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Sebelumnya</button><button className="outline-button" type="button" disabled={page >= result.data.last_page} onClick={() => go(page + 1)}>Berikutnya <ChevronRight size={16} aria-hidden="true" /></button></div></div>
    </>}
  </section>
}

function InviteForm({ onCancel, onSaved }: { onCancel: () => void; onSaved: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'admin_dinas' | 'viewer_dinas'>('viewer_dinas')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const busy = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const next: Record<string, string> = {}
    if (!name.trim()) next.full_name = 'Nama wajib diisi.'
    if (!email.trim()) next.email = 'Email wajib diisi.'
    setFields(next)
    if (Object.keys(next).length) { (next.full_name ? nameInput : emailInput).current?.focus(); return }
    busy.current = true; setPending(true); setMessage('')
    try { await api.post('/api/auth/dinas/invite', { full_name: name.trim(), email: email.trim(), role }); onSaved() }
    catch (cause) {
      const nextFields = validation(cause)
      setFields(nextFields); setMessage(errorMessage(cause, 'Undangan belum dapat dikirim.'))
      if (nextFields.full_name) nameInput.current?.focus()
      else if (nextFields.email) emailInput.current?.focus()
    }
    finally { busy.current = false; setPending(false) }
  }
  return <form className="modal-form management-modal-form modal-form-user" onSubmit={submit} aria-busy={pending}><div className="management-form-grid"><FormField id="invite-name" label="Nama lengkap (wajib)" error={fields.full_name}><input ref={nameInput} autoFocus value={name} onChange={event => setName(event.target.value)} maxLength={150} disabled={pending} /></FormField><FormField id="invite-email" label="Email (wajib)" error={fields.email}><input ref={emailInput} type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} disabled={pending} /></FormField><FormField id="invite-role" label="Peran"><select value={role} onChange={event => setRole(event.target.value as 'admin_dinas' | 'viewer_dinas')} disabled={pending}><option value="viewer_dinas">Viewer Dinas</option><option value="admin_dinas">Admin Dinas</option></select></FormField></div>{message && <p className="form-error" role="alert">{message}</p>}<div className="form-actions"><button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button><button className="primary-button" type="submit" disabled={pending}>{pending ? 'Mengirim...' : 'Kirim undangan'}</button></div></form>
}

function EditUserForm({ record, onCancel, onSaved }: { record: ManagedUser; onCancel: () => void; onSaved: () => void }) {
  const [name, setName] = useState(record.full_name)
  const [role, setRole] = useState(record.role)
  const [active, setActive] = useState(Boolean(record.is_active))
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const busy = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    if (!name.trim()) { setFields({ full_name: 'Nama wajib diisi.' }); nameInput.current?.focus(); return }
    busy.current = true; setPending(true); setMessage(''); setFields({})
    try { await api.put(`/api/users/${record.user_id}`, { full_name: name.trim(), role, school_id: role === 'petugas_sekolah' ? record.school_id : null, is_active: active }); onSaved() }
    catch (cause) {
      const nextFields = validation(cause)
      setFields(nextFields); setMessage(errorMessage(cause, 'Profil belum dapat disimpan.'))
      if (nextFields.full_name) nameInput.current?.focus()
    }
    finally { busy.current = false; setPending(false) }
  }
  return <form className="modal-form management-modal-form modal-form-user" onSubmit={submit} aria-busy={pending}><div className="management-form-grid"><FormField id="profile-name" label="Nama lengkap (wajib)" error={fields.full_name}><input ref={nameInput} autoFocus value={name} onChange={event => setName(event.target.value)} maxLength={150} disabled={pending} /></FormField><FormField id="profile-role" label="Peran" error={fields.role}><select value={role} onChange={event => setRole(event.target.value as Role)} disabled={pending || record.role === 'petugas_sekolah'}>{record.role === 'petugas_sekolah' ? <option value="petugas_sekolah">Petugas Sekolah</option> : <><option value="admin_dinas">Admin Dinas</option><option value="viewer_dinas">Viewer Dinas</option></>}</select></FormField><div className="field"><span className="field-title" id="profile-active-label">Status akun</span><label className="consent-check"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} disabled={pending} aria-labelledby="profile-active-label" />Akun aktif</label></div></div>{fields.school_id && <p className="field-error" role="alert">{fields.school_id}</p>}{message && <p className="form-error" role="alert">{message}</p>}<div className="form-actions"><button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button><button className="primary-button" type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan perubahan'}</button></div></form>
}
