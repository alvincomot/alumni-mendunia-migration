import { cloneElement, useRef, useState, type ReactElement, type ReactNode, type Ref, type RefObject } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AlertCircle, Eye, EyeOff, LoaderCircle, X } from 'lucide-react'

type PageHeaderProps = {
  title: string
  context?: string
  icon?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, context, icon, actions }: PageHeaderProps) {
  return <header className="page-header">
    <div className="page-heading">
      <div className="page-title-row">{icon}<h1>{title}</h1></div>
      {context && <p>{context}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
}

type FormStepperProps = {
  steps: string[]
  currentStep: number
  label: string
}

export function FormStepper({ steps, currentStep, label }: FormStepperProps) {
  return <ol className="form-steps" aria-label={label}>
    {steps.map((step, index) => {
      const stepNumber = index + 1
      const state = stepNumber === currentStep ? 'current' : stepNumber < currentStep ? 'complete' : 'upcoming'
      return <li className={`form-step ${state}`} aria-current={state === 'current' ? 'step' : undefined} key={step}>
        <span className="form-step-number" aria-hidden="true">{stepNumber}</span>
        <span className="form-step-copy"><small>Langkah {stepNumber} dari {steps.length}</small><b>{step}</b></span>
      </li>
    })}
  </ol>
}

type RequestStateProps = {
  kind: 'loading' | 'empty' | 'error' | 'permission'
  title?: string
  message: string
  action?: ReactNode
  compact?: boolean
  icon?: ReactNode
  layout?: 'inline' | 'centered'
}

export function RequestState({ kind, title, message, action, compact = false, icon, layout = 'inline' }: RequestStateProps) {
  const role = kind === 'error' || kind === 'permission' ? 'alert' : 'status'
  const layoutClass = layout === 'centered' ? 'request-state-centered' : 'request-state-inline'
  return <section className={`request-state request-state-${kind} ${layoutClass}${compact ? ' compact' : ''}`} role={role} aria-busy={kind === 'loading' || undefined}>
    {icon ?? (kind === 'loading' ? <LoaderCircle className="spin" size={22} aria-hidden="true" /> : <AlertCircle size={22} aria-hidden="true" />)}
    <div className="request-state-content">
      {title && <h2>{title}</h2>}
      <p>{message}</p>
    </div>
    {action && <div className="request-state-action">{action}</div>}
  </section>
}

export function DataSkeleton({ kind = 'table', label = 'Memuat data...' }: { kind?: 'dashboard' | 'table' | 'detail'; label?: string }) {
  const rows = kind === 'dashboard' ? 4 : kind === 'detail' ? 6 : 5
  return <section className={`data-skeleton skeleton-${kind}`} role="status" aria-busy="true">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, index) => <span key={index} className="skeleton-line" aria-hidden="true" />)}
  </section>
}

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: StatusTone }) {
  return <span className={`status-badge status-${tone}`}>{children}</span>
}

export type FieldControlProps = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

type FormFieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactElement<FieldControlProps>
}

export function FormField({ id, label, error, hint, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
    {hint && <p className="field-hint" id={hintId}>{hint}</p>}
    {error && <p className="field-error" id={errorId} role="alert">{error}</p>}
  </div>
}

type PasswordInputProps = {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  autoComplete: 'current-password' | 'new-password'
  inputRef?: Ref<HTMLInputElement>
  required?: boolean
  minLength?: number
  maxLength?: number
  invalid?: boolean
  describedBy?: string
}

export function PasswordInput({ id, value, onChange, disabled = false, autoComplete, inputRef, required, minLength, maxLength, invalid, describedBy }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return <div className="password-wrap">
    <input
      ref={inputRef}
      id={id}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={event => onChange(event.target.value)}
      disabled={disabled}
      required={required}
      minLength={minLength}
      maxLength={maxLength}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
    <button type="button" className="password-toggle" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={visible} onClick={() => setVisible(current => !current)} disabled={disabled}>
      {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  </div>
}

type ModalProps = {
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  size?: 'sm' | 'md'
  variant?: 'default' | 'management'
  returnFocusRef?: RefObject<HTMLElement | null>
}

export function Modal({ trigger, open, onOpenChange, title, description, children, size = 'sm', variant = 'default', returnFocusRef }: ModalProps) {
  const returnFocus = useRef<HTMLElement | null>(null)
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content
        className={`dialog-content dialog-${size}${variant === 'management' ? ' dialog-management' : ''}`}
        onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null }}
        onCloseAutoFocus={event => {
          const target = returnFocusRef?.current ?? returnFocus.current
          if (!target?.isConnected) return
          event.preventDefault()
          target.focus()
        }}
      >
        <div className="dialog-heading">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className="icon-button dialog-close" aria-label="Tutup dialog"><X size={19} aria-hidden="true" /></Dialog.Close>
        </div>
        {description && <Dialog.Description>{description}</Dialog.Description>}
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export const ModalClose = Dialog.Close

export function MobileRecordList({ label, children }: { label: string; children: ReactNode }) {
  return <div className="mobile-record-list" role="list" aria-label={label}>{children}</div>
}

export function MobileRecord({ children }: { children: ReactNode }) {
  return <article className="mobile-record" role="listitem">{children}</article>
}
