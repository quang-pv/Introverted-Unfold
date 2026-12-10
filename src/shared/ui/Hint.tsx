import { useState } from 'react'
import type { QuestionHint } from '@/core/questionHints'

// Nút "💡 Ví dụ": bấm để xem câu trả lời mẫu. Ẩn sẵn để không làm rối màn hình,
// và để người chơi tự nghĩ trước. `light` dùng khi nằm trên thẻ màu.
export default function Hint({ hint, light }: { hint?: QuestionHint; light?: boolean }) {
  const [open, setOpen] = useState(false)
  if (!hint || (!hint.answer && !hint.next && !hint.note)) return null

  return (
    <div className={light ? 'hint-box light' : 'hint-box'}>
      <button
        type="button"
        className="hint-toggle"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!open)
        }}
      >
        💡 {open ? 'Ẩn ví dụ' : 'Ví dụ'}
      </button>
      {open && (
        <div className="hint-body">
          {hint.answer && (
            <p>
              <span className="hint-label">Có thể trả lời</span>“{hint.answer}”
            </p>
          )}
          {hint.next && (
            <p>
              <span className="hint-label">Hỏi tiếp</span>{hint.next}
            </p>
          )}
          {hint.note && (
            <p>
              <span className="hint-label">Mẹo</span>{hint.note}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
