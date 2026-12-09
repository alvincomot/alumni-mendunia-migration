import { useCallback, useEffect, useRef, useState, type ReactElement, type Ref } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, GraduationCap, LoaderCircle, PlaneTakeoff } from 'lucide-react'
import { api, errorMessage, type User } from '../lib/api'
import type { AlumniFull } from './records'
import { countryNames } from '../lib/countries'
import { FormField as SharedFormField, FormStepper, PageHeader, RequestState, type FieldControlProps } from '../components/ui'
import { formatSummaryDate } from '../lib/dates'
import { RegistrationSummary, type SummaryGroup, type SummaryRow } from '../components/registration'

type Identity = Pick<AlumniFull, 'id' | 'full_name' | 'graduation_year' | 'major' | 'updated_at'>
type FieldErrors = Record<string, string>

function serverErrors(cause: unknown): FieldErrors {
  if (!axios.isAxiosError(cause) || cause.response?.status !== 422) return {}
  const errors = cause.response.data?.errors as Record<string, string[]> | undefined
  return errors ? Object.fromEntries(Object.entries(errors).map(([name, messages]) => [name, messages[0]])) : {}
}

function FormField({ id, label, title, error, children }: { id?: string; label?: string; title?: string; error?: string; children: ReactElement<FieldControlProps> }) {
  const text = label ?? title ?? 'Isian'
  const fieldId = id ?? `placement-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`
  return <SharedFormField id={fieldId} label={text} error={error}>{children}</SharedFormField>
}

type AlumniIdentitySummary = { full_name: string; graduation_year: string; major: string }
type AlumniPlacementSummary = {
  destination_country: string
  placement_secured: boolean
  status: string
  provider: string
  sector: string
  planned: string
  actual: string
  started: string
  ended: string
}

const emptyIdentitySummary: AlumniIdentitySummary = { full_name: '', graduation_year: '', major: '' }
const emptyPlacementSummary: AlumniPlacementSummary = {
  destination_country: '',
  placement_secured: false,
  status: 'persiapan_berangkat',
  provider: '',
  sector: '',
  planned: '',
  actual: '',
  started: '',
  ended: '',
}
const placementStatusLabels: Record<string, string> = {
  persiapan_berangkat: 'Persiapan berangkat',
  aktif_bekerja: 'Aktif bekerja',
  selesai_kontrak: 'Selesai kontrak',
  batal_berangkat: 'Batal berangkat',
}

