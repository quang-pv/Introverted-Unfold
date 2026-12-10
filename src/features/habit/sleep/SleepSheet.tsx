// Tấm trượt từ dưới lên để ghi giấc ngủ (= điểm danh của nhóm thói quen giấc ngủ).
// Máy chủ tự điểm danh cho mọi nhóm giấc ngủ mình ở khi có giấc ngủ của đêm qua (xem sleep_to_checkins).
import { useEffect, useState } from 'react'
import { addDays } from '@/shared/days'
import Loader from '@/shared/ui/Loader'
import { listSleep, type SleepLog } from './api'
import EntryForm from './EntryForm'
import './sleep.css'

export default function SleepSheet({ day, today, onClose, onSaved }: {
  day: string
  today: string
  onClose: () => void
  onSaved: () => void
}) {
  const [logs, setLogs] = useState<SleepLog[] | null>(null)

  useEffect(() => {
    listSleep(addDays(today, -7)).then(setLogs, () => setLogs([]))
  }, [today])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet sleep-sheet"
        role="dialog"
        aria-label="Ghi giấc ngủ"
        onClick={(e) => e.stopPropagation()}
        style={{ '--hc': '#6366f1' } as React.CSSProperties}
      >
        <div className="sheet-grip" />
        {!logs ? (
          <Loader />
        ) : (
          <EntryForm
            day={day}
            today={today}
            log={logs.find((l) => l.day === day)}
            previous={logs.find((l) => l.day < day)}
            onSaved={onSaved}
            onCancel={onClose}
          />
        )}
      </div>
    </div>
  )
}
