import { useRef, useState } from 'react'
import axios from 'axios'
import { api, errorMessage } from '../lib/api'
import type { AlumniFull, Placement } from './records'
import { AlumniIdentityForm } from './alumni-form'
import { countryNames } from '../lib/countries'
import { Modal, ModalClose } from '../components/ui'

type Action = 'aktif_bekerja' | 'batal_berangkat' | 'selesai_kontrak'
const actionLabels: Record<Action, string> = {
  aktif_bekerja: 'Konfirmasi Berangkat',
  batal_berangkat: 'Batalkan Keberangkatan',
  selesai_kontrak: 'Selesaikan Kontrak',
}

type StatusActionProps = {
  placement: Placement
  alumniName: string
  context: 'list' | 'detail'
  onSaved: () => void
  autoOpen?: boolean
}

export function AlumniStatusAction({ placement, alumniName, context, onSaved, autoOpen = false }: StatusActionProps) {
  const target: Action | null = context === 'list'
    ? placement.status === 'persiapan_berangkat' ? 'aktif_bekerja' : null
    : placement.status === 'persiapan_berangkat'
      ? 'batal_berangkat'
      : placement.status === 'aktif_bekerja'
        ? 'selesai_kontrak'
        : null
  const [open, setOpen] = useState(autoOpen)
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  if (!target) return null

  function close() {
    if (pending) return
    setOpen(false)
    setDate('')
    setNote('')
    setError('')
    setFieldError('')
  }

  async function submitStatus() {
    if (busy.current) return
    if ((target === 'aktif_bekerja' || target === 'selesai_kontrak') && !date) {
      setFieldError(target === 'aktif_bekerja' ? 'Tanggal keberangkatan wajib diisi.' : 'Tanggal selesai kontrak wajib diisi.')
      return
    }
    busy.current = true
    setPending(true)
    setError('')
    setFieldError('')
    const payload = {
      expected_status: placement.status,
      new_status: target,
      note: note.trim() || null,
      ...(target === 'aktif_bekerja' ? { actual_departure: date } : {}),
      ...(target === 'selesai_kontrak' ? { contract_end_date: date } : {}),
    }
    try {
      await api.patch(`/api/placements/${placement.id}/status`, payload)
      close()
      onSaved()
    } catch (cause) {
      if (axios.isAxiosError(cause) && cause.response?.status === 422) {
        const errors = cause.response.data?.errors as Record<string, string[]> | undefined
        setFieldError(errors?.actual_departure?.[0] ?? errors?.contract_end_date?.[0] ?? '')
      }
      setError(errorMessage(cause, 'Status belum dapat diperbarui.'))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  const impact = target === 'batal_berangkat'
    ? 'Pembatalan mengakhiri penempatan ini. Data alumni dan riwayat tetap tersimpan.'
    : target === 'selesai_kontrak'
      ? 'Penempatan ini akan ditandai selesai dan tetap menjadi penempatan yang dipantau.'
      : 'Pastikan alumni sudah benar-benar berangkat sebelum mengonfirmasi.'
  const actionClass = target === 'batal_berangkat' ? 'danger-button' : 'transition-button'

  return <>
    <button className={actionClass} type="button" aria-label={`${actionLabels[target]}: ${alumniName}`} onClick={() => setOpen(true)}>{actionLabels[target]}</button>
    <Modal open={open} onOpenChange={next => { if (!next) close(); else setOpen(true) }} title={actionLabels[target]} description={`${alumniName}: perubahan status akan dicatat dalam riwayat. ${impact}`}>
      {(target === 'aktif_bekerja' || target === 'selesai_kontrak') && <div className="field">
        <label htmlFor={`status-date-${placement.id}`}>{target === 'aktif_bekerja' ? 'Tanggal keberangkatan aktual (wajib)' : 'Tanggal selesai kontrak (wajib)'}</label>
        <input id={`status-date-${placement.id}`} type="date" value={date} onChange={event => { setDate(event.target.value); setFieldError('') }} disabled={pending} aria-invalid={Boolean(fieldError) || undefined} aria-describedby={fieldError ? `status-date-error-${placement.id}` : undefined} />
        {fieldError && <p className="field-error" id={`status-date-error-${placement.id}`} role="alert">{fieldError}</p>}
      </div>}
      <div className="field"><label htmlFor={`status-note-${placement.id}`}>Catatan (opsional, maksimal 500 karakter)</label><textarea id={`status-note-${placement.id}`} value={note} onChange={event => setNote(event.target.value)} maxLength={500} rows={3} disabled={pending} /></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><ModalClose asChild><button className="outline-button" type="button" disabled={pending}>Kembali</button></ModalClose><button className={actionClass} type="button" onClick={() => void submitStatus()} disabled={pending}>{pending ? 'Menyimpan...' : actionLabels[target]}</button></div>
    </Modal>
  </>
}

export function AlumniListStatusAction({ alumniId, alumniName, status, onSaved }: { alumniId: string; alumniName: string; status: string | null; onSaved: () => void }) {
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  if (status !== 'persiapan_berangkat') return null
  if (placement) return <AlumniStatusAction placement={placement} alumniName={alumniName} context="list" onSaved={onSaved} autoOpen />
  async function loadPlacement() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const response = await api.get<{ data: AlumniFull }>(`/api/alumni/${alumniId}`)
      if (!response.data.data.current_placement) throw new Error('Penempatan aktif tidak ditemukan.')
      setPlacement(response.data.data.current_placement)
    } catch (cause) {
      setError(errorMessage(cause, 'Aksi belum dapat dimuat. Coba kembali.'))
    } finally {
      setPending(false)
    }
  }
  return <div className="list-status-action">
    <button className="transition-button" type="button" disabled={pending} onClick={() => void loadPlacement()}>{pending ? 'Memuat...' : 'Konfirmasi Berangkat'}</button>
    {error && <p className="table-action-error" role="alert">{error}</p>}
  </div>
}

