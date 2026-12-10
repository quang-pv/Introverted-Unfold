import { Suspense } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '@/auth/context'
import SignInCard from '@/auth/SignInCard'
import { useFeatures } from '@/flags/context'
import type { Feature } from './features'

// Bọc mọi trang tính năng: ẩn nếu bị tắt, đòi đăng nhập nếu cần, tải code khi mở lần đầu.
export default function FeatureRoute({ feature }: { feature: Feature }) {
  const { isOn } = useFeatures()
  const { available, session, loading } = useAuth()
  const { Page } = feature

  // Trang cần biết quyền (quản trị, đăng nhập): đợi tải xong hồ sơ rồi mới quyết định ẩn/hiện
  if ((feature.adminOnly || feature.requiresAuth) && loading) return <PageLoading />
  if (!isOn(feature.id)) return <Navigate to="/" replace />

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

function PageLoading() {
  return (
    <div className="skeleton" aria-label="Đang tải">
      <div /><div /><div />
    </div>
  )
}
