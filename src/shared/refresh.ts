// "Kéo xuống để làm mới": trang nào có dữ liệu từ máy chủ thì đăng ký hàm tải lại bằng useRefresh().
// Khi người dùng kéo, app gọi tất cả hàm đang đăng ký (trang đang mở) cùng lúc.
import { useEffect, useRef } from 'react'

type Handler = () => unknown
const handlers = new Set<{ current: Handler }>()

export function useRefresh(fn: Handler) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => {
    handlers.add(ref)
    return () => {
      handlers.delete(ref)
    }
  }, [])
}

export async function runRefresh() {
  await Promise.allSettled([...handlers].map((h) => h.current()))
}
