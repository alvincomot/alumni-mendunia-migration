import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CircleX,
  ClipboardCheck,
  Clock3,
  Flag,
  GraduationCap,
  PlaneTakeoff,
  School,
  Users,
} from 'lucide-react'
import { DashboardMetricCard, DashboardPanel, DashboardProgressList, DashboardRankList, DashboardStudentSummary } from '../components/dashboard'
import { DataSkeleton, RequestState, StatusBadge, type StatusTone } from '../components/ui'
import { api, errorMessage, type User } from '../lib/api'

type CountryCount = { destination_country: string; total: number }
type YearCount = { graduation_year: number; total: number }
type SchoolCount = { id: string; name: string; total: number }
type RecentStatus = { id: string; old_status: string | null; new_status: string; changed_at: string; alumni_id: string; alumni_name: string }
type DashboardData = {
  alumni: {
    total: number
    persiapan_berangkat: number
    aktif_bekerja: number
    selesai_kontrak: number
    batal_berangkat: number
    belum_ada_penempatan: number
    countries: CountryCount[]
    graduation_years: YearCount[]
    schools: SchoolCount[]
    recent_statuses: RecentStatus[]
  }
  students: {
    total: number
    participating_schools: number
    belum_pelatihan: number
    aktif_pelatihan: number
    selesai_pelatihan: number
    sudah_penempatan: number
  }
}
type LoadState = { data: DashboardData | null; error: string | null; busy: boolean }

const statusLabels: Record<string, string> = {
  persiapan_berangkat: 'Persiapan berangkat',
  aktif_bekerja: 'Aktif bekerja',
  selesai_kontrak: 'Selesai kontrak',
  batal_berangkat: 'Batal berangkat',
}
const statusTones: Record<string, StatusTone> = {
  persiapan_berangkat: 'warning',
  aktif_bekerja: 'success',
  selesai_kontrak: 'neutral',
  batal_berangkat: 'danger',
}
const statusIcons = {
  persiapan_berangkat: PlaneTakeoff,
  aktif_bekerja: BriefcaseBusiness,
  selesai_kontrak: ClipboardCheck,
  batal_berangkat: CircleX,
} as const
const number = (value: number) => new Intl.NumberFormat('id-ID').format(value)
const dateTime = (value: string) => new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}).format(new Date(value))

function ActivityStatusIcon({ status }: { status: string }) {
  const Icon = statusIcons[status as keyof typeof statusIcons] ?? Clock3
  return <span className={`activity-icon activity-icon-${statusTones[status] ?? 'neutral'}`} aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
}

function Recent({ rows }: { rows: RecentStatus[] }) {
  return <DashboardPanel
    title="Aktivitas Status Terbaru"
    description="Delapan catatan terakhir pada penempatan saat ini."
    className="recent-panel"
    height="lg"
  >
    {rows.length === 0 ? <p className="dashboard-empty">Belum ada perubahan status yang tercatat.</p> : <ol className="activity-list">{rows.map(row => <li key={row.id}>
      <ActivityStatusIcon status={row.new_status} />
      <div className="activity-copy">
        <div className="activity-heading"><Link to={`/dashboard/alumni/${row.alumni_id}`}>{row.alumni_name}</Link><time dateTime={row.changed_at}>{dateTime(row.changed_at)} WIB</time></div>
        <p>{row.old_status ? `${statusLabels[row.old_status] ?? 'Status sebelumnya tidak dikenal'} menjadi ${statusLabels[row.new_status] ?? 'Status tidak dikenal'}` : `Pencatatan awal: ${statusLabels[row.new_status] ?? 'Status tidak dikenal'}`}</p>
        <StatusBadge tone={statusTones[row.new_status] ?? 'neutral'}>{statusLabels[row.new_status] ?? 'Status tidak dikenal'}</StatusBadge>
      </div>
    </li>)}</ol>}
  </DashboardPanel>
}