export function AlumniIdentityForm({ initial, onSaved, onCancel, onSummaryChange }: { initial?: Identity; onSaved: (id: string) => void; onCancel?: () => void; onSummaryChange?: (summary: AlumniIdentitySummary) => void }) {
  const [name, setName] = useState(initial?.full_name ?? '')
  const [year, setYear] = useState(String(initial?.graduation_year ?? ''))
  const [major, setMajor] = useState(initial?.major ?? '')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const busy = useRef(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const yearRef = useRef<HTMLInputElement>(null)
  const majorRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    onSummaryChange?.({ full_name: name, graduation_year: year, major })
  }, [name, year, major, onSummaryChange])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const nextErrors: FieldErrors = {}
    if (!name.trim()) nextErrors.full_name = 'Nama lengkap wajib diisi.'
    if (!/^\d{4}$/.test(year) || Number(year) < 1990 || Number(year) > 2100) nextErrors.graduation_year = 'Tahun kelulusan tidak valid.'
    if (!major.trim()) nextErrors.major = 'Jurusan wajib diisi.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) { if (nextErrors.full_name) nameRef.current?.focus(); else if (nextErrors.graduation_year) yearRef.current?.focus(); else majorRef.current?.focus(); return }
    busy.current = true; setPending(true); setMessage('')
    const payload = { full_name: name.trim(), graduation_year: Number(year), major: major.trim(), ...(initial ? { expected_updated_at: initial.updated_at } : {}) }
    try {
      const { data } = initial ? await api.put<{ data: { id: string } }>(`/api/alumni/${initial.id}`, payload) : await api.post<{ data: { id: string } }>('/api/alumni', payload)
      onSaved(data.data.id)
    } catch (cause) { setErrors(serverErrors(cause)); setMessage(errorMessage(cause, 'Identitas alumni belum dapat disimpan.')) }
    finally { busy.current = false; setPending(false) }
  }

  return <form className="alumni-form" onSubmit={submit} aria-busy={pending}>
    <h2><GraduationCap size={21} aria-hidden="true" /> Identitas Alumni</h2>
    <FormField id="alumni-name" label="Nama lengkap (wajib)" error={errors.full_name}>
      <input ref={nameRef} value={name} onChange={event => setName(event.target.value)} maxLength={150} disabled={pending} placeholder="Nama lengkap sesuai data sekolah" />
    </FormField>
    <div className="form-two">
      <FormField id="alumni-year" label="Tahun kelulusan (wajib)" error={errors.graduation_year}>
        <input ref={yearRef} type="number" min="1990" max="2100" value={year} onChange={event => setYear(event.target.value)} disabled={pending} placeholder="Contoh: 2024" />
      </FormField>
      <FormField id="alumni-major" label="Jurusan (wajib)" error={errors.major}>
        <input ref={majorRef} value={major} onChange={event => setMajor(event.target.value)} maxLength={150} disabled={pending} placeholder="Tidak Boleh Disingkat. Contoh: Teknik Kendaraan Ringan" />
      </FormField>
    </div>
    {message && <p role="alert" className="form-error">{message}</p>}
    <div className="form-actions">
      <button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button>
      <button className="primary-button" type="submit" disabled={pending}>{pending && <LoaderCircle className="spin" size={17} aria-hidden="true" />}{pending ? 'Menyimpan...' : initial ? 'Simpan perubahan' : 'Lanjut ke penempatan'}</button>
    </div>
  </form>
}

