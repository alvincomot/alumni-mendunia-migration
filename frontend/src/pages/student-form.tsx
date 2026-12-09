import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { useController, useForm, useWatch, type Path } from 'react-hook-form'
import { z } from 'zod'
import axios from 'axios'
import { ArrowLeft, BookOpen, BriefcaseBusiness, LoaderCircle, UserRound } from 'lucide-react'
import { api, errorMessage, type User } from '../lib/api'
import type { StudentFull } from './records'
import countries from '../lib/countries.json'
import { FormField, FormStepper, Modal, ModalClose, PageHeader, RequestState, type FieldControlProps } from '../components/ui'
import { formatSummaryDate } from '../lib/dates'
import { RegistrationSummary, type SummaryGroup, type SummaryRow } from '../components/registration'

type StudentFields = {
  full_name: string; skill_concentration: string; grade: string; kjp_status: string; data_year: string
  training_status: string; provider_name: string; placement_status: string; placement_country: string; placement_date: string; parent_consent: boolean
}
type StudentPlacementFields = Pick<StudentFields, 'provider_name' | 'placement_status' | 'placement_country' | 'placement_date'>
const names = Object.values(countries).sort((a, b) => a.localeCompare(b, 'id'))
const identitySchema = z.object({
  full_name: z.string().trim().min(1, 'Nama murid wajib diisi.').max(150),
  skill_concentration: z.string().trim().min(1, 'Konsentrasi keahlian wajib diisi.').max(150),
  grade: z.enum(['10', '11', '12', '13'], 'Kelas wajib dipilih.'),
  kjp_status: z.enum(['ya', 'tidak'], 'Status KJP wajib dipilih.'),
  data_year: z.string().regex(/^\d{4}$/, 'Tahun pendataan harus empat digit.').refine(value => Number(value) >= 2000 && Number(value) <= 2100, 'Tahun pendataan harus antara 2000 dan 2100.'),
})
const formSchema = identitySchema.extend({
  training_status: z.enum(['belum_pelatihan', 'aktif_pelatihan', 'selesai_pelatihan']),
  provider_name: z.string().trim().min(1, 'Nama LKP / SO / P3MI wajib diisi.').max(200),
  placement_status: z.enum(['belum', 'sudah']),
  placement_country: z.string(),
  placement_date: z.string(),
  parent_consent: z.boolean(),
}).superRefine((value, context) => {
  if (!value.parent_consent) context.addIssue({ code: 'custom', path: ['parent_consent'], message: 'Persetujuan orang tua/wali wajib dikonfirmasi.' })
  if (value.placement_status === 'sudah') {
    if (!names.includes(value.placement_country)) context.addIssue({ code: 'custom', path: ['placement_country'], message: 'Negara penempatan wajib dipilih.' })
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.placement_date) || Number.isNaN(Date.parse(value.placement_date))) context.addIssue({ code: 'custom', path: ['placement_date'], message: 'Tanggal penempatan wajib diisi.' })
  }
})
const placementSchema = z.object({
  provider_name: z.string().trim().min(1, 'Nama LKP / SO / P3MI wajib diisi.').max(200),
  placement_status: z.enum(['belum', 'sudah']),
  placement_country: z.string(),
  placement_date: z.string(),
}).superRefine((value, context) => {
  if (value.placement_status !== 'sudah') return
  if (!names.includes(value.placement_country)) context.addIssue({ code: 'custom', path: ['placement_country'], message: 'Negara penempatan wajib dipilih.' })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.placement_date) || Number.isNaN(Date.parse(value.placement_date))) context.addIssue({ code: 'custom', path: ['placement_date'], message: 'Tanggal penempatan wajib diisi.' })
})
const trainingStatusLabels: Record<string, string> = {
  belum_pelatihan: 'Belum Pelatihan',
  aktif_pelatihan: 'Aktif Pelatihan',
  selesai_pelatihan: 'Sudah Selesai Pelatihan',
}

function valuesFromRecord(record?: StudentFull): StudentFields {
  return { full_name: record?.full_name ?? '', skill_concentration: record?.skill_concentration ?? '', grade: String(record?.grade ?? 10), kjp_status: record?.kjp_status === null || record?.kjp_status === undefined ? '' : record.kjp_status === true || record.kjp_status === 1 || record.kjp_status === '1' ? 'ya' : 'tidak', data_year: String(record?.data_year ?? new Date().getFullYear()), training_status: record?.training_status ?? 'belum_pelatihan', provider_name: record?.provider_name ?? '', placement_status: record?.placement_status ?? 'belum', placement_country: record?.placement_country ?? '', placement_date: record?.placement_date ?? '', parent_consent: Boolean(record?.parent_consent) }
}
function Field({ label, error, children }: { label: string; error?: string; children: ReactElement<FieldControlProps> }) {
  const id = `student-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`
  return <FormField id={id} label={label} error={error}>{children}</FormField>
}

