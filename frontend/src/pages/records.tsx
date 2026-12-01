import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, ClipboardCheck, Clock3, Flag, GraduationCap, Plus, School, Search, Users } from 'lucide-react'
import { DataSkeleton, MobileRecord, MobileRecordList, PageHeader, RequestState, StatusBadge, type StatusTone } from '../components/ui'
import { DashboardMetricCard } from '../components/dashboard'
import { DashboardIcon, type DashboardIconName } from '../components/dashboard-icon'
import { api, errorMessage, type User } from '../lib/api'
import { InitialPlacementForm } from './alumni-form'
import { StudentForm } from './student-form'
import { StudentDeleteAction } from './student-delete'
import { StudentTrainingAction } from './student-training-action'
import { AlumniIdentityEditor, AlumniListStatusAction, AlumniPlacementEditor } from './alumni-actions'

type Meta = { current_page: number; last_page: number; total: number; per_page: number }
type Page<T> = { data: T[] } & Meta
type Alumni = { id: string; full_name: string; graduation_year: number; major: string; school_name: string; current_status: string | null; destination_country: string | null }
type Student = { id: string; full_name: string; school_name: string; school_npsn?: string; skill_concentration: string; grade: number | string; kjp_status: boolean | number | string | null; training_status: string; provider_name: string | null; placement_status: string; placement_country: string | null; placement_date: string | null; data_year: number; updated_at: string; parent_consent?: boolean | number | string | null; parent_consent_at?: string | null }
type SchoolRef = { id: string; name: string; npsn: string }
export type Placement = { id: string; updated_at: string; created_at: string; is_current: boolean | number; destination_country: string | null; status: string | null; placement_secured: boolean | null; placement_provider_name?: string | null; work_sector?: string | null; company_name?: string | null; planned_departure?: string | null; actual_departure?: string | null; employment_start?: string | null; contract_end_date?: string | null }
type AlumniHistory = { id: string; placement_id: string; old_status: string | null; new_status: string; changed_by: string | null; note: string | null; changed_at: string; actor_name: string | null }
type StudentHistory = { id: string; student_id: string; school_id: string; change_type: string; old_value: string | null; new_value: string | null; changed_by: string | null; changed_at: string; actor_name: string | null }
export type AlumniFull = Omit<Alumni, 'school_name' | 'current_status' | 'destination_country'> & { school: SchoolRef; current_placement: Placement | null; placements: Placement[]; status_histories: AlumniHistory[]; updated_at: string }
export type StudentFull = Student & { school: SchoolRef; histories: StudentHistory[]; parent_consent: boolean | number | string; parent_consent_at: string | null }
type Kind = 'alumni' | 'students'
type StudentOverview = { total: number; participating_schools: number; belum_pelatihan: number; aktif_pelatihan: number; selesai_pelatihan: number; sudah_penempatan: number }
type DashboardOverviewResponse = { data: { students: StudentOverview } }

const config = {
  alumni: { api: '/api/alumni', base: '/dashboard/alumni', heading: 'Data Alumni', noun: 'alumni', icon: GraduationCap },
  students: { api: '/api/active-students', base: '/dashboard/murid-aktif', heading: 'Data Murid Aktif', noun: 'murid', icon: BookOpen },
} as const
const statusLabels: Record<string, string> = {
  persiapan_berangkat: 'Persiapan berangkat', aktif_bekerja: 'Aktif bekerja', selesai_kontrak: 'Selesai kontrak', batal_berangkat: 'Batal berangkat',
  belum_pelatihan: 'Belum pelatihan', aktif_pelatihan: 'Aktif pelatihan', selesai_pelatihan: 'Sudah selesai pelatihan', belum: 'Belum', sudah: 'Sudah',
}
function label(value: string | null | undefined) { return value ? statusLabels[value] ?? value : 'Belum dicatat' }
function stateLabel(value: string | null | undefined) { return value ? statusLabels[value] ?? 'Status tidak dikenal' : 'Belum dicatat' }
function tone(value: string | null | undefined): StatusTone { return value === 'aktif_bekerja' || value === 'selesai_pelatihan' || value === 'sudah' ? 'success' : value === 'persiapan_berangkat' || value === 'aktif_pelatihan' ? 'warning' : value === 'batal_berangkat' ? 'danger' : value ? 'neutral' : 'info' }
function date(value: string | null | undefined) {
  if (!value) return 'Belum dicatat'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(parsed)
}
function historyDate(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(parsed) + ' WIB'
}
function booleanLabel(value: boolean | number | string | null | undefined) {
  if (value === null || value === undefined || value === '') return 'Belum dicatat'
  return value === true || value === 1 || value === '1' || value === 'true' ? 'Ya' : 'Tidak'
}
function consentLabel(record: StudentFull) {
  const confirmed = record.parent_consent === true || record.parent_consent === 1 || record.parent_consent === '1' || record.parent_consent === 'true'
  if (!confirmed) return 'Belum dikonfirmasi'
  return record.parent_consent_at ? `Dikonfirmasi ${date(record.parent_consent_at)}` : 'Dikonfirmasi'
}
const studentHistoryLabels: Record<string, string> = {
  training_status: 'Status pelatihan',
  provider_name: 'LKP / SO / P3MI',
  placement_status: 'Status penempatan',
  placement_country: 'Negara penempatan',
  placement_date: 'Tanggal penempatan',
}
function studentHistoryValue(type: string, value: string | null) {
  if (type === 'training_status' || type === 'placement_status') return stateLabel(value)
  if (type === 'placement_date') return date(value)
  return label(value)
}
function errorStatus(cause: unknown) {
  return typeof cause === 'object' && cause !== null && 'response' in cause && typeof cause.response === 'object' && cause.response !== null && 'status' in cause.response ? cause.response.status : null
}
function RequestError({ status, message, retry }: { status: unknown; message: string; retry: () => void }) {
  return <RequestState kind={status === 403 || status === 404 ? 'permission' : 'error'} title={status === 403 ? 'Akses ditolak' : status === 401 ? 'Sesi berakhir' : status === 404 ? 'Data tidak ditemukan' : 'Data belum dapat dimuat'} message={status === 403 ? 'Akun Anda tidak memiliki izin untuk melihat data ini.' : status === 401 ? 'Masuk kembali untuk melanjutkan.' : status === 404 ? 'Data ini tidak tersedia untuk akun Anda.' : message} action={status === 401 ? <a className="outline-button" href="/auth/login">Kembali ke login</a> : status === 403 || status === 404 ? undefined : <button className="outline-button" type="button" onClick={retry}>Coba lagi</button>} />
}

