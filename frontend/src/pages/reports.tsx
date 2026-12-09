import { useEffect, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { DataSkeleton, MobileRecord, MobileRecordList, PageHeader, RequestState, StatusBadge, type StatusTone } from '../components/ui'
import { api, errorMessage, type User } from '../lib/api'

type Summary = { total: number | string | null; persiapan_berangkat: number | string | null; aktif_bekerja: number | string | null; selesai_kontrak: number | string | null; batal_berangkat: number | string | null; belum_ada_penempatan: number | string | null }
type ReportRow = { id: string; full_name: string; graduation_year: number; major: string; school_name: string; destination_country: string | null; status: string | null; placement_secured: boolean | number | null; work_sector: string | null }
type ReportPage = { data: ReportRow[]; current_page: number; last_page: number; total: number }
type ReportResult = { summary: Summary; rows: ReportPage }
const statusNames: Record<string, string> = { persiapan_berangkat: 'Persiapan berangkat', aktif_bekerja: 'Aktif bekerja', selesai_kontrak: 'Selesai kontrak', batal_berangkat: 'Batal berangkat' }
const statusTones: Record<string, StatusTone> = { persiapan_berangkat: 'warning', aktif_bekerja: 'success', selesai_kontrak: 'neutral', batal_berangkat: 'danger' }
const metrics: { key: keyof Summary; label: string }[] = [
  { key: 'total', label: 'Total alumni' }, { key: 'persiapan_berangkat', label: 'Persiapan berangkat' },
  { key: 'aktif_bekerja', label: 'Aktif bekerja' }, { key: 'selesai_kontrak', label: 'Selesai kontrak' },
  { key: 'batal_berangkat', label: 'Batal berangkat' }, { key: 'belum_ada_penempatan', label: 'Belum ada penempatan' },
]
function status(row: ReportRow) { return row.status ? statusNames[row.status] ?? 'Status tidak dikenal' : 'Belum dicatat' }

export function ReportsPage() {
  const user = useOutletContext<User>()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [revision, setRevision] = useState(0)
  const [request, setRequest] = useState<{ key: string; data: ReportResult | null; error: string }>({ key: '', data: null, error: '' })
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const key = `${page}:${revision}`
  const loading = request.key !== key
  useEffect(() => {
    if (user.role === 'petugas_sekolah') return
    const controller = new AbortController()
    api.get<ReportResult>('/api/reports', { params: { page }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setRequest({ key, data, error: '' }) })
      .catch(cause => { if (!controller.signal.aborted) setRequest({ key, data: null, error: errorMessage(cause, 'Laporan belum dapat dimuat.') }) })
    return () => controller.abort()
  }, [key, page, user.role])
  if (user.role === 'petugas_sekolah') return <RequestState kind="permission" title="Akses ditolak" message="Laporan hanya tersedia untuk akun Dinas." />
  async function download() {
    if (exporting) return
    setExporting(true); setExportError('')
    try {
      const response = await api.get<Blob>('/api/reports/export', { responseType: 'blob', timeout: 60000 })
      const objectUrl = URL.createObjectURL(response.data)
      const anchor = document.createElement('a')
      anchor.href = objectUrl; anchor.download = `laporan-alumni-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(anchor); anchor.click(); anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (cause) { setExportError(errorMessage(cause, 'CSV belum dapat diunduh.')) }
    finally { setExporting(false) }
  }
  const result = loading ? null : request.data
  return <section className="records-page">
    <PageHeader title="Laporan Alumni" context="Ringkasan dan data operasional alumni seluruh sekolah" actions={<button className="primary-button" type="button" onClick={() => void download()} disabled={exporting}><Download size={17} aria-hidden="true" />{exporting ? 'Menyiapkan CSV...' : 'Unduh CSV'}</button>} />
    {exportError && <p className="form-error" role="alert">{exportError}</p>}
    {loading ? <DataSkeleton label="Memuat laporan..." /> : request.error ? <RequestState kind="error" title="Laporan belum dapat dimuat" message={request.error} action={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}>Coba lagi</button>} /> : result && <>
      <dl className="metric-strip report-metrics" aria-label="Ringkasan laporan">{metrics.map(metric => <div key={metric.key}><dt>{metric.label}</dt><dd>{Number(result.summary[metric.key] ?? 0).toLocaleString('id-ID')}</dd></div>)}</dl>
      {result.rows.data.length === 0 ? <RequestState kind="empty" title="Belum ada data alumni" message="Laporan akan tersedia setelah data alumni tercatat." /> : <>
        <div className="table-scroll desktop-table" role="region" aria-label="Tabel laporan alumni" tabIndex={0}><table className="records-table"><caption className="sr-only">Data laporan alumni</caption><thead><tr><th scope="col">Nama alumni</th><th scope="col">Sekolah</th><th scope="col">Tahun lulus</th><th scope="col">Jurusan</th><th scope="col">Negara tujuan</th><th scope="col">Status</th><th scope="col">Penempatan</th><th scope="col">Tindakan</th></tr></thead><tbody>{result.rows.data.map(row => <tr key={row.id}><td className="name-cell">{row.full_name}</td><td>{row.school_name}</td><td>{row.graduation_year}</td><td>{row.major}</td><td>{row.destination_country ?? 'Belum dicatat'}</td><td><StatusBadge tone={statusTones[row.status ?? ''] ?? 'info'}>{status(row)}</StatusBadge></td><td>{row.placement_secured === null ? 'Belum tercatat' : row.placement_secured ? 'Sudah ada' : 'Belum ada'}</td><td><Link className="outline-button table-action" to={`/dashboard/alumni/${row.id}`}>Detail</Link></td></tr>)}</tbody></table></div>
        <MobileRecordList label="Data laporan alumni">{result.rows.data.map(row => <MobileRecord key={row.id}><div className="mobile-record-heading"><div><h2>{row.full_name}</h2><p>{row.school_name}</p></div><StatusBadge tone={statusTones[row.status ?? ''] ?? 'info'}>{status(row)}</StatusBadge></div><dl><div><dt>Angkatan</dt><dd>{row.graduation_year}</dd></div><div><dt>Negara tujuan</dt><dd>{row.destination_country ?? 'Belum dicatat'}</dd></div><div><dt>Penempatan</dt><dd>{row.placement_secured === null ? 'Belum tercatat' : row.placement_secured ? 'Sudah ada' : 'Belum ada'}</dd></div></dl><Link className="outline-button" to={`/dashboard/alumni/${row.id}`}>Lihat detail</Link></MobileRecord>)}</MobileRecordList>
        <div className="pagination"><p>{result.rows.total} data · Halaman {result.rows.current_page} dari {result.rows.last_page}</p><div><button className="outline-button" type="button" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}><ChevronLeft size={16} aria-hidden="true" /> Sebelumnya</button><button className="outline-button" type="button" disabled={page >= result.rows.last_page} onClick={() => setParams({ page: String(page + 1) })}>Berikutnya <ChevronRight size={16} aria-hidden="true" /></button></div></div>
      </>}
    </>}
  </section>
}