export function InitialPlacementForm({ alumniId, onSaved, expectedCurrentId = null, title = 'Penempatan Awal', headingRef, onSummaryChange }: { alumniId: string; onSaved: () => void; expectedCurrentId?: string | null; title?: string; headingRef?: Ref<HTMLHeadingElement>; onSummaryChange?: (summary: AlumniPlacementSummary) => void }) {
  const [country, setCountry] = useState('')
  const [secured, setSecured] = useState(false)
  const [status, setStatus] = useState('persiapan_berangkat')
  const [provider, setProvider] = useState('')
  const [sector, setSector] = useState('')
  const [planned, setPlanned] = useState('')
  const [actual, setActual] = useState('')
  const [started, setStarted] = useState('')
  const [ended, setEnded] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    onSummaryChange?.({ destination_country: country, placement_secured: secured, status, provider, sector, planned, actual, started, ended })
  }, [country, secured, status, provider, sector, planned, actual, started, ended, onSummaryChange])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const nextErrors: FieldErrors = {}
    if (!countryNames.includes(country)) nextErrors.destination_country = 'Negara tujuan wajib dipilih.'
    if (status !== 'persiapan_berangkat' && !confirmed) nextErrors.confirm_existing_condition = 'Konfirmasi kondisi awal alumni.'
    if ((status === 'aktif_bekerja' || status === 'selesai_kontrak') && !actual) nextErrors.actual_departure = 'Tanggal keberangkatan wajib diisi.'
    if (status === 'selesai_kontrak' && !ended) nextErrors.contract_end_date = 'Tanggal selesai kontrak wajib diisi.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    busy.current = true; setPending(true); setMessage('')
    const payload = { expected_current_id: expectedCurrentId, destination_country: country, placement_secured: secured, status, placement_provider_name: secured ? provider.trim() || null : null, work_sector: secured ? sector.trim() || null : null, planned_departure: status === 'persiapan_berangkat' && secured ? planned || null : null, actual_departure: status === 'aktif_bekerja' || status === 'selesai_kontrak' ? actual || null : null, employment_start: status === 'aktif_bekerja' || status === 'selesai_kontrak' ? started || null : null, contract_end_date: status === 'selesai_kontrak' ? ended || null : null, confirm_existing_condition: confirmed }
    try { await api.post(`/api/alumni/${alumniId}/placements`, payload); onSaved() }
    catch (cause) { setErrors(serverErrors(cause)); setMessage(errorMessage(cause, 'Penempatan awal belum dapat disimpan. Identitas alumni sudah tersimpan.')) }
    finally { busy.current = false; setPending(false) }
  }

  return <form className="alumni-form" onSubmit={submit} aria-busy={pending}>
    <h2 ref={headingRef} tabIndex={headingRef ? -1 : undefined}><PlaneTakeoff size={21} aria-hidden="true" /> {title}</h2>
    <div className="form-two">
      <FormField title="Negara tujuan (wajib)" error={errors.destination_country}>
        <select aria-label="Negara tujuan (wajib)" value={country} onChange={event => setCountry(event.target.value)} disabled={pending}>
          <option value="">Pilih negara tujuan</option>
          {countryNames.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </FormField>
      <FormField title="Status awal (wajib)" error={errors.status}>
        <select aria-label="Status awal (wajib)" value={status} onChange={event => { setStatus(event.target.value); if (event.target.value !== 'persiapan_berangkat') setSecured(true) }} disabled={pending}>
          <option value="persiapan_berangkat">Persiapan berangkat</option>
          <option value="aktif_bekerja">Aktif bekerja</option>
          <option value="selesai_kontrak">Selesai kontrak</option>
          <option value="batal_berangkat">Batal berangkat</option>
        </select>
      </FormField>
    </div>
    <label className="consent-check"><input type="checkbox" checked={secured} onChange={event => setSecured(event.target.checked)} disabled={pending || status !== 'persiapan_berangkat'} />Sudah ada penempatan</label>
    {secured && <>
      <div className="form-two">
        <FormField title="LKP / SO / P3MI">
          <input aria-label="LKP / SO / P3MI" value={provider} onChange={event => setProvider(event.target.value)} maxLength={200} disabled={pending} placeholder="Masukkan nama lembaga penyalur" />
        </FormField>
        <FormField title="Sektor pekerjaan">
          <input aria-label="Sektor pekerjaan" value={sector} onChange={event => setSector(event.target.value)} maxLength={150} disabled={pending} placeholder="Contoh: Pertanian" />
        </FormField>
      </div>
      {status === 'persiapan_berangkat' && <FormField title="Rencana keberangkatan">
        <input aria-label="Rencana keberangkatan" type="date" value={planned} onChange={event => setPlanned(event.target.value)} disabled={pending} />
      </FormField>}
    </>}
    {(status === 'aktif_bekerja' || status === 'selesai_kontrak') && <div className="form-two">
      <FormField title="Keberangkatan aktual (wajib untuk aktif bekerja)" error={errors.actual_departure}>
        <input aria-label="Keberangkatan aktual" type="date" value={actual} onChange={event => setActual(event.target.value)} disabled={pending} />
      </FormField>
      <FormField title="Mulai bekerja">
        <input aria-label="Mulai bekerja" type="date" value={started} onChange={event => setStarted(event.target.value)} disabled={pending} />
      </FormField>
    </div>}
    {status === 'selesai_kontrak' && <FormField title="Tanggal selesai kontrak (wajib)" error={errors.contract_end_date}>
      <input aria-label="Tanggal selesai kontrak (wajib)" type="date" value={ended} onChange={event => setEnded(event.target.value)} disabled={pending} />
    </FormField>}
    {status !== 'persiapan_berangkat' && <div>
      <label className="consent-check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={pending} />Saya memastikan status awal sesuai kondisi alumni saat ini.</label>
      {errors.confirm_existing_condition && <p className="field-error" role="alert">{errors.confirm_existing_condition}</p>}
    </div>}
    {message && <p role="alert" className="form-error">{message}</p>}
    <div className="form-actions">
      <Link className="outline-button" to={`/dashboard/alumni/${alumniId}`}>Lihat identitas tersimpan</Link>
      <button className="primary-button" type="submit" disabled={pending}>{pending && <LoaderCircle className="spin" size={17} />}{pending ? 'Menyimpan...' : expectedCurrentId ? 'Simpan penempatan berikutnya' : 'Simpan penempatan awal'}</button>
    </div>
  </form>
}