export function StudentForm({ initial, onSaved, onCancel }: { initial?: StudentFull; onSaved?: () => void; onCancel?: () => void }) {
  const navigate = useNavigate()
  const user = useOutletContext<User>()
  const [step, setStep] = useState<1 | 2>(1)
  const [pending, setPending] = useState(false)
  const [clearPlacementOpen, setClearPlacementOpen] = useState(false)
  const [message, setMessage] = useState('')
  const busy = useRef(false)
  const formShellRef = useRef<HTMLDivElement>(null)
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const hasChangedStep = useRef(false)
  const { register, control, getValues, setValue, setError, clearErrors, formState: { errors } } = useForm<StudentFields>({ defaultValues: valuesFromRecord(initial) })
  const placementStatus = useWatch({ control, name: 'placement_status' })
  const watchedValues = useWatch({ control }) as Partial<StudentFields> | undefined
  const summaryValues = { ...valuesFromRecord(initial), ...watchedValues }
  const { field: placementStatusField } = useController({ control, name: 'placement_status' })
  useEffect(() => {
    if (!hasChangedStep.current) {
      hasChangedStep.current = true
      return
    }
    formShellRef.current?.scrollIntoView({ block: 'start' })
    stepHeadingRef.current?.focus({ preventScroll: true })
  }, [step])
  if (user.role !== 'petugas_sekolah') return <RequestState kind="permission" title="Akses ditolak" message="Hanya petugas sekolah yang dapat mengubah data murid." />
  function applyIssues(issues: z.core.$ZodIssue[]) {
    issues.forEach((issue, index) => setError(issue.path.join('.') as Path<StudentFields>, { message: issue.message }, { shouldFocus: index === 0 }))
  }
  function nextStep() {
    clearErrors(); setMessage('')
    const parsed = identitySchema.safeParse(getValues())
    if (!parsed.success) { applyIssues(parsed.error.issues); return }
    setStep(2)
  }
  function changePlacementStatus(next: string) {
    const hasPlacementValues = Boolean(getValues('placement_country') || getValues('placement_date'))
    if (next === 'belum' && initial && hasPlacementValues) {
      setClearPlacementOpen(true)
      return
    }
    placementStatusField.onChange(next)
    if (next === 'belum') {
      setValue('placement_country', '')
      setValue('placement_date', '')
    }
  }
  function confirmPlacementClear() {
    placementStatusField.onChange('belum')
    setValue('placement_country', '')
    setValue('placement_date', '')
    setClearPlacementOpen(false)
  }
  async function submit() {
    if (busy.current) return
    clearErrors(); setMessage('')
    const parsed = formSchema.safeParse(getValues())
    if (!parsed.success) {
      applyIssues(parsed.error.issues)
      if (parsed.error.issues.some(issue => ['full_name', 'skill_concentration', 'grade', 'kjp_status', 'data_year'].includes(String(issue.path[0])))) setStep(1)
      return
    }
    const value = parsed.data
    const payload = {
      full_name: value.full_name, skill_concentration: value.skill_concentration, grade: Number(value.grade), kjp_status: value.kjp_status === 'ya', data_year: Number(value.data_year),
      training_status: value.training_status, provider_name: value.provider_name, placement_status: value.placement_status,
      placement_country: value.placement_status === 'sudah' ? value.placement_country : null,
      placement_date: value.placement_status === 'sudah' ? value.placement_date : null,
      ...(initial ? { expected_updated_at: initial.updated_at } : { parent_consent: true }),
    }
    busy.current = true; setPending(true)
    try {
      if (initial) {
        await api.put(`/api/active-students/${initial.id}`, payload)
        onSaved?.()
      } else {
        const { data } = await api.post<{ data: { id: string } }>('/api/active-students', payload)
        navigate(`/dashboard/murid-aktif/${data.data.id}`, { replace: true })
      }
    } catch (cause) {
      if (axios.isAxiosError(cause) && cause.response?.status === 422 && cause.response.data?.errors) {
        const issues = cause.response.data.errors as Record<string, string[]>
        Object.entries(issues).forEach(([field, messages]) => setError(field as Path<StudentFields>, { message: messages[0] }))
        if (Object.keys(issues).some(field => ['full_name', 'skill_concentration', 'grade', 'kjp_status', 'data_year'].includes(field))) setStep(1)
      } else setMessage(errorMessage(cause, 'Data murid belum dapat disimpan.'))
    } finally { busy.current = false; setPending(false) }
  }

  const identityRows: SummaryRow[] = [
    { label: 'Nama murid', value: summaryValues.full_name.trim() },
    { label: 'Konsentrasi keahlian', value: summaryValues.skill_concentration.trim() },
    { label: 'Kelas', value: summaryValues.grade ? `Kelas ${summaryValues.grade}` : '' },
    { label: 'Status KJP', value: summaryValues.kjp_status === 'ya' ? 'Ya' : summaryValues.kjp_status === 'tidak' ? 'Tidak' : '' },
    { label: 'Tahun pendataan', value: summaryValues.data_year.trim() },
  ]
  const summaryGroups: SummaryGroup[] = [{ title: 'Identitas Murid', icon: UserRound, rows: identityRows }]
  if (step === 2) {
    const placementRows: SummaryRow[] = [
      { label: 'Status pelatihan', value: trainingStatusLabels[summaryValues.training_status] ?? '' },
      { label: 'Nama LKP / SO / P3MI', value: summaryValues.provider_name.trim() },
      { label: 'Sudah ada penempatan', value: summaryValues.placement_status === 'sudah' ? 'Sudah' : summaryValues.placement_status === 'belum' ? 'Belum' : '' },
    ]
    if (summaryValues.placement_status === 'sudah') {
      placementRows.push(
        { label: 'Negara penempatan', value: summaryValues.placement_country },
        { label: 'Tanggal penempatan', value: formatSummaryDate(summaryValues.placement_date) },
      )
    }
    summaryGroups.push({ title: 'Pelatihan dan Penempatan', icon: BriefcaseBusiness, rows: placementRows })
  }

  const formCard = <div className="student-form-shell" ref={formShellRef}>
    <FormStepper label="Tahap formulir" steps={['Identitas Murid', 'Pelatihan dan Penempatan']} currentStep={step} />
    <Modal open={clearPlacementOpen} onOpenChange={setClearPlacementOpen} title="Hapus data penempatan?" description="Status akan diubah menjadi Belum. Negara dan tanggal penempatan yang sudah tersimpan akan dihapus."><div className="dialog-actions"><ModalClose asChild><button className="outline-button" type="button">Batal</button></ModalClose><button className="danger-button" type="button" onClick={confirmPlacementClear}>Ubah dan hapus data</button></div></Modal>
    {step === 1 ? <div className="form-section">
      <h2 ref={stepHeadingRef} tabIndex={-1}><BookOpen size={21} aria-hidden="true" /> Identitas Murid</h2>
      <div className="form-fields">
        <Field label="Nama murid (wajib)" error={errors.full_name?.message}>
          <input {...register('full_name')} maxLength={150} placeholder="Nama lengkap sesuai data sekolah" />
        </Field>
        <div className="form-two">
          <Field label="Konsentrasi keahlian (wajib)" error={errors.skill_concentration?.message}>
            <input {...register('skill_concentration')} maxLength={150} placeholder="Tidak Boleh Disingkat. Contoh: Teknik Kendaraan Ringan" />
          </Field>
          <Field label="Kelas (wajib)" error={errors.grade?.message}>
            <select {...register('grade')}>{[10, 11, 12, 13].map(grade => <option key={grade} value={grade}>Kelas {grade}</option>)}</select>
          </Field>
        </div>
        <div className="form-two">
          <Field label="Status KJP (wajib)" error={errors.kjp_status?.message}>
            <select {...register('kjp_status')}><option value="">Pilih status KJP</option><option value="ya">Ya</option><option value="tidak">Tidak</option></select>
          </Field>
          <Field label="Tahun Pendataan (wajib)" error={errors.data_year?.message}>
            <input type="number" min="2000" max="2100" readOnly={Boolean(initial)} {...register('data_year')} />
          </Field>
        </div>
      </div>
      <div className="form-actions">
        {initial ? <button className="outline-button" type="button" onClick={onCancel}>Batal</button> : <Link className="outline-button" to="/dashboard/murid-aktif">Batal</Link>}
        <button className="primary-button" type="button" onClick={nextStep}>Lanjut ke pelatihan</button>
      </div>
    </div> : <div className="form-section">
      <h2 ref={stepHeadingRef} tabIndex={-1}><BriefcaseBusiness size={21} aria-hidden="true" /> Pelatihan dan Penempatan</h2>
      <div className="form-fields">
        <div className="form-two">
          <Field label="Status pelatihan (wajib)" error={errors.training_status?.message}>
            <select {...register('training_status')}><option value="belum_pelatihan">Belum Pelatihan</option><option value="aktif_pelatihan">Aktif Pelatihan</option><option value="selesai_pelatihan">Sudah Selesai Pelatihan</option></select>
          </Field>
          <Field label="Nama LKP / SO / P3MI (wajib)" error={errors.provider_name?.message}>
            <input {...register('provider_name')} maxLength={200} placeholder="Masukkan nama lembaga penyalur" />
          </Field>
        </div>
        <div className="field">
          <label className="consent-check">
            <input type="checkbox" checked={placementStatus === 'sudah'} onChange={event => changePlacementStatus(event.target.checked ? 'sudah' : 'belum')} aria-invalid={Boolean(errors.placement_status) || undefined} aria-describedby={errors.placement_status ? 'student-form-placement-status-error' : undefined} />
            Sudah ada penempatan
          </label>
          {errors.placement_status?.message && <p className="field-error" id="student-form-placement-status-error" role="alert">{errors.placement_status.message}</p>}
        </div>
        {placementStatus === 'sudah' && <div className="form-two form-two-date">
          <Field label="Negara penempatan (wajib)" error={errors.placement_country?.message}>
            <select {...register('placement_country')}><option value="">Pilih negara tujuan</option>{names.map(name => <option key={name} value={name}>{name}</option>)}</select>
          </Field>
          <Field label="Tanggal penempatan (wajib)" error={errors.placement_date?.message}>
            <input type="date" {...register('placement_date')} />
          </Field>
        </div>}
        {!initial && <div className="field">
          <span className="field-title" id="parent-consent-label">Persetujuan orang tua/wali</span>
          <label className="consent-check"><input type="checkbox" {...register('parent_consent')} aria-labelledby="parent-consent-label" aria-invalid={Boolean(errors.parent_consent) || undefined} aria-describedby={errors.parent_consent ? 'parent-consent-error' : undefined} />Saya menyatakan bahwa murid ini telah memperoleh persetujuan dari orang tua/wali untuk mengikuti program persiapan kerja ke luar negeri.</label>
          {errors.parent_consent?.message && <p className="field-error" id="parent-consent-error" role="alert">{errors.parent_consent.message}</p>}
        </div>}
      </div>
      {message && <p className="form-error" role="alert">{message}</p>}
      <div className="form-actions">
        <button className="outline-button" type="button" onClick={() => setStep(1)} disabled={pending}>Kembali ke identitas</button>
        <button className="primary-button" type="button" onClick={() => void submit()} disabled={pending}>{pending && <LoaderCircle className="spin" size={17} aria-hidden="true" />}{pending ? 'Menyimpan...' : initial ? 'Simpan perubahan' : 'Simpan Murid'}</button>
      </div>
    </div>}
  </div>

  if (initial) return formCard
  return <div className="registration-workspace">
    {formCard}
    <RegistrationSummary step={step} totalSteps={2} groups={summaryGroups} />
  </div>
}

