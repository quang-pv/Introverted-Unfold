import { Navigate } from 'react-router'
import { useAuth } from '@/auth/context'
import { useFeatures } from '@/flags/context'
import { PageLoading } from './FeatureRoute'

// Trang đầu "/": mở mục đầu tiên trên thanh dưới mà người này được thấy.
// Mỗi người có thể thấy những tính năng khác nhau, nên trang đầu không cố định.
// Khách chưa đăng nhập thì bỏ qua các mục cần tài khoản (Thống kê, Thói quen) để vào thẳng thứ dùng được.
export default function Home() {
  const { nav, ready } = useFeatures()
  const { session, loading } = useAuth()
  if (!ready || loading || session === undefined) return <PageLoading />
  const first = session ? nav[0] : (nav.find((f) => !f.requiresAuth) ?? nav[0])
  return <Navigate to={first?.path ?? '/explore'} replace />
}
