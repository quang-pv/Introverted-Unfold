// Lấy mã nhóm từ nội dung mã QR: link mời (…/habit?join=ABC123) hoặc chính mã 6 ký tự.
export function codeFromQr(text: string): string | null {
  const t = text.trim()
  try {
    const join = new URL(t).searchParams.get('join')
    if (join && /^[A-Z0-9]{6}$/i.test(join)) return join.toUpperCase()
  } catch {
    // không phải link
  }
  return /^[A-Z0-9]{6}$/i.test(t) ? t.toUpperCase() : null
}
