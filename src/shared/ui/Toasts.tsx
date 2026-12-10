import { useEffect, useState } from 'react'
import type { ToastKind } from '@/core/progress'

interface Item {
  id: number
  text: string
  kind: ToastKind
}

let nextId = 1

// Hiện "+10 XP", "Lên cấp", "Huy hiệu mới" ở đầu màn hình rồi tự ẩn
export default function Toasts() {
  const [items, setItems] = useState<Item[]>([])

  useEffect(() => {
    function onToast(e: Event) {
      const { text, kind } = (e as CustomEvent<{ text: string; kind: ToastKind }>).detail
      const id = nextId++
      setItems((list) => [...list, { id, text, kind }])
      setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), kind === 'xp' ? 1800 : 3200)
    }
    window.addEventListener('noi-toast', onToast)
    return () => window.removeEventListener('noi-toast', onToast)
  }, [])

  return (
    <div className="toasts" aria-live="polite">
      {items.map((i) => (
        <div key={i.id} className={`toast ${i.kind}`}>
          {i.text}
        </div>
      ))}
    </div>
  )
}
