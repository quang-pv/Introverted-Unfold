import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import { preloadFeatures } from './app/features'
import { installTouchOnly } from './app/touchOnly'

// Chỉ bật service worker ở bản build: khi đang phát triển nó sẽ giữ code cũ và cản hot reload
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
    // Sau khi trang chính đã hiện: tải sẵn các tính năng còn lại để dùng được khi offline
    setTimeout(preloadFeatures, 2000)
  })
}

installTouchOnly()

// Xin trình duyệt giữ dữ liệu lâu dài, để IndexedDB không bị xoá khi máy thiếu dung lượng
navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