function ActiveStudentSummary({ crossSchool, revision }: { crossSchool: boolean; revision: number }) {
  const [attempt, setAttempt] = useState(0)
  const requestKey = `${revision}:${attempt}`
  const [request, setRequest] = useState<{ key: string; result: StudentOverview | null; error: string }>({ key: '', result: null, error: '' })
  const loading = request.key !== requestKey

  useEffect(() => {
    const controller = new AbortController()
    api.get<DashboardOverviewResponse>('/api/dashboard', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRequest({ key: requestKey, result: data.data.students, error: '' })
      })
      .catch(cause => {
        if (!controller.signal.aborted) setRequest({ key: requestKey, result: null, error: errorMessage(cause, 'Ringkasan murid belum dapat dimuat.') })
      })
    return () => controller.abort()
  }, [requestKey])

  if (loading) return <section className="mb-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-5" aria-label="Memuat ringkasan murid aktif" aria-busy="true">
    {Array.from({ length: 5 }, (_, index) => <article className="dashboard-metric" key={index} aria-hidden="true">
      <div className="dashboard-metric-head"><span className="h-[42px] w-[42px] rounded-full bg-secondary motion-safe:animate-pulse" /><span className="h-5 w-16 rounded-full bg-secondary motion-safe:animate-pulse" /></div>
      <span className="mt-[18px] h-8 w-12 rounded bg-secondary motion-safe:animate-pulse" />
      <span className="mt-2 h-5 w-28 rounded bg-secondary motion-safe:animate-pulse" />
    </article>)}
  </section>

  if (request.error || !request.result) return <div className="mb-6"><RequestState compact kind="error" title="Ringkasan belum tersedia" message={request.error || 'Ringkasan murid belum dapat dimuat.'} action={<button className="outline-button" type="button" onClick={() => setAttempt(value => value + 1)}>Coba lagi</button>} /></div>

  const overview = request.result
  const metrics = crossSchool ? [
    { label: 'Total Murid Berminat', value: overview.total, badge: 'Data', icon: Users, tone: 'info' as const },
    { label: 'Sekolah Berpartisipasi', value: overview.participating_schools, badge: 'Sekolah', icon: School, tone: 'neutral' as const },
    { label: 'Aktif Pelatihan', value: overview.aktif_pelatihan, badge: 'Aktif', icon: BookOpen, tone: 'info' as const },
    { label: 'Sudah Selesai Pelatihan', value: overview.selesai_pelatihan, badge: 'Selesai', icon: ClipboardCheck, tone: 'success' as const },
    { label: 'Sudah Mendapat Penempatan', value: overview.sudah_penempatan, badge: 'Penempatan', icon: Flag, tone: 'warning' as const },
  ] : [
    { label: 'Total Murid', value: overview.total, badge: 'Data', icon: Users, tone: 'info' as const },
    { label: 'Belum Pelatihan', value: overview.belum_pelatihan, badge: 'Menunggu', icon: Clock3, tone: 'neutral' as const },
    { label: 'Aktif Pelatihan', value: overview.aktif_pelatihan, badge: 'Aktif', icon: BookOpen, tone: 'info' as const },
    { label: 'Sudah Selesai Pelatihan', value: overview.selesai_pelatihan, badge: 'Selesai', icon: ClipboardCheck, tone: 'success' as const },
    { label: 'Sudah Mendapat Penempatan', value: overview.sudah_penempatan, badge: 'Penempatan', icon: Flag, tone: 'warning' as const },
  ]

  return <section aria-label="Ringkasan murid aktif" className="mb-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-5">
    {metrics.map(metric => <DashboardMetricCard key={metric.label} {...metric} value={metric.value.toLocaleString('id-ID')} />)}
  </section>
}

