import { useState } from 'react'

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

// Rút lần lượt từ bộ đã xáo, hết thì xáo lại: không lặp câu cho đến khi dùng hết
export function useDeck<T>(items: T[]) {
  const [queue, setQueue] = useState<T[]>(() => shuffle(items))
  const [current, setCurrent] = useState<T>(() => queue[0])
  function next() {
    let rest = queue.slice(1)
    if (rest.length === 0) rest = shuffle(items)
    setQueue(rest)
    setCurrent(rest[0])
  }
  return { current, next }
}
