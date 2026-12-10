import { Suspense, lazy, useEffect, useState } from 'react'
import { seedIfEmpty } from './db'
import Today from './screens/Today'
import People from './screens/People'
import Questions from './screens/Questions'
import Rules from './screens/Rules'
import Group from './screens/Group'
import Toasts from './Toasts'

// Tải riêng: chỉ tab Thói quen cần thư viện Supabase
const Habit = lazy(() => import('./screens/Habit'))
import './App.css'

type Tab = 'today' | 'people' | 'group' | 'habit' | 'questions' | 'rules'

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'today', label: 'Hôm nay', icon: '🏠' },
  { key: 'people', label: 'Sổ người', icon: '👥' },
  { key: 'group', label: 'Nhóm', icon: '🎲' },
  { key: 'habit', label: 'Thói quen', icon: '🔥' },
  { key: 'questions', label: 'Câu hỏi', icon: '💬' },
  { key: 'rules', label: 'Quy tắc', icon: '📖' },
]

export default function App() {
  // Phím tắt trên icon app (giữ lâu icon) mở thẳng một tab qua ?tab=...
  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(location.search).get('tab')
    return TABS.some((x) => x.key === t) ? (t as Tab) : 'today'
  })
  const [ready, setReady] = useState(false)
  // Mở thẳng trang một người từ màn Hôm nay
  const [openPerson, setOpenPerson] = useState<number | null>(null)
  const [peopleKey, setPeopleKey] = useState(0)

  useEffect(() => {
    seedIfEmpty().then(() => setReady(true))
  }, [])

  function go(t: Tab) {
    setTab(t)
    if (t === 'people') {
      setOpenPerson(null)
      setPeopleKey((k) => k + 1)
    }
    window.scrollTo({ top: 0 })
  }

  if (!ready) return <p className="muted pad">Đang tải...</p>

  return (
    <div className="app">
      <Toasts />
      <main className="pad">
        {tab === 'today' && (
          <Today
            onGroup={() => go('group')}
            onPeople={() => go('people')}
            onOpenPerson={(id) => {
              setOpenPerson(id)
              setPeopleKey((k) => k + 1)
              setTab('people')
            }}
          />
        )}
        {tab === 'people' && <People key={peopleKey} initialSelected={openPerson} />}
        {tab === 'group' && <Group />}
        {tab === 'habit' && (
          <Suspense fallback={<p className="muted">Đang tải…</p>}>
            <Habit />
          </Suspense>
        )}
        {tab === 'questions' && <Questions />}
        {tab === 'rules' && <Rules />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={t.key === tab ? 'tab on' : 'tab'} onClick={() => go(t.key)}>
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
