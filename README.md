# Introverted Unfold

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
Tính năng 🔥 Thói quen là phần cần mạng và đăng nhập: cả nhóm điểm danh một thói quen chung mỗi ngày,
có bảng xếp hạng theo tháng, chuỗi ngày và quỹ cam kết (app chỉ ghi sổ, không giữ tiền).

Cài đặt một lần (đăng nhập chỉ bằng Google, không cần gửi email):
1. Tạo project miễn phí trên supabase.com (vùng Singapore).
2. SQL Editor → lần lượt dán và chạy từng file trong `supabase/migrations/` (theo thứ tự tên file).
3. Authentication → URL Configuration: Site URL `https://introverted-unfold.vercel.app`,
   Redirect URLs thêm `https://introverted-unfold.vercel.app/**`.
4. Google Cloud Console: tạo OAuth client (Web application), redirect URI
   `https://<mã-project>.supabase.co/auth/v1/callback`, publish màn hình đồng ý.
5. Supabase → Authentication → Sign In / Providers → Google: bật, dán Client ID và Client secret.
6. Thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (Project URL và publishable/anon key) vào
   Vercel → Settings → Environment Variables, rồi `npm run deploy`.
   `.env.development.local` trỏ vào Supabase chạy trên máy, chỉ dùng khi `npm run dev`.

Chỉ định quản trị viên (sau khi người đó đăng nhập app một lần), chạy trong SQL Editor:

    update public.profiles set is_admin = true
    where id = (select id from auth.users where email = 'email-cua-ban@gmail.com');

Quản trị viên thấy mục 🛡️ Quản trị trong Tài khoản / Khám phá để ẩn/hiện tính năng cho mọi người hoặc từng người.

Chạy thử Supabase ngay trên máy (cần Docker): `npx supabase start`. Khi `npm run dev`, màn đăng nhập có thêm ô
nhận mã email để thử (mã xem ở http://127.0.0.1:54324); bản build thật chỉ có nút Google.

Luật chính (đặt trong SQL, máy khách không lách được):
- Ngày tính theo giờ Việt Nam; được điểm danh bù cho hôm qua trước 10h sáng.
- Xếp hạng theo % ngày hoàn thành kể từ ngày vào nhóm; hôm nay chỉ được tính khi đã điểm danh.
- Quỹ: "Góp khi làm" (mỗi lượt điểm danh) hoặc "Góp khi lỡ" (mỗi ngày bỏ lỡ), có mức trần tháng. Số tiền luôn tính lại từ lượt điểm danh.

## Cấu trúc
Xem [ARCHITECTURE.md](ARCHITECTURE.md): thư mục, quy tắc phụ thuộc, cách thêm một tính năng, cách ẩn/hiện tính năng.

## Bước tiếp theo
Ghi nhanh sau buổi gặp, xuất/nhập JSON (để sao lưu và chuyển máy).
Thói quen: thủ quỹ xác nhận khoản đã nhận + mã VietQR, nhật ký chi có ảnh, nhắc điểm danh bằng Web Push, tổng kết tuần.
