import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { Building2, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import axios from 'axios'
import { DataSkeleton, FormField, MobileRecord, MobileRecordList, Modal, ModalClose, PageHeader, RequestState, StatusBadge } from '../components/ui'
import { api, errorMessage, type User } from '../lib/api'

type SchoolRow = { id: string; npsn: string; name: string; sudin: string; is_active: boolean | number; account_status: string | null; account_profile_active: boolean | number | null }
type SchoolPage = { data: SchoolRow[]; current_page: number; last_page: number; total: number }
type FormValues = { npsn: string; name: string; sudin: string }
const sudinOptions = ['Jakarta Pusat I', 'Jakarta Pusat II', 'Jakarta Utara I', 'Jakarta Utara II', 'Jakarta Barat I', 'Jakarta Barat II', 'Jakarta Selatan I', 'Jakarta Selatan II', 'Jakarta Timur I', 'Jakarta Timur II', 'Kepulauan Seribu']
const emptyForm: FormValues = { npsn: '', name: '', sudin: '' }
function accountLabel(row: SchoolRow) { return row.account_status === 'ACTIVE' ? (row.account_profile_active == null ? 'Profil belum tercatat' : row.account_profile_active ? 'Aktif' : 'Tidak aktif') : row.account_status === 'PENDING_ACTIVATION' ? 'Menunggu aktivasi' : row.account_status === 'NO_ACCOUNT' ? 'Belum ada akun' : row.account_status ? 'Status akun tidak dikenal' : 'Belum tercatat' }
function validation(cause: unknown): Record<string, string> {
  if (!axios.isAxiosError(cause) || cause.response?.status !== 422) return {}
  const errors = cause.response.data?.errors as Record<string, string[]> | undefined
  return errors ? Object.fromEntries(Object.entries(errors).map(([key, values]) => [key, values[0]])) : {}
}

export function SchoolsPage() {
  const user = useOutletContext<User>()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; page: SchoolPage | null; error: string }>({ key: '', page: null, error: '' })
  const [editing, setEditing] = useState<SchoolRow | 'new' | null>(null)
  const [confirmStatus, setConfirmStatus] = useState<{ school: SchoolRow; target: 'school' | 'account' } | null>(null)
  const [pendingStatus, setPendingStatus] = useState(false)
  const [actionError, setActionError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const addTrigger = useRef<HTMLButtonElement>(null)
  const detailTrigger = useRef<HTMLButtonElement>(null)
  const statusTrigger = useRef<HTMLButtonElement>(null)
  const key = `${page}:${q}:${status}:${revision}`
  const loading = result.key !== key
  useEffect(() => {
    if (user.role === 'petugas_sekolah') return
    const controller = new AbortController()
    api.get<SchoolPage>('/api/schools', { params: { page, ...(q ? { q } : {}), ...(status ? { status } : {}) }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ key, page: data, error: '' }) })
      .catch(cause => { if (!controller.signal.aborted) setResult({ key, page: null, error: errorMessage(cause, 'Data sekolah belum dapat dimuat.') }) })
    return () => controller.abort()
  }, [key, page, q, status, user.role])
  if (user.role === 'petugas_sekolah') return <RequestState kind="permission" title="Akses ditolak" message="Halaman ini hanya tersedia untuk akun Dinas." />
  function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const nextQ = String(fields.get('q') ?? '').trim()
    const nextStatus = String(fields.get('status') ?? '')
    setParams({ ...(nextQ ? { q: nextQ } : {}), ...(nextStatus ? { status: nextStatus } : {}) })
    setFiltersOpen(false)
  }
  function go(next: number) { setParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), page: String(next) }) }
  async function changeStatus() {
    if (!confirmStatus || pendingStatus) return
    setPendingStatus(true); setActionError('')
    try {
      const current = Boolean(confirmStatus.target === 'school' ? confirmStatus.school.is_active : confirmStatus.school.account_profile_active)
      const endpoint = confirmStatus.target === 'school' ? 'status' : 'account-status'
      await api.patch(`/api/schools/${confirmStatus.school.id}/${endpoint}`, { is_active: !current, expected_is_active: current })
      setEditing(selected => {
        if (!selected || selected === 'new' || selected.id !== confirmStatus.school.id) return selected
        return confirmStatus.target === 'school' ? { ...selected, is_active: !current } : { ...selected, account_profile_active: !current }
      })
      setConfirmStatus(null); setRevision(value => value + 1)
    } catch (cause) { setActionError(errorMessage(cause, 'Status belum dapat diubah.')) }
    finally { setPendingStatus(false) }
  }
  const openStatus = (school: SchoolRow, target: 'school' | 'account', trigger: HTMLButtonElement) => { statusTrigger.current = trigger; setConfirmStatus({ school, target }); setActionError('') }
  const statusAction = confirmStatus ? {
    active: Boolean(confirmStatus.target === 'school' ? confirmStatus.school.is_active : confirmStatus.school.account_profile_active),
    label: `${confirmStatus.target === 'account' ? 'akun sekolah' : 'sekolah'}`,
  } : null
  return <section className="records-page">
    <PageHeader title="Manajemen Sekolah" context={user.role === 'viewer_dinas' ? 'Data sekolah · akses hanya baca' : 'Kelola profil dan status operasional sekolah'} icon={<Building2 size={23} aria-hidden="true" />} actions={user.role === 'admin_dinas' ? <button ref={addTrigger} className="primary-button" type="button" onClick={() => { setEditing('new'); setActionError('') }}><Plus size={17} aria-hidden="true" />Tambah sekolah</button> : undefined} />
    <form className="management-filters" onSubmit={applyFilter}><FormField id="school-search" label="Cari sekolah"><input key={q} name="q" type="search" defaultValue={q} placeholder="NPSN, nama sekolah, atau Sudin" maxLength={100} /></FormField><button className="outline-button mobile-filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="school-filter-options" onClick={() => setFiltersOpen(value => !value)}>Filter{status ? ' (1)' : ''}</button><div id="school-filter-options" className={`management-filter-options${filtersOpen ? ' open' : ''}`}><FormField id="school-status" label="Status"><select key={status} name="status" defaultValue={status}><option value="">Semua</option><option value="active">Aktif</option><option value="inactive">Tidak aktif</option></select></FormField><button className="primary-button" type="submit">Terapkan filter</button><button className="outline-button" type="button" onClick={() => { setParams({}); setFiltersOpen(false) }}>Reset filter</button></div></form>
    <Modal open={Boolean(editing)} onOpenChange={open => { if (!open && !pendingStatus) setEditing(null) }} title={editing === 'new' ? 'Tambah sekolah' : 'Detail sekolah'} description={editing === 'new' ? 'Tambahkan identitas sekolah ke dalam sistem.' : 'Perbarui identitas dan kelola status akses sekolah.'} size="md" variant="management" returnFocusRef={editing === 'new' ? addTrigger : detailTrigger}>
      {editing && <SchoolForm key={editing === 'new' ? 'new' : editing.id} school={editing === 'new' ? null : editing} statusActions={editing === 'new' ? undefined : <SchoolStatusActions row={editing} onStatus={openStatus} />} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); setRevision(value => value + 1) }} />}
    </Modal>
    <Modal open={Boolean(confirmStatus)} onOpenChange={open => { if (!open && !pendingStatus) setConfirmStatus(null) }} title={statusAction ? `${statusAction.active ? 'Nonaktifkan' : 'Aktifkan'} ${statusAction.label}?` : 'Ubah status'} description={confirmStatus ? `Status ${statusAction?.label} akan diubah untuk ${confirmStatus.school.name}.` : undefined} returnFocusRef={statusTrigger}>{actionError && <p className="form-error" role="alert">{actionError}</p>}<div className="dialog-actions"><ModalClose asChild><button className="outline-button" type="button" disabled={pendingStatus}>Batal</button></ModalClose><button className={statusAction?.active ? 'danger-button' : 'transition-button'} type="button" onClick={() => void changeStatus()} disabled={pendingStatus}>{pendingStatus ? 'Menyimpan...' : `${statusAction?.active ? 'Nonaktifkan' : 'Aktifkan'} ${statusAction?.label}`}</button></div></Modal>
    {loading ? <DataSkeleton label="Memuat data sekolah..." /> : result.error ? <RequestState kind="error" title="Data sekolah belum dapat dimuat" message={result.error} action={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}>Coba lagi</button>} /> : !result.page?.data.length ? <RequestState kind="empty" title="Belum ada sekolah sesuai filter" message="Ubah pencarian atau status untuk melihat sekolah lain." /> : <>
      <div className="table-scroll desktop-table" role="region" aria-label="Tabel sekolah" tabIndex={0}><table className="records-table management-table"><caption className="sr-only">Daftar sekolah</caption><thead><tr><th scope="col">Nama sekolah</th><th scope="col">NPSN</th><th scope="col">Sudin</th><th scope="col">Status</th><th scope="col">Akun sekolah</th><th scope="col">Tindakan</th></tr></thead><tbody>{result.page.data.map(row => <tr key={row.id}><td className="name-cell">{row.name}</td><td>{row.npsn}</td><td>{row.sudin}</td><td><StatusBadge tone={row.is_active ? 'success' : 'danger'}>{row.is_active ? 'Aktif' : 'Tidak aktif'}</StatusBadge></td><td>{accountLabel(row)}</td><td>{user.role === 'admin_dinas' ? <button className="outline-button table-action" type="button" onClick={event => { detailTrigger.current = event.currentTarget; setEditing(row) }}>Detail</button> : 'Hanya baca'}</td></tr>)}</tbody></table></div>
      <MobileRecordList label="Daftar sekolah">{result.page.data.map(row => <MobileRecord key={row.id}><div className="mobile-record-heading"><div><h2>{row.name}</h2><p>NPSN {row.npsn}</p></div><StatusBadge tone={row.is_active ? 'success' : 'danger'}>{row.is_active ? 'Aktif' : 'Tidak aktif'}</StatusBadge></div><dl><div><dt>Sudin</dt><dd>{row.sudin}</dd></div><div><dt>Akun sekolah</dt><dd>{accountLabel(row)}</dd></div></dl>{user.role === 'admin_dinas' ? <button className="outline-button" type="button" onClick={event => { detailTrigger.current = event.currentTarget; setEditing(row) }}>Detail</button> : <p>Hanya baca</p>}</MobileRecord>)}</MobileRecordList>
      <div className="pagination"><p>{result.page.total} sekolah · Halaman {result.page.current_page} dari {result.page.last_page}</p><div><button className="outline-button" type="button" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Sebelumnya</button><button className="outline-button" type="button" disabled={page >= result.page.last_page} onClick={() => go(page + 1)}>Berikutnya <ChevronRight size={16} aria-hidden="true" /></button></div></div>
    </>}
  </section>
}