export function AlumniIdentityEditor({ record, onSaved }: { record: AlumniFull; onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const regionRef = useRef<HTMLDivElement>(null)
  function toggle() {
    const next = !open
    setOpen(next)
    requestAnimationFrame(() => (next ? regionRef.current : triggerRef.current)?.focus())
  }
  function close(saved = false) {
    setOpen(false)
    if (saved) onSaved()
    requestAnimationFrame(() => triggerRef.current?.focus())
  }
  return <div className="detail-editor">
    <div className="detail-editor-trigger"><button ref={triggerRef} className="outline-button" type="button" aria-expanded={open} aria-controls="alumni-identity-editor" onClick={toggle}>Edit identitas alumni</button></div>
    {open && <div ref={regionRef} id="alumni-identity-editor" className="inline-editor" role="region" aria-label="Edit identitas alumni" tabIndex={-1}><AlumniIdentityForm initial={record} onSaved={() => close(true)} onCancel={() => close()} /></div>}
  </div>
}

export function AlumniPlacementEditor({ record, onSaved }: { record: AlumniFull; onSaved: () => void }) {
  const placement = record.current_placement
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const regionRef = useRef<HTMLDivElement>(null)
  if (!placement) return null
  function toggle() {
    const next = !open
    setOpen(next)
    requestAnimationFrame(() => (next ? regionRef.current : triggerRef.current)?.focus())
  }
  function close(saved = false) {
    setOpen(false)
    if (saved) onSaved()
    requestAnimationFrame(() => triggerRef.current?.focus())
  }
  return <div className="placement-editor">
    <div className="placement-actions"><span className="placement-action-spacer" aria-hidden="true" /><div className="placement-status-action"><AlumniStatusAction placement={placement} alumniName={record.full_name} context="detail" onSaved={onSaved} /></div><button ref={triggerRef} className="outline-button" type="button" aria-expanded={open} aria-controls="alumni-placement-editor" onClick={toggle}>Edit penempatan</button></div>
    {open && <div ref={regionRef} id="alumni-placement-editor" className="inline-editor" role="region" aria-label="Edit penempatan alumni" tabIndex={-1}><PlacementEditForm placement={placement} onSaved={() => close(true)} onCancel={() => close()} /></div>}
  </div>
}

function PlacementEditForm({ placement, onSaved, onCancel }: { placement: Placement; onSaved: () => void; onCancel: () => void }) {
  const dateOnly = (value?: string | null) => value?.slice(0, 10) ?? ''
  const [country, setCountry] = useState(placement.destination_country ?? '')
  const [secured, setSecured] = useState(Boolean(placement.placement_secured))
  const [provider, setProvider] = useState(placement.placement_provider_name ?? '')
  const [sector, setSector] = useState(placement.work_sector ?? '')
  const [planned, setPlanned] = useState(dateOnly(placement.planned_departure))
  const [actual, setActual] = useState(dateOnly(placement.actual_departure))
  const [started, setStarted] = useState(dateOnly(placement.employment_start))
  const [ended, setEnded] = useState(dateOnly(placement.contract_end_date))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const working = placement.status === 'aktif_bekerja' || placement.status === 'selesai_kontrak'
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    if (!countryNames.includes(country)) { setError('Negara tujuan wajib dipilih.'); return }
    if (working && !actual) { setError('Tanggal keberangkatan aktual wajib diisi.'); return }
    if (placement.status === 'selesai_kontrak' && !ended) { setError('Tanggal selesai kontrak wajib diisi.'); return }
    busy.current = true
    setPending(true)
    setError('')
    const payload = {
      expected_updated_at: placement.updated_at,
      destination_country: country,
      placement_secured: secured,
      placement_provider_name: secured ? provider.trim() || null : null,
      work_sector: secured ? sector.trim() || null : null,
      planned_departure: planned || null,
      actual_departure: working ? actual || null : null,
      employment_start: working ? started || null : null,
      contract_end_date: placement.status === 'selesai_kontrak' ? ended || null : null,
    }
    try { await api.put(`/api/placements/${placement.id}`, payload); onSaved() }
    catch (cause) { setError(errorMessage(cause, 'Perubahan penempatan belum dapat disimpan.')) }
    finally { busy.current = false; setPending(false) }
  }
  return <form className="alumni-form placement-edit-form" onSubmit={submit} aria-busy={pending} noValidate>
    <p className="supporting">Status tetap {placement.status ? placement.status.replaceAll('_', ' ') : 'belum dicatat'}. Gunakan aksi perubahan status untuk mengubah tahap penempatan.</p>
    <div className="form-two"><div className="field"><label htmlFor="edit-country">Negara tujuan (wajib)</label><select id="edit-country" value={country} onChange={event => setCountry(event.target.value)} disabled={pending}><option value="">Pilih negara tujuan</option>{countryNames.map(name => <option key={name} value={name}>{name}</option>)}</select></div><div className="field"><label className="consent-check"><input type="checkbox" checked={secured} onChange={event => setSecured(event.target.checked)} disabled={pending || working} />Sudah ada penempatan</label></div></div>
    {secured && <div className="form-two"><div className="field"><label htmlFor="edit-provider">LPK / Sending Organization / P3MI (Penyalur)</label><input id="edit-provider" value={provider} onChange={event => setProvider(event.target.value)} maxLength={200} disabled={pending} /></div><div className="field"><label htmlFor="edit-sector">Sektor pekerjaan</label><input id="edit-sector" value={sector} onChange={event => setSector(event.target.value)} maxLength={150} disabled={pending} /></div></div>}
    {!working && <div className="field"><label htmlFor="edit-planned">Rencana keberangkatan</label><input id="edit-planned" type="date" value={planned} onChange={event => setPlanned(event.target.value)} disabled={pending || !secured} /></div>}
    {working && <div className="form-two"><div className="field"><label htmlFor="edit-actual">Keberangkatan aktual (wajib)</label><input id="edit-actual" type="date" value={actual} onChange={event => setActual(event.target.value)} disabled={pending} /></div><div className="field"><label htmlFor="edit-started">Mulai bekerja</label><input id="edit-started" type="date" value={started} onChange={event => setStarted(event.target.value)} disabled={pending} /></div></div>}
    {placement.status === 'selesai_kontrak' && <div className="field"><label htmlFor="edit-ended">Selesai kontrak</label><input id="edit-ended" type="date" value={ended} onChange={event => setEnded(event.target.value)} disabled={pending} /></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><button className="primary-button" type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan perubahan'}</button><button className="outline-button" type="button" onClick={onCancel} disabled={pending}>Batal</button></div>
  </form>
}
