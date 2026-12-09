import type { ReactNode } from 'react'
import { ClipboardList, type LucideIcon } from 'lucide-react'

export type SummaryRow = {
  label: string
  value?: ReactNode
}

export type SummaryGroup = {
  title: string
  icon: LucideIcon
  rows: SummaryRow[]
}

function hasValue(value: ReactNode) {
  return value !== undefined && value !== null && value !== '' && !(typeof value === 'string' && !value.trim())
}

export function RegistrationSummary({ step, totalSteps, groups }: { step: number; totalSteps: number; groups: SummaryGroup[] }) {
  return <aside className="registration-summary" aria-label="Ringkasan input">
    <div className="summary-card">
      <header className="summary-heading">
        <span className="summary-heading-icon" aria-hidden="true"><ClipboardList size={19} /></span>
        <div>
          <h2>Ringkasan Input</h2>
          <p>Diperbarui otomatis mengikuti isian Anda.</p>
        </div>
      </header>
      <div className="summary-body">
        {groups.map(group => {
          const Icon = group.icon
          return <section className="summary-group" key={group.title}>
            <h3><Icon size={14} aria-hidden="true" />{group.title}</h3>
            <dl>
              {group.rows.map(row => <div className="summary-row" key={row.label}>
                <dt>{row.label}</dt>
                <dd>{hasValue(row.value) ? row.value : <span className="summary-empty">Belum diisi</span>}</dd>
              </div>)}
            </dl>
          </section>
        })}
      </div>
      <footer className="summary-footer">
        <span className="summary-step">Langkah {step} dari {totalSteps}</span>
        <span className="summary-live"><i aria-hidden="true" />Live</span>
      </footer>
    </div>
  </aside>
}