function SchoolStatusActions({ row, onStatus }: { row: SchoolRow; onStatus: (row: SchoolRow, target: 'school' | 'account', trigger: HTMLButtonElement) => void }) {
  return <section className="school-status-management" aria-labelledby="school-status-management-title">
    <div className="school-status-heading"><h3 id="school-status-management-title">Status akses</h3><p>Kelola status sekolah dan akun sekolah secara terpisah.</p></div>
    <div className="school-status-row"><div><span>Sekolah</span><StatusBadge tone={row.is_active ? 'success' : 'danger'}>{row.is_active ? 'Aktif' : 'Tidak aktif'}</StatusBadge></div><button className={row.is_active ? 'danger-button' : 'transition-button'} type="button" onClick={event => onStatus(row, 'school', event.currentTarget)}>{row.is_active ? 'Nonaktifkan sekolah' : 'Aktifkan sekolah'}</button></div>
    <div className="school-status-row"><div><span>Akun sekolah</span><strong>{accountLabel(row)}</strong></div>{row.account_status === 'ACTIVE' && row.account_profile_active != null && <button className={row.account_profile_active ? 'danger-button' : 'transition-button'} type="button" disabled={!row.is_active && !row.account_profile_active} title={!row.is_active && !row.account_profile_active ? 'Aktifkan sekolah terlebih dahulu' : undefined} onClick={event => onStatus(row, 'account', event.currentTarget)}>{row.account_profile_active ? 'Nonaktifkan akun sekolah' : 'Aktifkan akun sekolah'}</button>}</div>
  </section>
}

