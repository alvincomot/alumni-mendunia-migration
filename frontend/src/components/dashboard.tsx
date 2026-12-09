import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { StatusBadge, type StatusTone } from './ui'

type DashboardMetricCardProps = {
  icon: LucideIcon
  label: string
  value: string
  badge: string
  tone: StatusTone
}

export function DashboardMetricCard({ icon: Icon, label, value, badge, tone }: DashboardMetricCardProps) {
  return <article className={`dashboard-metric metric-${tone}`}>
    <div className="dashboard-metric-head">
      <span className="dashboard-metric-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
      <StatusBadge tone={tone}>{badge}</StatusBadge>
    </div>
    <p className="dashboard-metric-value">{value}</p>
    <h2>{label}</h2>
  </article>
}

export type SummaryStatItem = {
  label: string
  value: string
}

export function DashboardStudentSummary({ total, items, action }: { total: string; items: SummaryStatItem[]; action: ReactNode }) {
  return <div className="dashboard-student-summary">
    <div className="dashboard-student-total">
      <span>Murid berminat ke luar negeri</span>
      <strong>{total}</strong>
    </div>
    <dl>
      {items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
    </dl>
    <div className="dashboard-student-action">{action}</div>
  </div>
}

type DashboardPanelProps = {
  title: string
  description?: string
  icon?: LucideIcon
  action?: ReactNode
  className?: string
  height?: 'auto' | 'md' | 'lg'
  children: ReactNode
}

export function DashboardPanel({ title, description, icon: Icon, action, className = '', height = 'auto', children }: DashboardPanelProps) {
  return <section className={`dashboard-panel dashboard-panel-${height} ${className}`.trim()}>
    <div className="dashboard-panel-heading">
      <div>
        <div className="dashboard-panel-title"><h2>{title}</h2></div>
        {description && <p>{description}</p>}
      </div>
      {action ? <div className="dashboard-panel-action">{action}</div> : Icon && <span className="dashboard-panel-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>}
    </div>
    <div className="dashboard-panel-body">{children}</div>
  </section>
}

export type DashboardRankItem = {
  id: string
  marker: string
  title: string
  description: string
  value: string
}

export function DashboardRankList({ items, emptyMessage }: { items: DashboardRankItem[]; emptyMessage: string }) {
  if (items.length === 0) return <p className="dashboard-empty">{emptyMessage}</p>
  return <ol className="dashboard-rank-list">
    {items.slice(0, 3).map(item => <li key={item.id}>
      <span className="dashboard-rank-marker" aria-hidden="true">{item.marker}</span>
      <div className="dashboard-rank-copy"><strong>{item.title}</strong><span>{item.description}</span></div>
      <strong className="dashboard-rank-value">{item.value}</strong>
    </li>)}
  </ol>
}

export type DashboardProgressItem = {
  id: string
  label: string
  value: number
}

export function DashboardProgressList({ items, total, emptyMessage }: { items: DashboardProgressItem[]; total: number; emptyMessage: string }) {
  if (items.length === 0) return <p className="dashboard-empty">{emptyMessage}</p>
  return <div className="dashboard-progress-list">
    {items.slice(0, 4).map((item, index) => {
      const percentage = total > 0 ? Math.round(item.value / total * 100) : 0
      return <div className={`dashboard-progress-row progress-color-${index + 1}`} key={item.id}>
        <div><span className="dashboard-progress-label"><i aria-hidden="true" />{item.label}</span><strong>{item.value.toLocaleString('id-ID')} alumni ({percentage}%)</strong></div>
        <div className="dashboard-progress-track" role="progressbar" aria-label={`${item.label}: ${percentage}% dari tujuan yang ditampilkan`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
          <span style={{ width: `${percentage}%` }} />
        </div>
      </div>
    })}
  </div>
}