function DashboardToolbar({ canAdd }: { canAdd: boolean }) {
  return <header className="dashboard-toolbar">
    <h1 className="sr-only">Dashboard</h1>
    <div className="dashboard-toolbar-actions">
      {canAdd && <Link className="primary-button" to="/dashboard/alumni/new">Tambah alumni</Link>}
      <Link className="outline-button" to="/dashboard/alumni">Data alumni</Link>
      <details className="dashboard-filter-menu">
        <summary className="outline-button">Filter</summary>
        <div className="dashboard-filter-popover">
          <strong>Filter data alumni</strong>
          <p>Pencarian dan peninjauan data rinci tersedia pada halaman Data Alumni.</p>
          <Link className="text-link" to="/dashboard/alumni">Buka Data Alumni <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </details>
    </div>
  </header>
}

export function DashboardPage() {
  const user = useOutletContext<User>()
  const [state, setState] = useState<LoadState>({ data: null, error: null, busy: true })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.get<{ data: DashboardData }>('/api/dashboard', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setState({ data: data.data, error: null, busy: false }) })
      .catch(error => { if (!controller.signal.aborted) setState({ data: null, error: errorMessage(error, 'Ringkasan belum dapat dimuat.'), busy: false }) })
    return () => controller.abort()
  }, [revision])

  const canAdd = user.role === 'petugas_sekolah'

  if (state.busy) return <section className="dashboard-overview"><DashboardToolbar canAdd={canAdd} /><DataSkeleton kind="dashboard" label="Memuat ringkasan dashboard..." /></section>
  if (state.error || !state.data) return <section className="dashboard-overview"><DashboardToolbar canAdd={canAdd} /><RequestState kind="error" title="Ringkasan belum dapat dimuat" message={state.error ?? 'Data dashboard tidak tersedia.'} action={<button className="outline-button" type="button" onClick={() => { setState({ data: null, error: null, busy: true }); setRevision(value => value + 1) }}>Coba lagi</button>} /></section>

  const { alumni, students } = state.data
  const isDinas = user.role !== 'petugas_sekolah'
  const countryTotal = alumni.countries.reduce((sum, row) => sum + row.total, 0)
  const metrics = [
    { key: 'total', label: 'Total Alumni', value: alumni.total, badge: 'Data', tone: 'info' as StatusTone, icon: GraduationCap },
    { key: 'persiapan', label: 'Persiapan Berangkat', value: alumni.persiapan_berangkat, badge: 'Proses', tone: 'warning' as StatusTone, icon: PlaneTakeoff },
    { key: 'aktif', label: 'Aktif Bekerja', value: alumni.aktif_bekerja, badge: 'Aktif', tone: 'success' as StatusTone, icon: BriefcaseBusiness },
    { key: 'selesai', label: 'Selesai Kontrak', value: alumni.selesai_kontrak, badge: 'Selesai', tone: 'neutral' as StatusTone, icon: ClipboardCheck },
    { key: 'batal', label: 'Batal Berangkat', value: alumni.batal_berangkat, badge: 'Batal', tone: 'danger' as StatusTone, icon: CircleX },
    { key: 'belum', label: 'Belum Ada Penempatan', value: alumni.belum_ada_penempatan, badge: 'Menunggu', tone: 'neutral' as StatusTone, icon: Clock3 },
  ]
  const studentMetrics = [
    { key: 'student-total', label: 'Total Murid Berminat', value: students.total, badge: 'Data', tone: 'info' as StatusTone, icon: Users },
    { key: 'student-schools', label: 'Sekolah Berpartisipasi', value: students.participating_schools, badge: 'Sekolah', tone: 'neutral' as StatusTone, icon: School },
    { key: 'student-training', label: 'Aktif Pelatihan', value: students.aktif_pelatihan, badge: 'Aktif', tone: 'info' as StatusTone, icon: BookOpen },
    { key: 'student-finished', label: 'Sudah Selesai Pelatihan', value: students.selesai_pelatihan, badge: 'Selesai', tone: 'success' as StatusTone, icon: ClipboardCheck },
    { key: 'student-placement', label: 'Sudah Mendapat Penempatan', value: students.sudah_penempatan, badge: 'Penempatan', tone: 'warning' as StatusTone, icon: Flag },
  ]
  const countryPanel = <DashboardPanel
    title="Sebaran Negara Tujuan"
    description="Negara tujuan alumni yang tercatat sudah mendapat penempatan."
    action={<Link to="/dashboard/alumni" className="text-link">Lihat semua</Link>}
    className="dashboard-country-panel"
    height={isDinas ? 'md' : 'auto'}
  >
    <DashboardProgressList items={alumni.countries.map(row => ({ id: row.destination_country, label: row.destination_country, value: row.total }))} total={countryTotal} emptyMessage="Belum ada negara tujuan dari penempatan yang tercatat." />
  </DashboardPanel>

  return <section className="dashboard-overview" aria-label="Ringkasan data">
    <DashboardToolbar canAdd={canAdd} />
    <div className="dashboard-metric-grid" aria-label="Ringkasan status alumni">{metrics.map(metric => <DashboardMetricCard key={metric.key} icon={metric.icon} label={metric.label} value={number(metric.value)} badge={metric.badge} tone={metric.tone} />)}</div>
    {isDinas ? <>
      <section className="dashboard-student-overview" aria-labelledby="student-overview-title">
        <div className="dashboard-summary-heading">
          <div><p id="student-overview-title" className="dashboard-summary-title">Ringkasan Murid Aktif</p><p className="dashboard-summary-description">Kondisi pelatihan dan penempatan murid dari seluruh sekolah.</p></div>
          <Link to="/dashboard/murid-aktif" className="text-link">Lihat data murid aktif</Link>
        </div>
        <div className="dashboard-student-metric-grid">{studentMetrics.map(metric => <DashboardMetricCard key={metric.key} icon={metric.icon} label={metric.label} value={number(metric.value)} badge={metric.badge} tone={metric.tone} />)}</div>
      </section>
      <div className="dashboard-pair">
        {countryPanel}
        <DashboardPanel title="Top SMK Pengirim" description={`${number(alumni.schools.length)} sekolah pada daftar teratas.`} icon={Building2} height="md">
          <DashboardRankList items={alumni.schools.map((row, index) => ({ id: row.id, marker: String(index + 1), title: row.name, description: 'Alumni tercatat', value: number(row.total) }))} emptyMessage="Belum ada sekolah pengirim yang tercatat." />
        </DashboardPanel>
      </div>
    </> : <>
      {countryPanel}
      <div className="dashboard-pair">
        <DashboardPanel title="Berdasarkan Angkatan" icon={CalendarDays} height="md">
          <DashboardRankList items={alumni.graduation_years.map(row => ({ id: String(row.graduation_year), marker: String(row.graduation_year).slice(-2), title: `Angkatan ${row.graduation_year}`, description: 'Tahun kelulusan', value: number(row.total) }))} emptyMessage="Belum ada angkatan yang tercatat." />
        </DashboardPanel>
        <DashboardPanel title="Ringkasan Murid Aktif" icon={BookOpen} height="md" className="student-summary">
          <DashboardStudentSummary
            total={number(students.total)}
            items={[
              { label: 'Aktif pelatihan', value: number(students.aktif_pelatihan) },
              { label: 'Selesai pelatihan', value: number(students.selesai_pelatihan) },
              { label: 'Sudah mendapat penempatan', value: number(students.sudah_penempatan) },
            ]}
            action={<Link to="/dashboard/murid-aktif" className="text-link">Lihat Data Murid Aktif</Link>}
          />
        </DashboardPanel>
      </div>
      <Recent rows={alumni.recent_statuses} />
    </>}
  </section>
}
