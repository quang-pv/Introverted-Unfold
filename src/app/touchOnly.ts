// Cho web cư xử như app điện thoại, bỏ các thao tác kiểu chuột/máy tính:
// không bôi đen chữ, không menu khi nhấn giữ, không kéo thả, không phóng to bằng hai ngón.
// Ô nhập liệu vẫn chọn/dán chữ bình thường. Phần CSS đi kèm nằm trong styles/base.css.

const EDITABLE = 'input, textarea, select, [contenteditable="true"], .selectable'

const inEditable = (e: Event) => e.target instanceof Element && !!e.target.closest(EDITABLE)

export function installTouchOnly() {
  // Menu chuột phải / nhấn giữ (Copy, Tra cứu, Mở link trong tab mới…)
  document.addEventListener('contextmenu', (e) => {
    if (!inEditable(e)) e.preventDefault()
  })

  // Kéo ảnh hoặc link ra ngoài
  document.addEventListener('dragstart', (e) => {
    if (!inEditable(e)) e.preventDefault()
  })

  // Safari iPhone bỏ qua user-scalable=no, nên chặn cử chỉ phóng to bằng hai ngón ở đây
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false })
  }
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault()
    },
    { passive: false },
  )

  // Không có dòng này, Safari iPhone không hiện trạng thái :active (hiệu ứng nút lún) khi chạm
  document.addEventListener('touchstart', () => {}, { passive: true })
}
