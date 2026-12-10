// Gốc của app: các provider dùng chung + bảng đường dẫn sinh ra từ danh sách tính năng.
import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { seedIfEmpty } from '@/core/db'
import AuthProvider from '@/auth/AuthProvider'
import FeatureFlagsProvider from '@/flags/FeatureFlagsProvider'
import AppShell from './AppShell'
import Explore from './Explore'
import FeatureRoute from './FeatureRoute'
import Home from './Home'
import { FEATURES } from './features'
import Loader from '@/shared/ui/Loader'
import '@/styles/index.css'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    seedIfEmpty().then(() => setReady(true))
  }, [])

  if (!ready) return <Loader full />

  return (
    <AuthProvider>
      <FeatureFlagsProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              {FEATURES.map((f) => (
                <Route key={f.id} path={`${f.path}/*`} element={<FeatureRoute feature={f} />} />
              ))}
              <Route index element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FeatureFlagsProvider>
    </AuthProvider>
  )
}
