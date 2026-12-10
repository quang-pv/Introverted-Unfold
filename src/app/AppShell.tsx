// Khung chung của mọi màn hình: thanh tiêu đề, nội dung, thanh điều hướng dưới, thông báo nổi.
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '@/auth/context'
import { useFeatures } from '@/flags/context'
import Toasts from '@/shared/ui/Toasts'
import PullToRefresh from './PullToRefresh'
import { APP_NAME } from './brand'
import { FEATURES, type Feature } from './features'

// Link cũ dạng /?tab=group (phím tắt trên icon app, link mời cũ) → đường dẫn mới
const LEGACY_TAB: Record<string, string> = {
  today: '/today', people: '/people', group: '/games', habit: '/habit', questions: '/questions', rules: '/rules',
}

function currentFeature(pathname: string): Feature | undefined {
  return FEATURES.filter((f) => pathname === f.path || pathname.startsWith(`${f.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]
}

export default function AppShell() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { nav } = useFeatures()
  const { profile } = useAuth()

  useEffect(() => {
    const params = new URLSearchParams(search)
    const tab = params.get('tab')
    if (tab && LEGACY_TAB[tab]) {
      params.delete('tab')
      navigate(`${LEGACY_TAB[tab]}${params.size ? `?${params}` : ''}`, { replace: true })
    }
  }, [search, navigate])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  const feature = currentFeature(pathname)
  const isExplore = pathname === '/explore'
  const isHome = feature?.id === 'today'
  const title = isExplore ? 'Khám phá' : isHome ? APP_NAME : feature?.title ?? ''
  const icon = isExplore ? '✨' : isHome ? <img src="/icons/heart.png" alt="" className="topbar-logo" /> : feature?.icon

  return (
    <div className="app">
      <Toasts />
      <PullToRefresh />
      <header className="topbar">
        <h1 className="topbar-title">
          <span className="topbar-icon" aria-hidden="true">{icon}</span>
          {title}
        </h1>
        {feature?.id !== 'account' && (
          <button className="avatar-btn" onClick={() => navigate('/account')} aria-label="Tài khoản">
            {profile?.avatar ?? '👤'}
          </button>
        )}
      </header>

      <main className="pad page" key={feature?.id ?? pathname}>
        <Outlet />
      </main>

      <nav className="tabs" aria-label="Điều hướng chính">
        {nav.map((f) => (
          <NavLink key={f.id} to={f.path} className={({ isActive }) => (isActive ? 'tab on' : 'tab')}>
            <span className="tab-icon">{f.icon}</span>
            <span className="tab-label">{f.short ?? f.title}</span>
          </NavLink>
        ))}
        <NavLink to="/explore" className={({ isActive }) => (isActive || (feature && !nav.includes(feature)) ? 'tab on' : 'tab')}>
          <span className="tab-icon">✨</span>
          <span className="tab-label">Khám phá</span>
        </NavLink>
      </nav>
    </div>
  )
}
