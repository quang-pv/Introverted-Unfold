import { useState } from 'react'
import { errText, supabase } from './api'

// Bản thật chỉ đăng nhập bằng Google: một nút bấm, không cần gửi email.
// Lúc phát triển (npm run dev) có thêm ô nhận mã qua email để thử với Supabase chạy trên máy,
// vì Google không đăng nhập được vào localhost khi chưa cấu hình.
const DEV_EMAIL = import.meta.env.DEV

export default function Login({ joining }: { joining: string | null }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function google() {
    setBusy(true)
    setError('')
    // Mã mời (nếu có) đã được giữ trong máy trước bước này, nên chỉ cần quay về đúng tab
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/?tab=habit` },
    })
    if (error) {
      setError(errText(error))
      setBusy(false)
    }
  }

  return (
    <section>
      <h2>Thói quen cùng nhóm</h2>
      <div className="habit-intro card">
        <p>🔥 Cả nhóm cùng giữ một thói quen, mỗi ngày điểm danh một lần.</p>
        <p>🏆 Xem ai giữ chuỗi dài nhất, ai đều nhất tháng.</p>
        <p>💝 Mỗi lượt điểm danh góp một chút vào quỹ chung của nhóm.</p>
      </div>
      {joining && <p className="card focus">Bạn được mời vào nhóm với mã <b>{joining}</b>. Đăng nhập để tham gia.</p>}

      <button className="big light google" disabled={busy} onClick={google}>
        <GoogleLogo /> {busy ? 'Đang mở Google…' : 'Đăng nhập với Google'}
      </button>
      <p className="muted center">App chỉ dùng tên của bạn để hiện trong nhóm.</p>
      {error && <p className="error">{error}</p>}

      {DEV_EMAIL && <DevEmailLogin />}
    </section>
  )
}

function GoogleLogo() {
  return (
    <svg className="google-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

// Chỉ có khi chạy npm run dev: nhận mã qua Mailpit (http://127.0.0.1:54324) của Supabase trên máy
function DevEmailLogin() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = sent
      ? await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
      : await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    if (res.error) setError(errText(res.error))
    else if (!sent) setSent(true)
  }

  return (
    <form className="card dev-login" onSubmit={submit}>
      <b>🛠️ Chỉ khi phát triển: đăng nhập bằng mã email</b>
      {!sent ? (
        <input type="email" placeholder="email thử, ví dụ a@test.local" value={email} onChange={(e) => setEmail(e.target.value)} required />
      ) : (
        <input className="otp" inputMode="numeric" placeholder="______" maxLength={6} value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      )}
      <button>{sent ? 'Đăng nhập' : 'Gửi mã'}</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