export function RecordsPage({ kind }: { kind: Kind }) {
  const user = useOutletContext<User>()
  const cfg = config[kind]
  const [params, setParams] = useSearchParams()
  const search = params.get('q') || ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [request, setRequest] = useState<{ key: string; result: Page<Alumni | Student> | null; error: { status: unknown; message: string } | null }>({ key: '', result: null, error: null })
  const [revision, setRevision] = useState(0)
  const requestKey = `${kind}:${page}:${search}:${revision}`
  const loading = request.key !== requestKey
  const result = loading ? null : request.result
  const error = loading ? null : request.error
  useEffect(() => {
    const controller = new AbortController()
    api.get<Page<Alumni | Student>>(cfg.api, { params: { page, ...(search ? { q: search } : {}) }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setRequest({ key: requestKey, result: data, error: null }) })
      .catch(cause => { if (!controller.signal.aborted) setRequest({ key: requestKey, result: null, error: { status: errorStatus(cause), message: errorMessage(cause, 'Periksa koneksi lalu coba kembali.') } }) })
    return () => controller.abort()
  }, [cfg.api, page, search, requestKey])
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const query = String(new FormData(event.currentTarget).get('q') ?? '').trim(); setParams(query ? { q: query } : {}) }
  function go(next: number) { setParams({ ...(search ? { q: search } : {}), page: String(next) }) }
  const Icon = cfg.icon
  const createPath = kind === 'students' ? '/dashboard/murid-aktif/new' : '/dashboard/alumni/new'
  const addLabel = kind === 'students' ? 'Tambah Murid' : 'Tambah Alumni'
  const centeredStudentEmpty = kind === 'students' && !search && !loading && !error && (!result || result.data.length === 0)
  const headerAction = user.role === 'petugas_sekolah' && !centeredStudentEmpty ? <Link className="primary-button" to={createPath}><Plus size={17} aria-hidden="true" />{addLabel}</Link> : undefined
  return <section className="records-page">
    {kind === 'students' ? <>
      <div className="mb-4 flex min-h-11 items-start justify-end"><h1 className="sr-only">{cfg.heading}</h1>{headerAction}</div>
      <ActiveStudentSummary crossSchool={user.role !== 'petugas_sekolah'} revision={revision} />
      <form className="mb-6 flex max-w-[760px] flex-col gap-3 sm:flex-row sm:items-end" role="search" onSubmit={submit}>
        <label className="min-w-0 flex-1 text-sm font-bold leading-5" htmlFor="record-search">
          Cari nama murid
          <span className="relative mt-2 block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} aria-hidden="true" />
            <input className="min-h-11 w-full min-w-0 rounded-control border border-input bg-white py-[9px] pl-10 pr-[11px] text-sm font-normal text-foreground" key={search} id="record-search" name="q" type="search" defaultValue={search} maxLength={100} placeholder="Masukkan nama murid" />
          </span>
        </label>
        <div className="flex gap-2"><button className="primary-button flex-1 sm:flex-none" type="submit">Terapkan</button><button className="outline-button flex-1 sm:flex-none" type="button" disabled={!search} onClick={() => setParams({})}>Reset</button></div>
      </form>
    </> : <>
      <PageHeader title={cfg.heading} context={user.school_name || (user.role === 'viewer_dinas' ? 'Seluruh sekolah · akses hanya baca' : 'Seluruh sekolah')} icon={<Icon size={23} aria-hidden="true" />} actions={headerAction} />
      <form className="records-search" role="search" onSubmit={submit}><label htmlFor="record-search">Cari nama {cfg.noun}</label><div><Search size={18} aria-hidden="true" /><input key={search} id="record-search" name="q" type="search" defaultValue={search} maxLength={150} placeholder={`Masukkan nama ${cfg.noun}`} /><button className="primary-button" type="submit">Terapkan</button></div></form>
    </>}
    {loading ? <DataSkeleton label={`Memuat data ${cfg.noun}...`} /> : error ? <RequestError {...error} retry={() => setRevision(value => value + 1)} /> : !result || result.data.length === 0 ? <RequestState kind="empty" title={search ? `Tidak ada ${cfg.noun} yang cocok` : `Belum ada data ${cfg.noun}`} message={search ? `Tidak ditemukan hasil untuk “${search}”. Ubah atau hapus kata pencarian.` : `Data ${cfg.noun} belum tersedia untuk cakupan akun Anda.`} layout={kind === 'students' && !search ? 'centered' : 'inline'} icon={kind === 'students' && !search ? false : undefined} action={search ? <button className="outline-button" type="button" onClick={() => setParams({})}>Hapus pencarian</button> : user.role === 'petugas_sekolah' ? <Link className="primary-button" to={createPath}>{kind === 'students' && <Plus size={17} aria-hidden="true" />}{addLabel}</Link> : undefined} /> : <>
      <div className="table-scroll desktop-table" role="region" aria-label={`Tabel ${cfg.noun}`} tabIndex={0}><table className={`records-table${kind === 'students' ? ' min-w-[1280px]' : ''}`}><caption className="sr-only">Daftar {cfg.noun}</caption><thead><tr>{kind === 'alumni' ? <><th scope="col">Nama lengkap</th><th scope="col">Tahun lulus</th><th scope="col">Jurusan</th><th scope="col">Sekolah</th><th scope="col">Negara tujuan</th><th scope="col">Status</th></> : <><th scope="col">Nama murid</th><th scope="col">Konsentrasi keahlian</th><th scope="col">Kelas</th><th scope="col">Status KJP</th><th scope="col">Status pelatihan</th><th scope="col">LKP/SO/P3MI</th><th scope="col">Status penempatan</th><th scope="col">Tahun pendataan</th></>}<th scope="col">Tindakan</th></tr></thead><tbody>{result.data.map(record => kind === 'alumni' ? <AlumniRow key={record.id} record={record as Alumni} canWrite={user.role === 'petugas_sekolah'} onSaved={() => setRevision(value => value + 1)} /> : <StudentRow key={record.id} record={record as Student} canWrite={user.role === 'petugas_sekolah'} onSaved={() => setRevision(value => value + 1)} />)}</tbody></table></div>
      <MobileRecordList label={`Daftar ${cfg.noun}`}>{result.data.map(record => kind === 'alumni' ? <AlumniMobile key={record.id} record={record as Alumni} canWrite={user.role === 'petugas_sekolah'} onSaved={() => setRevision(value => value + 1)} /> : <StudentMobile key={record.id} record={record as Student} canWrite={user.role === 'petugas_sekolah'} onSaved={() => setRevision(value => value + 1)} />)}</MobileRecordList>
      <div className="pagination"><p>{result.total} data · Halaman {result.current_page} dari {result.last_page}</p><div><button className="outline-button" type="button" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Sebelumnya</button><button className="outline-button" type="button" disabled={page >= result.last_page} onClick={() => go(page + 1)}>Berikutnya <ChevronRight size={16} aria-hidden="true" /></button></div></div>
    </>}
  </section>
}
function AlumniRow({ record, canWrite, onSaved }: { record: Alumni; canWrite: boolean; onSaved: () => void }) { return <tr><td className="name-cell">{record.full_name}</td><td>{record.graduation_year}</td><td>{record.major}</td><td>{record.school_name}</td><td>{label(record.destination_country)}</td><td><StatusBadge tone={tone(record.current_status)}>{stateLabel(record.current_status)}</StatusBadge></td><td><div className="table-row-actions"><Link className="outline-button table-action" to={`/dashboard/alumni/${record.id}`} aria-label={`Lihat detail ${record.full_name}`}>Detail</Link>{canWrite && <AlumniListStatusAction alumniId={record.id} alumniName={record.full_name} status={record.current_status} onSaved={onSaved} />}</div></td></tr> }
function StudentRow({ record, canWrite, onSaved }: { record: Student; canWrite: boolean; onSaved: () => void }) { return <tr><td className="name-cell">{record.full_name}{!canWrite && <span className="table-note">{record.school_name}</span>}</td><td>{record.skill_concentration}</td><td>{record.grade}</td><td>{booleanLabel(record.kjp_status)}</td><td><StatusBadge tone={tone(record.training_status)}>{stateLabel(record.training_status)}</StatusBadge></td><td>{label(record.provider_name)}</td><td><StatusBadge tone={tone(record.placement_status)}>{stateLabel(record.placement_status)}</StatusBadge></td><td>{record.data_year}</td><td><div className="table-row-actions"><Link className="outline-button table-action" to={`/dashboard/murid-aktif/${record.id}`}>Detail</Link>{canWrite && <StudentTrainingAction student={record} onSaved={onSaved} />}{canWrite && <StudentDeleteAction student={record} triggerLabel="Hapus" onDeleted={onSaved} />}</div></td></tr> }
function AlumniMobile({ record, canWrite, onSaved }: { record: Alumni; canWrite: boolean; onSaved: () => void }) { return <MobileRecord><div className="mobile-record-heading"><div><h2>{record.full_name}</h2><p>{record.school_name}</p></div><StatusBadge tone={tone(record.current_status)}>{stateLabel(record.current_status)}</StatusBadge></div><dl><div><dt>Angkatan</dt><dd>{record.graduation_year}</dd></div><div><dt>Jurusan</dt><dd>{record.major}</dd></div><div><dt>Negara tujuan</dt><dd>{label(record.destination_country)}</dd></div></dl><div className="mobile-record-actions"><Link className="outline-button" to={`/dashboard/alumni/${record.id}`}>Lihat detail</Link>{canWrite && <AlumniListStatusAction alumniId={record.id} alumniName={record.full_name} status={record.current_status} onSaved={onSaved} />}</div></MobileRecord> }
function StudentMobile({ record, canWrite, onSaved }: { record: Student; canWrite: boolean; onSaved: () => void }) { return <MobileRecord><div className="mobile-record-heading"><div><h2>{record.full_name}</h2><p>{record.school_name}</p></div><StatusBadge tone={tone(record.training_status)}>{stateLabel(record.training_status)}</StatusBadge></div><dl><div><dt>Konsentrasi</dt><dd>{record.skill_concentration}</dd></div><div><dt>Kelas</dt><dd>{record.grade}</dd></div><div><dt>Status KJP</dt><dd>{booleanLabel(record.kjp_status)}</dd></div><div><dt>Penempatan</dt><dd>{stateLabel(record.placement_status)}</dd></div><div><dt>LKP/SO/P3MI</dt><dd>{label(record.provider_name)}</dd></div><div><dt>Tahun pendataan</dt><dd>{record.data_year}</dd></div></dl><div className="mobile-record-actions"><Link className="outline-button" to={`/dashboard/murid-aktif/${record.id}`}>Lihat detail</Link>{canWrite && <StudentTrainingAction student={record} onSaved={onSaved} />}{canWrite && <StudentDeleteAction student={record} triggerLabel="Hapus" onDeleted={onSaved} />}</div></MobileRecord> }

