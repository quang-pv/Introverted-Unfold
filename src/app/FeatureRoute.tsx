import { Suspense } from 'react'
import Loader from '@/shared/ui/Loader'
import { Navigate } from 'react-router'
import { useAuth } from '@/auth/context'
import SignInCard from '@/auth/SignInCard'
import { useFeatures } from '@/flags/context'
import type { Feature } from './features'

// Bọc mọi trang tính năng: ẩn nếu bị tắt, đòi đăng nhập nếu cần, tải code khi mở lần đầu.
export default function FeatureRoute({ feature }: { feature: Feature }) {
  const { canOpen, ready } = useFeatures()
  const { available, session, loading } = useAuth()
  const { Page } = feature

  // Trang cần biết quyền (quản trị, đăng nhập): đợi tải xong hồ sơ rồi mới quyết định ẩn/hiện
  if ((feature.adminOnly || feature.requiresAuth) && loading) return <PageLoading />
  if (!canOpen(feature.id)) {
    // Cờ trong máy có thể cũ (vừa đăng nhập, vừa được bật riêng) và chưa biết có phải quản trị viên không:
    // đợi máy chủ trả lời rồi mới đuổi về trang đầu
    return ready && !loading ? <Navigate to="/" replace /> : <PageLoading />
  }

  if (feature.requiresAuth) {
    if (!available) {
      return <p className="card">Tính năng này cần máy chủ nhưng bản app này chưa được cấu hình Supabase.</p>
    }
    if (session === undefined) return <PageLoading />
    if (!session) {
      return (
        <SignInCard>
          {feature.intro && (
            <div className="card intro">
              {feature.intro.map((line) => <p key={line}>{line}</p>)}
            </div>
          )}
        </SignInCard>
      )
    }
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <Page />
    </Suspense>
  )
}

export function PageLoading() {
  return <Loader full />
}
