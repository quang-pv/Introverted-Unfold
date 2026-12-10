// Khám phá: lưới mọi tính năng đang bật, chia theo nhóm. Tính năng mới tự xuất hiện ở đây.
import { Link } from 'react-router'
import { useFeatures } from '@/flags/context'
import { APP_NAME, APP_TAGLINE } from './brand'
import { SECTION_LABEL, type Feature } from './features'

const ORDER: Feature['section'][] = ['practice', 'together', 'personal']

export default function Explore() {
  const { openable, isOn } = useFeatures()
  return (
    <section>
      <div className="brand-hero">
        <img src="/icons/heart.png" alt="" width={56} height={56} />
        <span>
          <b>{APP_NAME}</b>
          <span className="brand-tagline">{APP_TAGLINE}</span>
        </span>
      </div>
      <p className="muted">Tất cả tính năng của app. Các mục hay dùng nằm sẵn ở thanh dưới.</p>
      {ORDER.map((section) => {
        const items = openable.filter((f) => f.section === section)
        if (!items.length) return null
        return (
          <div key={section}>
            <h3>{SECTION_LABEL[section]}</h3>
            <div className="feature-grid">
              {items.map((f) => (
                <Link key={f.id} to={f.path} className={`feature-tile tone-${f.tone}${isOn(f.id) ? '' : ' hidden-for-me'}`}>
                  {!isOn(f.id) && <span className="feature-hidden-tag">Đang ẩn</span>}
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
