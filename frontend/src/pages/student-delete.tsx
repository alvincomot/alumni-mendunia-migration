import { useRef, useState } from 'react'
import { api, errorMessage } from '../lib/api'
import { Modal, ModalClose } from '../components/ui'
import type { StudentActionRecord } from './student-training-action'

type DeletableStudent = Pick<StudentActionRecord, 'id' | 'full_name' | 'updated_at'>

export function StudentDeleteAction({ student, onDeleted, triggerLabel = 'Hapus murid' }: { student: DeletableStudent; onDeleted: () => void; triggerLabel?: string }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  async function remove() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      await api.delete(`/api/active-students/${student.id}`, { data: { expected_updated_at: student.updated_at } })
      onDeleted()
    } catch (cause) {
      setError(errorMessage(cause, 'Data murid belum dapat dihapus. Muat ulang detail lalu coba kembali.'))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <Modal open={confirming} onOpenChange={open => { if (!pending) { setConfirming(open); if (open) setError('') } }} title="Hapus data murid" description={`Data ${student.full_name} akan dihapus permanen beserta riwayat yang terkait.`} trigger={<button className="danger-button" type="button" disabled={pending} aria-label={triggerLabel === 'Hapus' ? `Hapus ${student.full_name}` : undefined}>{triggerLabel}</button>}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><ModalClose asChild><button className="outline-button" type="button" disabled={pending}>Batal</button></ModalClose><button className="danger-button" type="button" onClick={() => void remove()} disabled={pending}>{pending ? 'Menghapus...' : 'Hapus murid'}</button></div>
  </Modal>
}
