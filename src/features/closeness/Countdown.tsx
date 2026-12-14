// Đồng hồ đếm ngược theo phút, lần lượt cho từng người. Tính theo giờ thật nên khoá màn hình vẫn đúng.
import { useEffect, useState } from 'react'

const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Countdown({ minutes, people }: { minutes: number; people: string[] }) {
  const total = minutes * 60_000
  const [turn, setTurn] = useState(0)
  const [endAt, setEndAt] = useState<number | null>(null)
  const [left, setLeft] = useState(total)

  useEffect(() => {
    if (endAt === null) return
    const t = setInterval(() => {
      const rest = Math.max(0, endAt - Date.now())
      setLeft(rest)
      if (rest === 0) {
        clearInterval(t)
        navigator.vibrate?.([80, 60, 80])
      }
    }, 250)
    return () => clearInterval(t)
  }, [endAt])

  function begin(who: number) {
    setTurn(who)
    setLeft(total)
    setEndAt(Date.now() + total)
  }

  const running = endAt !== null && left > 0
  const next = turn + 1 < people.length ? turn + 1 : null

  return (
    <div className="cl-clock">
      {endAt === null ? (
        <button className="chip" onClick={() => begin(0)}>▶ Bấm giờ {minutes} phút cho {people[0]}</button>
      ) : (
        <>
          <span className="cl-clock-time" role="timer">{running ? fmt(left) : 'Hết giờ'}</span>
          <span className="muted">{running ? `Dành cho ${people[turn]}` : 'Nói nốt câu đang dở nhé.'}</span>
          {next !== null && <button className="chip" onClick={() => begin(next)}>Đến lượt {people[next]}</button>}
        </>
      )}
    </div>
  )
}
