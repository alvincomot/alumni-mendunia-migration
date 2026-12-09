import { useEffect, useState, type KeyboardEvent } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { Activity, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { DataSkeleton, MobileRecord, MobileRecordList, PageHeader, RequestState, StatusBadge } from '../components/ui'
import { api, errorMessage, type User } from '../lib/api'

type Summary = { period: { from: string; to: string }; total_schools: number; active_schools: number; pending_schools: number; total_views: number; daily_views: { day: string; views: number }[]; top_paths: { path: string; views: number }[]; student_additions: number; alumni_additions: number; health: { database: string; application: string; mail: string; checked_at: string; database_duration_ms: number } }
type Audit = { id: string; actor_name: string | null; action: string; entity_type: string; entity_id: string; school_name: string | null; occurred_at: string }
type AuditPage = { data: Audit[]; current_page: number; last_page: number; total: number }
type Tab = 'summary' | 'audit' | 'health'
const tabs: Tab[] = ['summary', 'audit', 'health']
const tabNames: Record<Tab, string> = { summary: 'Ringkasan Penggunaan', audit: 'Audit Log', health: 'Kesehatan Sistem' }
const entityNames: Record<string, string> = { schools: 'Sekolah', profiles: 'Profil', alumni: 'Alumni', placements: 'Penempatan', active_students: 'Murid aktif' }
const actionNames: Record<string, string> = { INSERT: 'Tambah', UPDATE: 'Ubah', DELETE: 'Hapus' }
const entityLabel = (value: string) => entityNames[value] ?? 'Jenis data lain'
const actionLabel = (value: string) => actionNames[value] ?? 'Tindakan lain'
function localDay(value: Date) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}` }
function period(days: number) { const to = new Date(); const from = new Date(to); from.setDate(to.getDate() - (days - 1)); return { from: localDay(from), to: localDay(to) } }
function wib(value: string) { const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }).format(parsed) + ' WIB' }
function readableDate(value: string) { const parsed = new Date(`${value}T00:00:00`); return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed) }

export function MonitoringPage() {
  const user = useOutletContext<User>()
  const [params, setParams] = useSearchParams()
  const tab = (tabs.includes(params.get('tab') as Tab) ? params.get('tab') : 'summary') as Tab
  const days = params.get('days') === '30' ? 30 : 7
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [revision, setRevision] = useState(0)
  const [summary, setSummary] = useState<{ key: string; value: Summary | null; error: string }>({ key: '', value: null, error: '' })
  const [audits, setAudits] = useState<{ key: string; value: AuditPage | null; error: string }>({ key: '', value: null, error: '' })
  const summaryKey = `${days}:${revision}`
  const auditKey = `${days}:${page}:${revision}`
  useEffect(() => {
    if (user.role !== 'admin_dinas') return
    const controller = new AbortController()
    api.get<{ data: Summary }>('/api/monitoring', { params: period(days), signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setSummary({ key: summaryKey, value: data.data, error: '' }) })
      .catch(cause => { if (!controller.signal.aborted) setSummary({ key: summaryKey, value: null, error: errorMessage(cause, 'Ringkasan belum dapat dimuat.') }) })
    return () => controller.abort()
  }, [days, summaryKey, user.role])
  useEffect(() => {
    if (user.role !== 'admin_dinas' || tab !== 'audit') return
    const controller = new AbortController()
    api.get<AuditPage>('/api/audit-logs', { params: { ...period(days), page }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setAudits({ key: auditKey, value: data, error: '' }) })
      .catch(cause => { if (!controller.signal.aborted) setAudits({ key: auditKey, value: null, error: errorMessage(cause, 'Audit log belum dapat dimuat.') }) })
    return () => controller.abort()
  }, [auditKey, days, page, tab, user.role])
  if (user.role !== 'admin_dinas') return <RequestState kind="permission" title="Akses ditolak" message="Monitoring sistem hanya tersedia untuk Admin Dinas." />
  const loading = summary.key !== summaryKey
  function selectTab(next: Tab) { setParams({ tab: next, days: String(days) }) }
  function selectDays(next: number) { setParams({ tab, days: String(next) }) }
  function nextPage(next: number) { setParams({ tab, days: String(days), page: String(next) }) }
  function tabKey(event: KeyboardEvent<HTMLButtonElement>, current: Tab) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const index = tabs.indexOf(current)
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length - 1] : tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
    selectTab(next)
    window.requestAnimationFrame(() => document.getElementById(`monitor-tab-${next}`)?.focus())
  }
  const cards = summary.value ? [
    { name: 'Total sekolah', value: summary.value.total_schools }, { name: 'Sudah aktivasi', value: summary.value.active_schools },
    { name: 'Belum aktivasi', value: summary.value.pending_schools }, { name: `Kunjungan ${days} hari`, value: summary.value.total_views },
  ] : []
  return <section className="records-page">
    <PageHeader title="Monitoring Sistem" context="Penggunaan, jejak perubahan, dan kesehatan layanan" icon={<Activity size={23} aria-hidden="true" />} actions={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={17} aria-hidden="true" />Perbarui data</button>} />
    <div className="monitor-toolbar"><div className="monitor-tabs" role="tablist" aria-label="Bagian monitoring">{tabs.map(value => <button id={`monitor-tab-${value}`} key={value} type="button" role="tab" aria-selected={tab === value} aria-controls={`monitor-panel-${value}`} tabIndex={tab === value ? 0 : -1} className={tab === value ? 'active' : ''} onClick={() => selectTab(value)} onKeyDown={event => tabKey(event, value)}>{tabNames[value]}</button>)}</div><div className="monitor-period"><label htmlFor="monitor-days">Periode</label><select id="monitor-days" value={days} onChange={event => selectDays(Number(event.target.value))}><option value={7}>7 hari terakhir</option><option value={30}>30 hari terakhir</option></select></div></div>
    {loading ? <DataSkeleton kind="dashboard" label="Memuat monitoring..." /> : summary.error ? <RequestState kind="error" title="Monitoring belum dapat dimuat" message={summary.error} action={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}>Coba lagi</button>} /> : summary.value && <>
      <div id="monitor-panel-summary" role="tabpanel" aria-labelledby="monitor-tab-summary" hidden={tab !== 'summary'}>{tab === 'summary' && <><dl className="metric-strip monitor-cards">{cards.map(card => <div key={card.name}><dt>{card.name}</dt><dd>{card.value.toLocaleString('id-ID')}</dd></div>)}</dl><div className="monitor-columns"><section className="dashboard-section"><div className="section-heading"><h2>Tren penggunaan</h2></div><p className="supporting">Kunjungan halaman pada {readableDate(summary.value.period.from)}–{readableDate(summary.value.period.to)}.</p>{summary.value.daily_views.length ? <div className="monitor-bars">{summary.value.daily_views.map(day => { const max = Math.max(1, ...summary.value!.daily_views.map(entry => entry.views)); const width = day.views === 0 ? 0 : Math.max(3, 100 * day.views / max); return <div className="monitor-bar" key={day.day}><span>{readableDate(day.day)}</span><div aria-hidden="true"><i style={{ width: `${width}%` }} /></div><strong>{day.views}</strong></div> })}</div> : <p className="dashboard-empty">Belum ada kunjungan tercatat pada periode ini.</p>}</section><section className="dashboard-section"><div className="section-heading"><h2>Aktivitas data</h2></div><dl className="monitor-facts"><div><dt>Alumni ditambahkan</dt><dd>{summary.value.alumni_additions}</dd></div><div><dt>Murid ditambahkan</dt><dd>{summary.value.student_additions}</dd></div></dl><h3>Halaman yang dikunjungi</h3>{summary.value.top_paths.length ? <ul className="monitor-paths">{summary.value.top_paths.slice(0, 6).map(row => <li key={row.path}><span>{row.path}</span><strong>{row.views}</strong></li>)}</ul> : <p className="dashboard-empty">Belum ada halaman tercatat.</p>}</section></div></>}</div>
      <div id="monitor-panel-health" role="tabpanel" aria-labelledby="monitor-tab-health" hidden={tab !== 'health'}>{tab === 'health' && <section className="dashboard-section"><div className="section-heading"><h2>Status layanan</h2><small>Diperiksa {wib(summary.value.health.checked_at)}</small></div><dl className="health-list"><div><dt>Database</dt><dd><StatusBadge tone={summary.value.health.database === 'available' ? 'success' : 'danger'}>{summary.value.health.database === 'available' ? 'Tersedia' : 'Tidak tersedia'}</StatusBadge><small>Respons {summary.value.health.database_duration_ms} ms</small></dd></div><div><dt>Aplikasi</dt><dd><StatusBadge tone={summary.value.health.application === 'available' ? 'success' : 'danger'}>{summary.value.health.application === 'available' ? 'Tersedia' : 'Tidak tersedia'}</StatusBadge><small>API monitoring</small></dd></div><div><dt>Email</dt><dd><StatusBadge tone="neutral">Belum dipantau</StatusBadge><small>Telemetri layanan email belum tersedia</small></dd></div></dl></section>}</div>
      <div id="monitor-panel-audit" role="tabpanel" aria-labelledby="monitor-tab-audit" hidden={tab !== 'audit'}>{tab === 'audit' && (audits.key !== auditKey ? <DataSkeleton label="Memuat audit log..." /> : audits.error ? <RequestState kind="error" title="Audit log belum dapat dimuat" message={audits.error} action={<button className="outline-button" type="button" onClick={() => setRevision(value => value + 1)}>Coba lagi</button>} /> : !audits.value?.data.length ? <RequestState kind="empty" title="Belum ada perubahan tercatat" message="Belum ada aktivitas audit pada periode ini." /> : <><div className="table-scroll desktop-table" role="region" aria-label="Tabel audit log" tabIndex={0}><table className="records-table"><caption className="sr-only">Audit log sistem</caption><thead><tr><th scope="col">Waktu (WIB)</th><th scope="col">Pelaku</th><th scope="col">Tindakan</th><th scope="col">Jenis data</th><th scope="col">Sekolah</th><th scope="col">Rincian</th></tr></thead><tbody>{audits.value.data.map(row => <tr key={row.id}><td>{wib(row.occurred_at)}</td><td>{row.actor_name ?? 'Sistem'}</td><td><StatusBadge tone={row.action === 'DELETE' ? 'danger' : row.action === 'INSERT' ? 'success' : 'info'}>{actionLabel(row.action)}</StatusBadge></td><td>{entityLabel(row.entity_type)}</td><td>{row.school_name ?? 'Tidak terkait'}</td><td><details><summary>Lihat ID objek</summary><code>{row.entity_id}</code></details></td></tr>)}</tbody></table></div><MobileRecordList label="Audit log sistem">{audits.value.data.map(row => <MobileRecord key={row.id}><div className="mobile-record-heading"><div><h2>{entityLabel(row.entity_type)}</h2><p>{wib(row.occurred_at)}</p></div><StatusBadge tone={row.action === 'DELETE' ? 'danger' : row.action === 'INSERT' ? 'success' : 'info'}>{actionLabel(row.action)}</StatusBadge></div><dl><div><dt>Pelaku</dt><dd>{row.actor_name ?? 'Sistem'}</dd></div><div><dt>Sekolah</dt><dd>{row.school_name ?? 'Tidak terkait'}</dd></div></dl><details><summary>Rincian teknis</summary><code>{row.entity_id}</code></details></MobileRecord>)}</MobileRecordList><div className="pagination"><p>{audits.value.total} catatan · Halaman {audits.value.current_page} dari {audits.value.last_page}</p><div><button className="outline-button" type="button" disabled={page <= 1} onClick={() => nextPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Sebelumnya</button><button className="outline-button" type="button" disabled={page >= audits.value.last_page} onClick={() => nextPage(page + 1)}>Berikutnya <ChevronRight size={16} aria-hidden="true" /></button></div></div></>)}</div>
    </>}
  </section>
}