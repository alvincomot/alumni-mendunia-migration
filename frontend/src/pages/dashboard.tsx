import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CircleX,
  ClipboardCheck,
  Clock3,
  Flag,
  GraduationCap,
  PlaneTakeoff,
  School,
  Users,
} from 'lucide-react'
import { DashboardMetricCard, DashboardPanel, DashboardProgressList, DashboardRankList } from '../components/dashboard'
import { DataSkeleton, RequestState, type StatusTone } from '../components/ui'
import { api, errorMessage } from '../lib/api'

type CountryCount = { destination_country: string; total: number }
type YearCount = { graduation_year: number; total: number }
type SchoolCount = { id: string; name: string; total: number }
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

const number = (value: number) => new Intl.NumberFormat('id-ID').format(value)
function DashboardSummaryHeader({ id, title, description, primary = false, action }: { id: string; title: string; description: string; primary?: boolean; action?: ReactNode }) {
  const Heading = primary ? 'h1' : 'h2'
  return <header className="dashboard-summary-heading">
    <div>
      <Heading id={id} className="dashboard-summary-title">{title}</Heading>
      <p className="dashboard-summary-description">{description}</p>
    </div>
    {action}
  </header>
}

export function DashboardPage() {
  const [state, setState] = useState<LoadState>({ data: null, error: null, busy: true })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.get<{ data: DashboardData }>('/api/dashboard', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setState({ data: data.data, error: null, busy: false }) })
      .catch(error => { if (!controller.signal.aborted) setState({ data: null, error: errorMessage(error, 'Ringkasan belum dapat dimuat.'), busy: false }) })
    return () => controller.abort()
  }, [revision])

  const alumniHeader = <DashboardSummaryHeader id="alumni-summary-title" title="Ringkasan data alumni" description="Status penempatan alumni sesuai cakupan akun Anda." primary />

  if (state.busy) return <section className="dashboard-overview">{alumniHeader}<DataSkeleton kind="dashboard" label="Memuat ringkasan dashboard..." /></section>
  if (state.error || !state.data) return <section className="dashboard-overview">{alumniHeader}<RequestState kind="error" title="Ringkasan belum dapat dimuat" message={state.error ?? 'Data dashboard tidak tersedia.'} action={<button className="outline-button" type="button" onClick={() => { setState({ data: null, error: null, busy: true }); setRevision(value => value + 1) }}>Coba lagi</button>} /></section>

  const { alumni, students } = state.data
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
    height="md"
  >
    <DashboardProgressList items={alumni.countries.map(row => ({ id: row.destination_country, label: row.destination_country, value: row.total }))} total={countryTotal} emptyMessage="Belum ada negara tujuan dari penempatan yang tercatat." />
  </DashboardPanel>

  return <section className="dashboard-overview" aria-label="Ringkasan data">
    <section className="dashboard-summary-section" aria-labelledby="alumni-summary-title">
      {alumniHeader}
      <div className="dashboard-metric-grid" aria-label="Ringkasan status alumni">{metrics.map(metric => <DashboardMetricCard key={metric.key} icon={metric.icon} label={metric.label} value={number(metric.value)} badge={metric.badge} tone={metric.tone} />)}</div>
    </section>
    <section className="dashboard-summary-section" aria-labelledby="student-summary-title">
      <DashboardSummaryHeader
        id="student-summary-title"
        title="Ringkasan data murid aktif"
        description="Status pelatihan dan penempatan murid sesuai cakupan akun Anda."
        action={<Link to="/dashboard/murid-aktif" className="text-link">Lihat data murid aktif</Link>}
      />
      <div className="dashboard-student-metric-grid">{studentMetrics.map(metric => <DashboardMetricCard key={metric.key} icon={metric.icon} label={metric.label} value={number(metric.value)} badge={metric.badge} tone={metric.tone} />)}</div>
    </section>
    <div className="dashboard-pair">
      {countryPanel}
      <DashboardPanel title="Top SMK Pengirim" description={`${number(alumni.schools.length)} sekolah pada daftar teratas.`} icon={Building2} height="md">
        <DashboardRankList items={alumni.schools.map((row, index) => ({ id: row.id, marker: String(index + 1), title: row.name, description: 'Alumni tercatat', value: number(row.total) }))} emptyMessage="Belum ada sekolah pengirim yang tercatat." />
      </DashboardPanel>
    </div>
  </section>
}