export function StudentPlacementForm({ initial, onSaved, onCancel }: { initial: StudentFull; onSaved: () => void; onCancel: () => void }) {
  const [pending, setPending] = useState(false)
  const [clearPlacementOpen, setClearPlacementOpen] = useState(false)
  const [message, setMessage] = useState('')
  const busy = useRef(false)
  const { register, control, getValues, setValue, setError, clearErrors, formState: { errors } } = useForm<StudentPlacementFields>({
    defaultValues: {
      provider_name: initial.provider_name ?? '',
      placement_status: initial.placement_status ?? 'belum',
      placement_country: initial.placement_country ?? '',
      placement_date: initial.placement_date ?? '',
    },
  })
  const placementStatus = useWatch({ control, name: 'placement_status' })
  const { field: placementStatusField } = useController({ control, name: 'placement_status' })

  function changePlacementStatus(next: string) {
    const hasPlacementValues = Boolean(getValues('placement_country') || getValues('placement_date'))
    if (next === 'belum' && hasPlacementValues) {
      setClearPlacementOpen(true)
      return
    }
    placementStatusField.onChange(next)
  }

  function confirmPlacementClear() {
    placementStatusField.onChange('belum')
    setValue('placement_country', '')
    setValue('placement_date', '')
    setClearPlacementOpen(false)
  }

  async function submit() {
    if (busy.current) return
    clearErrors()
    setMessage('')
    const parsed = placementSchema.safeParse(getValues())
    if (!parsed.success) {
      parsed.error.issues.forEach((issue, index) => setError(issue.path.join('.') as Path<StudentPlacementFields>, { message: issue.message }, { shouldFocus: index === 0 }))
      return
    }

    const value = parsed.data
    busy.current = true
    setPending(true)
    try {
      await api.put(`/api/active-students/${initial.id}`, {
        full_name: initial.full_name,
        skill_concentration: initial.skill_concentration,
        grade: Number(initial.grade),
        kjp_status: initial.kjp_status === true || initial.kjp_status === 1 || initial.kjp_status === '1' || initial.kjp_status === 'true',
        data_year: Number(initial.data_year),
        training_status: initial.training_status,
        provider_name: value.provider_name,
        placement_status: value.placement_status,
        placement_country: value.placement_status === 'sudah' ? value.placement_country : null,
        placement_date: value.placement_status === 'sudah' ? value.placement_date : null,
        expected_updated_at: initial.updated_at,
      })
      onSaved()
    } catch (cause) {
      if (axios.isAxiosError(cause) && cause.response?.status === 422 && cause.response.data?.errors) {
        const issues = cause.response.data.errors as Record<string, string[]>
        Object.entries(issues).forEach(([field, messages]) => {
          if (field in getValues()) setError(field as Path<StudentPlacementFields>, { message: messages[0] })
          else setMessage(messages[0])
        })
      } else setMessage(errorMessage(cause, 'Data penempatan belum dapat disimpan.'))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <form className="alumni-form placement-edit-form" aria-label="Edit penempatan murid" aria-busy={pending} onSubmit={event => { event.preventDefault(); void submit() }}>
    <Modal open={clearPlacementOpen} onOpenChange={setClearPlacementOpen} title="Hapus data penempatan?" description="Status akan diubah menjadi Belum. Negara dan tanggal penempatan yang sudah tersimpan akan dihapus."><div className="dialog-actions"><ModalClose asChild><button className="outline-button" type="button">Batal</button></ModalClose><button className="danger-button" type="button" onClick={confirmPlacementClear}>Ubah dan hapus data</button></div></Modal>
    <div className="form-fields">
      <div className="form-two">
        <Field label="LKP / SO / P3MI (wajib)" error={errors.provider_name?.message}><input {...register('provider_name')} maxLength={200} disabled={pending} /></Field>
        <div className="field">
          <label className="consent-check">
            <input type="checkbox" id="student-placement-status" checked={placementStatus === 'sudah'} onChange={event => changePlacementStatus(event.target.checked ? 'sudah' : 'belum')} disabled={pending} aria-invalid={Boolean(errors.placement_status) || undefined} aria-describedby={errors.placement_status ? 'student-placement-status-error' : undefined} />
            Sudah ada penempatan
          </label>
          {errors.placement_status?.message && <p className="field-error" id="student-placement-status-error" role="alert">{errors.placement_status.message}</p>}
        </div>
      </div>
      {placementStatus === 'sudah' && <div className="form-two form-two-date"><Field label="Negara penempatan (wajib)" error={errors.placement_country?.message}><select {...register('placement_country')} disabled={pending}><option value="">Pilih negara tujuan</option>{names.map(name => <option key={name} value={name}>{name}</option>)}</select></Field><Field label="Tanggal penempatan (wajib)" error={errors.placement_date?.message}><input type="date" {...register('placement_date')} disabled={pending} /></Field></div>}
    </div>
    {message && <p className="form-error" role="alert">{message}</p>}
    <div className="form-actions"><button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button><button className="primary-button" type="submit" disabled={pending}>{pending && <LoaderCircle className="spin" size={17} aria-hidden="true" />}{pending ? 'Menyimpan...' : 'Simpan penempatan'}</button></div>
  </form>
}

export function StudentRegistrationPage() {
  return <section className="registration-page"><Link to="/dashboard/murid-aktif" className="back-link"><ArrowLeft size={17} aria-hidden="true" /> Kembali ke daftar murid</Link><PageHeader title="Tambah Murid Aktif" context="Lengkapi identitas, pelatihan, dan penempatan dalam dua langkah." /><StudentForm /></section>
}
