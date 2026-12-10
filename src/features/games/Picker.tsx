// Chọn ngẫu nhiên: quay tên người trong nhóm để chọn ai làm trước, ai trả lời, ai trả tiền…
// Có thể bỏ người đã được chọn ra khỏi vòng sau, hoặc xáo cả nhóm thành một thứ tự.
import { useEffect, useRef, useState } from 'react'
import { GameHeader } from './shared'

const RULES = [
  'Nhập tên mọi người (ít nhất 2 người). Tên được giữ lại cho các trò khác.',
  'Bấm "Quay" để app chọn ngẫu nhiên một người. Bật "Không chọn lại" để ai cũng đến lượt trước khi lặp lại.',
  'Bấm "Xếp thứ tự" để xáo cả nhóm thành một thứ tự: ai nói trước, ai nói sau.',
]

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Picker({ names, onNames, onExit }: {
  names: string[]
  onNames: (next: string[]) => void
  onExit: () => void
}) {
  const [draft, setDraft] = useState('')
  const [shown, setShown] = useState<string | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [noRepeat, setNoRepeat] = useState(true)
  const [picked, setPicked] = useState<string[]>([])
  const [order, setOrder] = useState<string[] | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  function add(e: React.FormEvent) {
    e.preventDefault()
    const n = draft.trim()
    if (n && !names.includes(n)) onNames([...names, n])
    setDraft('')
  }

  const pool = noRepeat ? names.filter((n) => !picked.includes(n)) : names
  const allPicked = noRepeat && names.length > 0 && pool.length === 0

  function spin() {
    if (spinning || pool.length === 0) return
    setOrder(null)
    const winner = pool[Math.floor(Math.random() * pool.length)]
    const finish = () => {
      setShown(winner)
      setSpinning(false)
      setPicked((p) => [...p, winner])
      navigator.vibrate?.([30, 60, 30])
    }
    if (reduceMotion()) return finish()
    setSpinning(true)
    // Lướt qua các tên, chậm dần rồi dừng ở người được chọn
    let step = 0
    const steps = 22
    const tick = () => {
      step++
      if (step >= steps) return finish()
      setShown(names[Math.floor(Math.random() * names.length)])
      navigator.vibrate?.(5)
      timer.current = window.setTimeout(tick, 35 + step * step * 0.5)
    }
    tick()
  }

  function makeOrder() {
    setShown(null)
    setOrder(shuffle(names))
    navigator.vibrate?.(30)
  }

  return (
    <section className="picker">
      <GameHeader title="Chọn ngẫu nhiên" onExit={onExit} rules={RULES} />

      <div className={`picker-stage${spinning ? ' spinning' : ''}${shown && !spinning ? ' done' : ''}`} aria-live="polite">
        {order ? (
          <ol className="picker-order">
            {order.map((n) => <li key={n}>{n}</li>)}
          </ol>
        ) : (
          <span className="picker-name">{shown ?? (names.length >= 2 ? 'Ai sẽ là người được chọn?' : 'Thêm ít nhất 2 tên')}</span>
        )}
      </div>

      <div className="picker-actions">
        <button className="big" disabled={spinning || names.length < 2 || allPicked} onClick={spin}>🎯 Quay</button>
        <button className="big light" disabled={spinning || names.length < 2} onClick={makeOrder}>🔀 Xếp thứ tự</button>
      </div>

      <label className="picker-toggle">
        <input type="checkbox" checked={noRepeat} onChange={(e) => setNoRepeat(e.target.checked)} />
        Không chọn lại người đã được chọn
      </label>
      {noRepeat && picked.length > 0 && (
        <p className="muted picker-picked">
          Đã chọn: {picked.join(' → ')}{' '}
          <button className="link" onClick={() => { setPicked([]); setShown(null) }}>Làm lại từ đầu</button>
        </p>
      )}
      {allPicked && <p className="muted">Mọi người đều đã được chọn. Bấm "Làm lại từ đầu" để quay vòng mới.</p>}

      <div className="card players">
        <b>Người trong nhóm ({names.length})</b>
        <form className="inline" onSubmit={add}>
          <input placeholder="Thêm tên" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit">Thêm</button>
        </form>
        {names.length > 0 && (
          <div className="tags" style={{ marginTop: 10, marginBottom: 0 }}>
            {names.map((n) => (
              <button key={n} className={picked.includes(n) && noRepeat ? 'chip' : 'chip on'} onClick={() => onNames(names.filter((x) => x !== n))}>
                {n} ✕
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
