import { useRef, useState } from 'react'
import { Modal, ModalClose } from '../components/ui'
import { api, errorMessage } from '../lib/api'

export type StudentActionRecord = {
  id: string
  full_name: string
  training_status: string
  updated_at: string
}

export function StudentTrainingAction({ student, onSaved }: { student: StudentActionRecord; onSaved: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  if (student.training_status !== 'aktif_pelatihan') return null

  async function finishTraining() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')

    try {
      await api.patch(`/api/active-students/${student.id}/finish-training`, {
        expected_updated_at: student.updated_at,
      })
      setConfirming(false)
      onSaved()
    } catch (cause) {
      setError(errorMessage(cause, 'Status pelatihan belum dapat diperbarui. Muat ulang data lalu coba kembali.'))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <Modal
    open={confirming}
    onOpenChange={open => {
      if (!pending) {
        setConfirming(open)
        if (open) setError('')
      }
    }}
    title="Selesaikan pelatihan"
    description={`Status pelatihan ${student.full_name} akan diubah menjadi Sudah selesai pelatihan.`}
    trigger={<button className="transition-button" type="button" disabled={pending}>Selesaikan Pelatihan</button>}
  >
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="dialog-actions">
      <ModalClose asChild><button className="outline-button" type="button" disabled={pending}>Batal</button></ModalClose>
      <button className="transition-button" type="button" onClick={() => void finishTraining()} disabled={pending}>
        {pending ? 'Menyimpan...' : 'Selesaikan pelatihan'}
      </button>
    </div>
  </Modal>
}