export function RecordDetail({ kind }: { kind: Kind }) {
  const user = useOutletContext<User>()
  const navigate = useNavigate()
  const cfg = config[kind]
  const { id } = useParams()
  const [request, setRequest] = useState<{ key: string; record: AlumniFull | StudentFull | null; error: { status: unknown; message: string } | null }>({ key: '', record: null, error: null })
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState(false)
  const editTriggerRef = useRef<HTMLButtonElement>(null)
  const editRegionRef = useRef<HTMLDivElement>(null)
  const requestKey = `${kind}:${id}:${revision}`
  const loading = request.key !== requestKey
  const record = loading ? null : request.record
  const error = loading ? null : request.error
  useEffect(() => {
    const controller = new AbortController()
    api.get<{ data: AlumniFull | StudentFull }>(`${cfg.api}/${id}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setRequest({ key: requestKey, record: data.data, error: null }) })
      .catch(cause => { if (!controller.signal.aborted) setRequest({ key: requestKey, record: null, error: { status: errorStatus(cause), message: errorMessage(cause, 'Periksa koneksi lalu coba kembali.') } }) })
    return () => controller.abort()
  }, [cfg.api, id, requestKey])
  function toggleStudentEditor() {
    const next = !editing
    setEditing(next)
    requestAnimationFrame(() => (next ? editRegionRef.current : editTriggerRef.current)?.focus())
  }
  function closeStudentEditor(saved = false) {
    setEditing(false)
    if (saved) setRevision(value => value + 1)
    requestAnimationFrame(() => editTriggerRef.current?.focus())
  }
  const canWrite = user.role === 'petugas_sekolah'
  const save = () => setRevision(value => value + 1)
  return <section className="record-detail">
    <div className="detail-navigation"><Link to={cfg.base} className="back-link"><ArrowLeft size={17} aria-hidden="true" />Kembali ke daftar</Link>{record && canWrite && <Link className="primary-button" to={kind === 'students' ? '/dashboard/murid-aktif/new' : '/dashboard/alumni/new'}><DashboardIcon name="plus" />{kind === 'students' ? 'Tambah murid lain' : 'Tambah alumni lain'}</Link>}</div>
    {loading ? <DataSkeleton kind="detail" label={`Memuat detail ${cfg.noun}...`} /> : error ? <RequestError {...error} retry={save} /> : !record ? <RequestState kind="empty" title={`Data ${cfg.noun} tidak tersedia`} message="Data tidak ditemukan dalam cakupan akun Anda." /> : <>
      <PageHeader title={record.full_name} context={`${kind === 'students' ? 'Detail murid aktif' : 'Detail alumni'}${!canWrite ? ' · Akses hanya baca' : ''}`} />
      {kind === 'alumni' ? <AlumniDetail record={record as AlumniFull} canWrite={canWrite} onSaved={save} /> : <StudentDetail
        record={record as StudentFull}
        identityAction={canWrite ? <button ref={editTriggerRef} className="primary-button" type="button" aria-expanded={editing} aria-controls="student-inline-editor" onClick={toggleStudentEditor}>{editing ? 'Tutup edit' : 'Edit data murid'}</button> : undefined}
        editor={canWrite && editing ? <div ref={editRegionRef} id="student-inline-editor" className="inline-editor" role="region" aria-label="Edit data murid" tabIndex={-1}><StudentForm initial={record as StudentFull} onSaved={() => closeStudentEditor(true)} onCancel={() => closeStudentEditor()} /></div> : undefined}
        programActions={canWrite ? <StudentTrainingAction student={record as StudentFull} onSaved={save} /> : undefined}
        deleteAction={canWrite ? <StudentDeleteAction student={record as StudentFull} onDeleted={() => navigate(cfg.base, { replace: true })} /> : undefined}
      />}
    </>}
  </section>
}
function Info({ title, children }: { title: string; children: ReactNode }) { return <div className="detail-item"><dt>{title}</dt><dd>{children}</dd></div> }
function IconInfo({ icon, title, children, empty = false, divided = false }: { icon: DashboardIconName; title: string; children: ReactNode; empty?: boolean; divided?: boolean }) {
  return <div className={`icon-detail-item${divided ? ' divided' : ''}`}><span className="detail-icon"><DashboardIcon name={icon} /></span><div><dt>{title}</dt><dd className={empty ? 'empty-value' : undefined}>{children}</dd></div></div>
}
function DetailSectionHeading({ id, icon, children }: { id: string; icon: DashboardIconName; children: ReactNode }) {
  return <div className="detail-section-heading"><span><DashboardIcon name={icon} /></span><h2 id={id}>{children}</h2></div>
}
function placementStateLabel(value: boolean | null | undefined) { return value === true ? 'Sudah ada penempatan' : value === false ? 'Belum ada penempatan' : 'Status penempatan belum tercatat' }
function AlumniDetail({ record, canWrite, onSaved }: { record: AlumniFull; canWrite: boolean; onSaved: () => void }) {
  const placements = record.placements ?? (record.current_placement ? [record.current_placement] : [])
  const placement = record.current_placement
  return <div className="alumni-detail-sections">
    <section aria-labelledby="identity-heading" className="detail-card alumni-detail-card">
      <DetailSectionHeading id="identity-heading" icon="user">Identitas alumni</DetailSectionHeading>
      <dl className="identity-detail-grid">
        <IconInfo icon="schoolBuilding" title="Sekolah">{record.school?.name ?? 'Sekolah tidak tersedia'}</IconInfo>
        <IconInfo icon="calendar" title="Tahun kelulusan" divided>{record.graduation_year}</IconInfo>
        <IconInfo icon="book" title="Jurusan" divided>{record.major}</IconInfo>
      </dl>
      {canWrite && <AlumniIdentityEditor record={record} onSaved={onSaved} />}
    </section>
    <section aria-labelledby="placement-heading" className="detail-card alumni-detail-card">
      <div className="detail-card-heading"><DetailSectionHeading id="placement-heading" icon="briefcase">Kondisi penempatan saat ini</DetailSectionHeading>{placement && <StatusBadge tone={tone(placement.status)}>{stateLabel(placement.status)}</StatusBadge>}</div>
      {placement ? <>
        <dl className="placement-detail-grid">
          <IconInfo icon="flag" title="Negara tujuan">{label(placement.destination_country)}</IconInfo>
          <IconInfo icon="briefcase" title="Status perolehan penempatan">{placementStateLabel(placement.placement_secured)}</IconInfo>
          {placement.placement_secured === true && <><IconInfo icon="building" title="LPK / Sending Organization / P3MI (Penyalur)" empty={!placement.placement_provider_name}>{placement.placement_provider_name ?? 'Belum dicatat'}</IconInfo><IconInfo icon="briefcase" title="Sektor pekerjaan" empty={!placement.work_sector}>{placement.work_sector ?? 'Belum dicatat'}</IconInfo><IconInfo icon="calendar" title="Rencana keberangkatan" empty={!placement.planned_departure}>{date(placement.planned_departure)}</IconInfo></>}
          {placement.placement_secured === null && <>{placement.work_sector && <IconInfo icon="briefcase" title="Sektor pekerjaan (data historis)">{placement.work_sector}</IconInfo>}{placement.planned_departure && <IconInfo icon="calendar" title="Rencana keberangkatan (data historis)">{date(placement.planned_departure)}</IconInfo>}</>}
          {placement.company_name && <IconInfo icon="building" title="Perusahaan/pemberi kerja (data historis)">{placement.company_name}</IconInfo>}
          <IconInfo icon="plane" title="Keberangkatan aktual" empty={!placement.actual_departure}>{date(placement.actual_departure)}</IconInfo>
          <IconInfo icon="clock" title="Mulai bekerja" empty={!placement.employment_start}>{date(placement.employment_start)}</IconInfo>
          <IconInfo icon="clipboard" title="Selesai kontrak" empty={!placement.contract_end_date}>{date(placement.contract_end_date)}</IconInfo>
        </dl>
        {canWrite && <AlumniPlacementEditor record={record} onSaved={onSaved} />}
      </> : <><p className="detail-empty-copy">{placements.length ? 'Terdapat penempatan terdahulu, tetapi tidak ada penempatan saat ini. Hubungi Admin Dinas untuk memeriksa data.' : 'Data penempatan belum tercatat. Data identitas alumni sudah tersimpan.'}</p>{canWrite && placements.length === 0 && <div className="initial-placement-editor"><InitialPlacementForm alumniId={record.id} onSaved={onSaved} /></div>}</>}
    </section>
    <AlumniHistory record={record} canWrite={canWrite} onSaved={onSaved} />
  </div>
}
function AlumniHistory({ record, canWrite, onSaved }: { record: AlumniFull; canWrite: boolean; onSaved: () => void }) {
  const placements = record.placements ?? (record.current_placement ? [record.current_placement] : [])
  const currentId = record.current_placement?.id
  const histories = record.status_histories ?? []
  const canAddNext = canWrite && record.current_placement && ['selesai_kontrak', 'batal_berangkat'].includes(record.current_placement.status ?? '')
  return <section aria-labelledby="history-heading" className="detail-card alumni-detail-card history-card">
    {canAddNext && <details className="next-placement"><summary>Daftarkan penempatan berikutnya</summary><p>Penempatan sebelumnya dan seluruh riwayat tetap tersimpan. Penempatan baru akan menjadi penempatan saat ini.</p><InitialPlacementForm alumniId={record.id} expectedCurrentId={record.current_placement?.id ?? null} title="Penempatan berikutnya" onSaved={onSaved} /></details>}
    <DetailSectionHeading id="history-heading" icon="history">Riwayat Status</DetailSectionHeading>
    <p className="history-supporting">Riwayat dikelompokkan per penempatan. Waktu ditampilkan dalam WIB.</p>
    {placements.length === 0 ? <p className="history-empty">Riwayat akan tersedia setelah penempatan awal dicatat.</p> : placements.map(placement => {
      const current = placement.id === currentId || Boolean(placement.is_current)
      const entries = histories.filter(entry => entry.placement_id === placement.id)
      return <section key={placement.id} aria-labelledby={`history-${placement.id}`} className="placement-history-group">
        <h3 id={`history-${placement.id}`}>{label(placement.destination_country)} · {placement.placement_provider_name || (placement.placement_secured === false ? 'Belum ada penempatan' : 'Penyalur belum dicatat')}</h3>
        <div className="placement-history-state"><span>{current ? 'Penempatan saat ini' : 'Penempatan terdahulu'}</span><StatusBadge tone={tone(placement.status)}>{stateLabel(placement.status)}</StatusBadge></div>
        <p className="placement-created">Dicatat {date(placement.created_at)}</p>
        <PlacementStatusHistory entries={entries} />
        {!current && <dl className="history-placement-details">
          <Info title="Status perolehan penempatan">{placementStateLabel(placement.placement_secured)}</Info>
          {placement.placement_secured !== false && <><Info title="LPK / Sending Organization / P3MI (Penyalur)">{placement.placement_provider_name || 'Belum dicatat'}</Info><Info title="Sektor pekerjaan">{placement.work_sector || 'Belum dicatat'}</Info><Info title="Rencana keberangkatan">{date(placement.planned_departure)}</Info></>}
          {placement.company_name && <Info title="Perusahaan/pemberi kerja (data historis)">{placement.company_name}</Info>}
          <Info title="Keberangkatan aktual">{date(placement.actual_departure)}</Info><Info title="Mulai bekerja">{date(placement.employment_start)}</Info><Info title="Selesai kontrak">{date(placement.contract_end_date)}</Info>
        </dl>}
      </section>
    })}
  </section>
}
function PlacementStatusHistory({ entries }: { entries: AlumniHistory[] }) {
  if (entries.length === 0) return <p className="history-empty">Belum ada riwayat status untuk penempatan ini.</p>
  return <ol className="placement-status-history" aria-label="Perubahan status, dari yang paling awal">{entries.map(entry => <li key={entry.id}>
    <div className="history-head"><strong>Status penempatan</strong><time dateTime={entry.changed_at}>{historyDate(entry.changed_at)}</time></div>
    <p>{stateLabel(entry.old_status)} <span aria-hidden="true">→</span><span className="sr-only"> menjadi </span> {stateLabel(entry.new_status)}</p>
    <small>Oleh {entry.actor_name || 'Pengguna tidak tersedia'}</small>
    {entry.note && <p className="history-note">{entry.note}</p>}
  </li>)}</ol>
}
function StudentDetail({ record, identityAction, editor, programActions, deleteAction }: { record: StudentFull; identityAction?: ReactNode; editor?: ReactNode; programActions?: ReactNode; deleteAction?: ReactNode }) {
  const histories = record.histories ?? []
  return <div className="alumni-detail-sections">
    <section aria-labelledby="student-identity-heading" className="detail-card alumni-detail-card">
      <DetailSectionHeading id="student-identity-heading" icon="user">Identitas murid</DetailSectionHeading>
      <dl className="!mt-5 !grid !grid-cols-1 gap-x-6 !gap-y-5 md:!grid-cols-2 xl:!grid-cols-3">
        <IconInfo icon="schoolBuilding" title="Sekolah">{record.school?.name ?? record.school_name}</IconInfo>
        <IconInfo icon="building" title="NPSN">{record.school?.npsn ?? record.school_npsn ?? 'Belum dicatat'}</IconInfo>
        <IconInfo icon="book" title="Konsentrasi keahlian">{record.skill_concentration}</IconInfo>
        <IconInfo icon="clipboard" title="Kelas">Kelas {record.grade}</IconInfo>
        <IconInfo icon="clipboard" title="Status KJP">{booleanLabel(record.kjp_status)}</IconInfo>
        <IconInfo icon="calendar" title="Tahun pendataan">{record.data_year}</IconInfo>
        <IconInfo icon="clipboard" title="Persetujuan wali" empty={consentLabel(record) === 'Belum dikonfirmasi'}>{consentLabel(record)}</IconInfo>
      </dl>
      {(identityAction || editor) && <div className="detail-editor">
        {identityAction && <div className="detail-editor-trigger">{identityAction}</div>}
        {editor}
      </div>}
    </section>

    <section aria-labelledby="student-program-heading" className="detail-card alumni-detail-card">
      <div className="detail-card-heading"><DetailSectionHeading id="student-program-heading" icon="briefcase">Pelatihan dan penempatan</DetailSectionHeading><StatusBadge tone={tone(record.training_status)}>{stateLabel(record.training_status)}</StatusBadge></div>
      <dl className="!mt-6 !grid !grid-cols-1 gap-x-6 !gap-y-5 md:!grid-cols-2 xl:!grid-cols-3">
        <IconInfo icon="book" title="Status pelatihan">{stateLabel(record.training_status)}</IconInfo>
        <IconInfo icon="building" title="LKP / Sending Organization / P3MI" empty={!record.provider_name}>{label(record.provider_name)}</IconInfo>
        <IconInfo icon="flag" title="Status penempatan">{stateLabel(record.placement_status)}</IconInfo>
        <IconInfo icon="flag" title="Negara penempatan" empty={!record.placement_country}>{label(record.placement_country)}</IconInfo>
        <IconInfo icon="calendar" title="Tanggal penempatan" empty={!record.placement_date}>{date(record.placement_date)}</IconInfo>
      </dl>
      {programActions && <div className="detail-editor"><div className="detail-editor-trigger">{programActions}</div></div>}
    </section>

    <section aria-labelledby="student-history-heading" className="detail-card alumni-detail-card history-card">
      <DetailSectionHeading id="student-history-heading" icon="history">Riwayat perubahan</DetailSectionHeading>
      <p className="history-supporting">Nilai sebelum dan sesudah ditampilkan berurutan. Waktu menggunakan WIB.</p>
      {histories.length === 0 ? <p className="history-empty">Belum ada riwayat perubahan yang tercatat.</p> : <ol className="placement-status-history" aria-label="Riwayat perubahan murid, dari yang paling awal">{histories.map(entry => <li key={entry.id}>
        <div className="history-head"><strong>{studentHistoryLabels[entry.change_type] ?? entry.change_type.replaceAll('_', ' ')}</strong><time dateTime={entry.changed_at}>{historyDate(entry.changed_at)}</time></div>
        <p>{studentHistoryValue(entry.change_type, entry.old_value)} <span aria-hidden="true">→</span><span className="sr-only"> menjadi </span> {studentHistoryValue(entry.change_type, entry.new_value)}</p>
        <small>Oleh {entry.actor_name || 'Pengguna tidak tersedia'}</small>
      </li>)}</ol>}
    </section>

    {deleteAction && <div className="flex justify-end border-t border-border pt-6">{deleteAction}</div>}
  </div>
}
