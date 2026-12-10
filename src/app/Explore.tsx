// Khám phá: lưới mọi tính năng đang bật, chia theo nhóm. Tính năng mới tự xuất hiện ở đây.
import { Link } from 'react-router'
import { useFeatures } from '@/flags/context'
import { SECTION_LABEL, type Feature } from './features'

const ORDER: Feature['section'][] = ['practice', 'together', 'personal']

export default function Explore() {
  const { visible } = useFeatures()
  return (
    <section>
      <p className="muted">Tất cả tính năng của app. Bốn mục hay dùng nhất nằm sẵn ở thanh dưới.</p>
      {ORDER.map((section) => {
        const items = visible.filter((f) => f.section === section)
        if (!items.length) return null
        return (
          <div key={section}>
            <h3>{SECTION_LABEL[section]}</h3>
            <div className="feature-grid">
              {items.map((f) => (
                <Link key={f.id} to={f.path} className={`feature-tile tone-${f.tone}`}>
                  <span className="feature-icon">{f.icon}</span>
                  <span className="feature-title">{f.title}</span>
                  <span className="feature-desc">{f.description}</span>
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