export function AlumniRegistrationPage() {
  const navigate = useNavigate()
  const user = useOutletContext<User>()
  const [alumniId, setAlumniId] = useState<string | null>(null)
  const [identitySummary, setIdentitySummary] = useState<AlumniIdentitySummary>(emptyIdentitySummary)
  const [placementSummary, setPlacementSummary] = useState<AlumniPlacementSummary>(emptyPlacementSummary)
  const formShellRef = useRef<HTMLDivElement>(null)
  const placementHeadingRef = useRef<HTMLHeadingElement>(null)
  const handleIdentitySummary = useCallback((summary: AlumniIdentitySummary) => setIdentitySummary(summary), [])
  const handlePlacementSummary = useCallback((summary: AlumniPlacementSummary) => setPlacementSummary(summary), [])

  useEffect(() => {
    if (!alumniId) return
    formShellRef.current?.scrollIntoView({ block: 'start' })
  }, [alumniId])

  if (user.role !== 'petugas_sekolah') return <RequestState kind="permission" title="Akses ditolak" message="Hanya petugas sekolah yang dapat menambah alumni." />

  const groups: SummaryGroup[] = [{
    title: 'Identitas Alumni',
    icon: GraduationCap,
    rows: [
      { label: 'Nama lengkap', value: identitySummary.full_name.trim() },
      { label: 'Tahun kelulusan', value: identitySummary.graduation_year.trim() },
      { label: 'Jurusan', value: identitySummary.major.trim() },
    ],
  }]

  if (alumniId) {
    const placementRows: SummaryRow[] = [
      { label: 'Negara tujuan', value: placementSummary.destination_country },
      { label: 'Status awal', value: placementStatusLabels[placementSummary.status] ?? placementSummary.status },
      { label: 'Sudah ada penempatan', value: placementSummary.placement_secured ? 'Sudah' : 'Belum' },
    ]
    if (placementSummary.placement_secured) {
      placementRows.push(
        { label: 'LKP / SO / P3MI', value: placementSummary.provider.trim() },
        { label: 'Sektor pekerjaan', value: placementSummary.sector.trim() },
      )
      if (placementSummary.status === 'persiapan_berangkat') placementRows.push({ label: 'Rencana keberangkatan', value: formatSummaryDate(placementSummary.planned) })
      if (placementSummary.status === 'aktif_bekerja' || placementSummary.status === 'selesai_kontrak') {
        placementRows.push(
          { label: 'Keberangkatan aktual', value: formatSummaryDate(placementSummary.actual) },
          { label: 'Mulai bekerja', value: formatSummaryDate(placementSummary.started) },
        )
      }
      if (placementSummary.status === 'selesai_kontrak') placementRows.push({ label: 'Tanggal selesai kontrak', value: formatSummaryDate(placementSummary.ended) })
    }
    groups.push({ title: 'Penempatan Awal', icon: PlaneTakeoff, rows: placementRows })
  }

  return <section className="registration-page">
    <Link to="/dashboard/alumni" className="back-link"><ArrowLeft size={17} aria-hidden="true" /> Kembali ke daftar alumni</Link>
    <PageHeader title="Tambah Alumni" context="Lengkapi identitas dan penempatan awal dalam dua langkah." />
    <div className="registration-workspace">
      <div className="student-form-shell" ref={formShellRef}>
        <FormStepper label="Tahapan penambahan alumni" steps={['Identitas Alumni', 'Penempatan Awal']} currentStep={alumniId ? 2 : 1} />
        {alumniId
          ? <InitialPlacementForm alumniId={alumniId} headingRef={placementHeadingRef} onSaved={() => navigate(`/dashboard/alumni/${alumniId}`, { replace: true })} onSummaryChange={handlePlacementSummary} />
          : <AlumniIdentityForm onSaved={setAlumniId} onCancel={() => navigate('/dashboard/alumni')} onSummaryChange={handleIdentitySummary} />}
      </div>
      <RegistrationSummary step={alumniId ? 2 : 1} totalSteps={2} groups={groups} />
    </div>
  </section>
}