function SchoolForm({ school, statusActions, onCancel, onSaved }: { school: SchoolRow | null; statusActions?: ReactNode; onCancel: () => void; onSaved: () => void }) {
  const [values, setValues] = useState<FormValues>(school ? { npsn: school.npsn, name: school.name, sudin: school.sudin } : emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const npsnInput = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const sudinInput = useRef<HTMLSelectElement>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const nextErrors: Record<string, string> = {}
    if (!/^\d{8}$/.test(values.npsn)) nextErrors.npsn = 'NPSN harus terdiri dari 8 digit.'
    if (!values.name.trim()) nextErrors.name = 'Nama sekolah wajib diisi.'
    if (!sudinOptions.includes(values.sudin)) nextErrors.sudin = 'Sudin wajib dipilih.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      if (nextErrors.npsn) npsnInput.current?.focus()
      else if (nextErrors.name) nameInput.current?.focus()
      else sudinInput.current?.focus()
      return
    }
    busy.current = true; setPending(true); setMessage('')
    try {
      const body = { ...values, name: values.name.trim() }
      if (school) await api.put(`/api/schools/${school.id}`, body)
      else await api.post('/api/schools', body)
      onSaved()
    } catch (cause) {
      const nextErrors = validation(cause)
      setErrors(nextErrors); setMessage(errorMessage(cause, 'Sekolah belum dapat disimpan.'))
      if (nextErrors.npsn) npsnInput.current?.focus()
      else if (nextErrors.name) nameInput.current?.focus()
      else if (nextErrors.sudin) sudinInput.current?.focus()
    }
    finally { busy.current = false; setPending(false) }
  }
  return <form className="modal-form management-modal-form modal-form-school" onSubmit={submit} aria-busy={pending}><div className="management-form-grid"><FormField id="edit-school-npsn" label="NPSN (wajib)" error={errors.npsn}><input ref={npsnInput} autoFocus inputMode="numeric" maxLength={8} value={values.npsn} onChange={event => setValues({ ...values, npsn: event.target.value.replace(/\D/g, '').slice(0, 8) })} disabled={pending} /></FormField><FormField id="edit-school-name" label="Nama sekolah (wajib)" error={errors.name}><input ref={nameInput} value={values.name} onChange={event => setValues({ ...values, name: event.target.value })} maxLength={200} disabled={pending} /></FormField><FormField id="edit-school-sudin" label="Sudin (wajib)" error={errors.sudin}><select ref={sudinInput} value={values.sudin} onChange={event => setValues({ ...values, sudin: event.target.value })} disabled={pending}><option value="">Pilih Sudin</option>{sudinOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></FormField></div>{message && <p className="form-error" role="alert">{message}</p>}{statusActions}<div className="form-actions"><button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button><button className="primary-button" type="submit" disabled={pending}>{pending ? 'Menyimpan...' : school ? 'Simpan perubahan' : 'Simpan sekolah'}</button></div></form>
}
