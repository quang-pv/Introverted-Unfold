# Nói chuyện

Ứng dụng cá nhân giúp chuẩn bị và nhớ các cuộc trò chuyện. Không dùng AI, dữ liệu lưu trên máy (IndexedDB).

## Chạy thử
    npm install
    npm run dev

## Mở trên điện thoại (cùng mạng Wi-Fi)
    npm run dev:phone
Mở địa chỉ "Network" mà Vite in ra (ví dụ http://192.168.1.5:5173) bằng trình duyệt điện thoại.

## Cài lên điện thoại (PWA)
App cài được lên màn hình chính và mở được khi không có mạng. Điều kiện: phải mở qua HTTPS
(hoặc localhost). Địa chỉ http://192.168.x.x của `npm run dev:phone` chỉ dùng để xem thử;
service worker không chạy trên đó.

    npm run build      # tạo thư mục dist/
    npm run preview    # xem thử bản build ở http://localhost:4173

Đưa dist/ lên một host có HTTPS (Vercel, Netlify, GitHub Pages...), rồi mở trên điện thoại:
- iPhone (Safari): nút Chia sẻ → Thêm vào MH chính
- Android (Chrome): menu ⋮ → Cài đặt ứng dụng

Dữ liệu nằm trong trình duyệt của từng máy (IndexedDB). Mỗi điện thoại có dữ liệu riêng.

## Thói quen cùng nhóm (cần Supabase)
Tab 🔥 Thói quen là phần duy nhất cần mạng và đăng nhập: cả nhóm điểm danh một thói quen chung mỗi ngày,
có bảng xếp hạng theo tháng, chuỗi ngày và quỹ cam kết (app chỉ ghi sổ, không giữ tiền).

Cài đặt một lần (đăng nhập chỉ bằng Google, không cần gửi email):
1. Tạo project miễn phí trên supabase.com (vùng Singapore).
2. SQL Editor → dán và chạy toàn bộ `supabase/migrations/20261210000000_habit.sql`.
3. Authentication → URL Configuration: Site URL `https://noi-chuyen.vercel.app`,
   Redirect URLs thêm `https://noi-chuyen.vercel.app/**`.
4. Google Cloud Console: tạo OAuth client (Web application), redirect URI
   `https://<mã-project>.supabase.co/auth/v1/callback`, publish màn hình đồng ý.
5. Supabase → Authentication → Sign In / Providers → Google: bật, dán Client ID và Client secret.
6. Thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (Project URL và publishable/anon key) vào
   Vercel → Settings → Environment Variables, rồi `npm run deploy`.
   `.env.development.local` trỏ vào Supabase chạy trên máy, chỉ dùng khi `npm run dev`.

Chạy thử Supabase ngay trên máy (cần Docker): `npx supabase start`. Khi `npm run dev`, màn đăng nhập có thêm ô
nhận mã email để thử (mã xem ở http://127.0.0.1:54324); bản build thật chỉ có nút Google.

Luật chính (đặt trong SQL, máy khách không lách được):
- Ngày tính theo giờ Việt Nam; được điểm danh bù cho hôm qua trước 10h sáng.
- Xếp hạng theo % ngày hoàn thành kể từ ngày vào nhóm; hôm nay chỉ được tính khi đã điểm danh.
- Quỹ: "Góp khi làm" (mỗi lượt điểm danh) hoặc "Góp khi lỡ" (mỗi ngày bỏ lỡ), có mức trần tháng. Số tiền luôn tính lại từ lượt điểm danh.

## Cấu trúc
- public/manifest.webmanifest, public/sw.js, public/icons/: phần PWA
- src/progress.ts: XP, cấp, chuỗi tuần, huy hiệu, thử thách hằng ngày
- src/screens/Today.tsx: màn Hôm nay
- src/seed.ts: 40 câu hỏi, 8 quy tắc, câu hỏi nối tiếp (sửa theo giọng của bạn ở đây)
- src/db.ts: cơ sở dữ liệu Dexie
- src/groupDeck.ts: bộ thẻ cho trò Thẻ trò chuyện, 3 mức từ nhẹ đến sâu
- src/games/: các trò nhóm (Thẻ trò chuyện, Ai dễ… nhất, Bạn chọn bên nào, Đồng điệu, Ai là gián điệp, Thang đo); nội dung câu hỏi và cặp từ ở src/games/data.ts
- src/habit/, src/screens/Habit.tsx, supabase/: tính năng Thói quen cùng nhóm
- src/screens/: Sổ người (kèm màn Chuẩn bị gặp), Nhóm, Câu hỏi, Quy tắc

## Bước tiếp theo
Ghi nhanh sau buổi gặp, xuất/nhập JSON (để sao lưu và chuyển máy).
Thói quen: thủ quỹ xác nhận khoản đã nhận + mã VietQR, nhật ký chi có ảnh, nhắc điểm danh bằng Web Push, tổng kết tuần.
