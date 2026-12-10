// Nhập/sửa một đêm ngủ: giờ đi ngủ, giờ dậy, cảm giác. Ngày là ngày thức dậy.
import { useState } from 'react'
import { errText } from '@/lib/supabase'
import { deleteSleep, saveSleep, type SleepLog } from './api'
import { QUALITY, bedDay, clockOf, dayLabel, duration, fmtDur, isoVN } from './calc'

export default function EntryForm({ day, today, log, previous, onSaved, onCancel }: {
  day: string
  today: string
  log?: SleepLog
  previous?: SleepLog
  onSaved: () => void
  onCancel?: () => void
}) {
  // Mặc định lấy theo lần trước để thường chỉ cần bấm Lưu
  const [bed, setBed] = useState(log ? clockOf(log.bed_at) : previous ? clockOf(previous.bed_at) : '23:00')
  const [wake, setWake] = useState(log ? clockOf(log.wake_at) : previous ? clockOf(previous.wake_at) : '06:30')
  const [quality, setQuality] = useState<number | null>(log?.quality ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const mins = bed && wake ? duration(bed, wake) : 0

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await saveSleep({
        day,
        bed_at: isoVN(bedDay(day, bed, wake), bed),
        wake_at: isoVN(day, wake),
        minutes: mins,
        quality,
        note: log?.note ?? null,
      })
      navigator.vibrate?.(20)
      onSaved()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await deleteSleep(day)
      onSaved()
    } catch (err) {
      setError(errText(err))
      setBusy(false)
    }
  }

  return (
    <form className="hk-card sleep-form" onSubmit={save}>
      <div className="sleep-last-top">
        <b>{day === today ? 'Đêm qua bạn ngủ thế nào?' : `Đêm ${dayLabel(day, today)}`}</b>
        {onCancel && <button type="button" className="link" onClick={onCancel}>Đóng</button>}
      </div>
      <div className="sleep-times">
        <label>
          <span>🌙 Đi ngủ</span>
          <input type="time" value={bed} onChange={(e) => setBed(e.target.value)} required />
        </label>
        <label>
          <span>☀️ Thức dậy</span>
          <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} required />
        </label>
      </div>
      <p className="sleep-calc">Ngủ <b>{fmtDur(mins)}</b></p>
      <div className="sleep-quality" role="radiogroup" aria-label="Cảm giác khi thức dậy">
        {QUALITY.map((q, i) => (
          <button
            type="button"
            key={q}
            role="radio"
            aria-checked={quality === i + 1}
            className={quality === i + 1 ? 'on' : ''}
            onClick={() => setQuality(quality === i + 1 ? null : i + 1)}
          >
            {q}
          </button>
        ))}
      </div>
      <button className="big" disabled={busy || mins <= 0}>Lưu</button>
      {log && <button type="button" className="link sleep-delete" disabled={busy} onClick={remove}>Xoá đêm này</button>}
      {error && <p className="error">{error}</p>}
    </form>
  )
}
