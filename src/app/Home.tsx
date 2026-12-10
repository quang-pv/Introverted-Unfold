import { Navigate } from 'react-router'
import { useFeatures } from '@/flags/context'
import { PageLoading } from './FeatureRoute'

// Trang đầu "/": mở mục đầu tiên trên thanh dưới mà người này được thấy.
// Mỗi người có thể thấy những tính năng khác nhau, nên trang đầu không cố định.
export default function Home() {
  const { nav, ready } = useFeatures()
  if (!ready) return <PageLoading />
  return <Navigate to={nav[0]?.path ?? '/explore'} replace />
}
