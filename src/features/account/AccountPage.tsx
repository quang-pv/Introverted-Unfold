// Tài khoản: đăng nhập/đăng xuất, tên và avatar hiện trong nhóm, lối vào trang Quản trị.
import { useState } from 'react'
import { Link } from 'react-router'
import { signOut, updateProfile, type Profile } from '@/auth/api'
import { useAuth } from '@/auth/context'
import SignInCard from '@/auth/SignInCard'
import { errText } from '@/lib/supabase'
import { APP_NAME, APP_TAGLINE } from '@/app/brand'
import Loader from '@/shared/ui/Loader'

const AVATAR_SETS: { label: string; items: string[] }[] = [
  { label: '😀 Mặt', items: ['🙂', '😎', '😄', '😊', '🥰', '😇', '🤓', '🧐', '😴', '🤗', '🥳', '😌', '🤠', '😜', '🙃', '😺', '🤖', '👻', '👽', '🤡', '💀', '🎃', '😈', '🥸'] },
  { label: '🧑 Người', items: ['👦', '👧', '🧑', '👨', '👩', '🧔', '👱', '👩‍🦰', '👨‍🦱', '🧕', '👴', '👵', '🧑‍💻', '👩‍🍳', '🧑‍🎨', '👨‍🚀', '🧑‍🏫', '👩‍⚕️', '🦸', '🦹', '🧙', '🧚', '🥷', '🧜'] },
  { label: '🐶 Thú', items: ['🐱', '🐶', '🦊', '🐼', '🐸', '🦁', '🐯', '🐧', '🐨', '🐻', '🐰', '🐹', '🐭', '🐮', '🐷', '🐵', '🦄', '🐲', '🐢', '🐙', '🦉', '🐝', '🦋', '🐳'] },
  { label: '🌻 Thiên nhiên', items: ['🌻', '🌸', '🌷', '🌹', '🌵', '🌴', '🍀', '🍁', '🍄', '🌈', '☀️', '🌙', '⭐', '⚡', '🔥', '❄️', '🌊', '🌍', '🪐', '☁️', '🌋', '🏔️', '🌺', '🪴'] },
  { label: '🍜 Đồ ăn', items: ['🍜', '🍕', '🍔', '🍣', '🍩', '🍰', '🧋', '☕', '🍵', '🍉', '🍓', '🍑', '🥑', '🥭', '🍌', '🍦', '🍪', '🥐', '🌮', '🍿', '🥥', '🍋', '🍇', '🍒'] },
  { label: '⚽ Sở thích', items: ['⚽', '🏀', '🏸', '🎾', '🏊', '🚴', '🏃', '🧘', '🎮', '🎸', '🎧', '🎨', '📚', '📷', '✈️', '🚀', '🎲', '♟️', '🎯', '🏆', '💎', '🎁', '💡', '🪁'] },
]

export default function AccountPage() {
  const { available, session, profile, isAdmin } = useAuth()

  if (!available) {
    return (
      <div className="card">
        <p>Bản app này chạy hoàn toàn trên máy, không có tài khoản.</p>
        <p className="muted">Dữ liệu của bạn chỉ nằm trên điện thoại này.</p>
      </div>
    )
  }

  if (!session) {
    return (
      <SignInCard>
        <img className="signin-logo" src="/logo.jpg" alt={`${APP_NAME}: ${APP_TAGLINE}`} />
        <div className="card intro">
          <p>Bạn đang dùng ở chế độ khách: trò chơi nhóm vẫn chơi được ngay, không cần tài khoản.</p>
          <p>Đăng nhập để tham gia <b>Thói quen cùng nhóm</b> với bạn bè.</p>
        </div>
      </SignInCard>
    )
  }

  if (!profile) return <Loader />

  return (
    <section>
      <div className="profile-head">
        <span className="profile-avatar">{profile.avatar}</span>
        <div>
          <p className="profile-name">{profile.display_name}</p>
          <p className="muted">{session.user.email}</p>
          {isAdmin && <span className="tag">🛡️ Quản trị viên</span>}
        </div>
      </div>

      <ProfileForm key={profile.id} profile={profile} />

      {isAdmin && (
        <Link to="/admin" className="feature-tile tone-gray wide">
          <span className="feature-icon">🛡️</span>
          <span className="feature-title">Quản trị</span>
          <span className="feature-desc">Ẩn/hiện tính năng cho mọi người hoặc từng tài khoản.</span>
        </Link>
      )}

      <p className="muted">
        Dữ liệu luyện tập (Sổ người, câu hỏi, XP) vẫn nằm trên máy này. Chỉ Thói quen cùng nhóm được lưu trên máy chủ.
      </p>
      <button className="danger" onClick={() => signOut()}>Đăng xuất</button>
    </section>
  )
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth()
  const [name, setName] = useState(profile.display_name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [status, setStatus] = useState('')
  const [set, setSet] = useState(() => Math.max(0, AVATAR_SETS.findIndex((x) => x.items.includes(profile.avatar))))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    try {
      await updateProfile(profile.id, name, avatar)
      await refreshProfile()
      setStatus('Đã lưu ✓')
    } catch (err) {
      setStatus(errText(err))
    }
  }

  const changed = name.trim() !== profile.display_name || avatar !== profile.avatar

  return (
    <form className="card profile-form" onSubmit={save}>
      <label className="profile-field">
        <b>Tên hiển thị trong nhóm</b>
        <input value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setStatus('') }} required />
      </label>
      <b>Ảnh đại diện <span className="avatar-current">{avatar}</span></b>
      <div className="avatar-sets" role="tablist">
        {AVATAR_SETS.map((x, i) => (
          <button type="button" role="tab" key={x.label} aria-selected={i === set} className={i === set ? 'chip on' : 'chip'} onClick={() => setSet(i)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="avatar-grid">
        {AVATAR_SETS[set].items.map((a) => (
          <button type="button" key={a} className={a === avatar ? 'avatar-opt on' : 'avatar-opt'} aria-pressed={a === avatar} onClick={() => { setAvatar(a); setStatus('') }}>
            {a}
          </button>
        ))}
      </div>
      <button className="big" disabled={!name.trim() || !changed}>Lưu</button>
      {status && <p className={status.startsWith('Đã') ? 'muted center' : 'error'}>{status}</p>}
    </form>
  )
}
