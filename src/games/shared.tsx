import { useEffect, useState } from 'react'

// Đếm 3-2-1 rồi gọi onDone. Mọi người trả lời cùng lúc nên không ai phải "nói trước".
export function Countdown({ onDone, label }: { onDone: () => void; label: string }) {
  const [n, setN] = useState(3)
  useEffect(() => {
    if (n === 0) {
      navigator.vibrate?.(60)
      const t = setTimeout(onDone, 700)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setN(n - 1), 800)
    return () => clearTimeout(t)
  }, [n, onDone])
  return (
    <div className="countdown" key={n}>
      {n > 0 ? n : label}
    </div>
  )
}

export function GameHeader({ title, onExit, rules }: { title: string; onExit: () => void; rules: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="game-head">
        <button className="link" onClick={onExit}>← Trò chơi</button>
        <button className="link" onClick={() => setOpen(!open)}>{open ? 'Ẩn luật' : 'Cách chơi'}</button>
      </div>
      <h2>{title}</h2>
      {open && (
        <ol className="card rules">
          {rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      )}
    </>
  )
}
