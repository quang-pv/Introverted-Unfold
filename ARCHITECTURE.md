# Kiến trúc Introverted Unfold

App là một PWA (React + Vite + TypeScript). Có hai loại dữ liệu:

- **Dữ liệu trên máy** (IndexedDB qua Dexie): Sổ người, câu hỏi, XP, huy hiệu. Dùng được khi không có mạng và không cần tài khoản.
- **Dữ liệu trên máy chủ** (Supabase: Postgres + đăng nhập Google): Thói quen cùng nhóm, hồ sơ, quyền quản trị, cờ tính năng.

## Thư mục

```
src/
  main.tsx              Khởi động app, đăng ký service worker, tải sẵn các tính năng
  app/                  Khung app, không chứa nghiệp vụ
    features.ts         ★ DANH SÁCH TÍNH NĂNG: một chỗ duy nhất khai báo mọi tính năng
    App.tsx             Các provider + đường dẫn sinh ra từ features.ts
    AppShell.tsx        Thanh tiêu đề, thanh điều hướng dưới (4 mục + Khám phá), thông báo nổi
    FeatureRoute.tsx    Chặn tính năng bị tắt, đòi đăng nhập khi cần, tải code khi mở
    Explore.tsx         Lưới mọi tính năng đang bật
  auth/                 Đăng nhập Google, hồ sơ, useAuth()
  flags/                Cờ tính năng: resolve.ts (luật, có test), useFeatures()
  lib/supabase.ts       Kết nối Supabase dùng chung: sb(), rpc(), errText()
  core/                 Dữ liệu và luật dùng chung giữa các tính năng (chạy offline)
    db.ts, types.ts     Cơ sở dữ liệu Dexie
    progress.ts         XP, cấp, chuỗi tuần, huy hiệu, thử thách: award() cộng điểm từ mọi tính năng
    seed.ts             Câu hỏi, quy tắc mẫu
  shared/ui/            Thành phần giao diện dùng lại: Switch, Segmented, Hint, Toasts
  styles/               CSS chung: base.css (màu, chữ, nút, thẻ), shell.css (khung), components.css
  features/<tên>/       Mỗi tính năng một thư mục: trang chính, thành phần con, api.ts, CSS riêng
supabase/
  migrations/           SQL theo thứ tự thời gian: bảng, RLS, hàm RPC
  tests/db.test.mjs     Kiểm thử luật máy chủ với Supabase chạy trên máy
```

**Quy tắc phụ thuộc** (mũi tên = được phép import):

```
features/*  →  core, shared, lib, auth, flags  (riêng trang Quản trị đọc thêm app/features.ts)
app         →  features (chỉ qua features.ts), auth, flags, shared
core, shared, lib  →  không import features hay app
```

Một tính năng **không import tính năng khác**. Cần đi sang tính năng khác thì dùng đường dẫn (`navigate('/people/12')`);
cần dữ liệu chung thì đưa vào `core/`.

## Thêm một tính năng

1. Tạo `src/features/ten-tinh-nang/TenPage.tsx` (export default một component), thêm CSS riêng nếu cần.
2. Khai báo trong `src/app/features.ts`:

   ```ts
   {
     id: 'journal', title: 'Nhật ký', icon: '📓', path: '/journal', tone: 'blue', section: 'practice',
     description: 'Ghi lại một điều mỗi ngày.',
     load: () => import('@/features/journal/JournalPage'),
     nav: 6,              // không bắt buộc: thứ tự ưu tiên lên thanh dưới
     requiresAuth: false, // true nếu cần máy chủ
     defaultEnabled: false, // true (mặc định) = bật cho mọi người ngay khi phát hành
   }
   ```

3. Xong. Tính năng tự có đường dẫn, tự hiện trong Khám phá, và quản trị viên bật/tắt được trong trang Quản trị.
   Dùng `defaultEnabled: false` để phát hành âm thầm, rồi bật riêng cho vài tài khoản dùng thử trước.
4. Nếu cần máy chủ: thêm file SQL mới trong `supabase/migrations/` (không sửa file cũ đã chạy trên máy chủ thật),
   và gọi `public.feature_enabled('journal')` trong các hàm RPC để chặn cả khi tính năng đang tắt.

## Ẩn/hiện tính năng

Thứ tự quyết định (xem `src/flags/resolve.ts`):

1. `adminOnly`: chỉ quản trị viên thấy.
2. `core`: luôn hiện (Tài khoản). Trang đầu `/` tự mở mục đầu tiên trên thanh dưới mà người đó được thấy (`app/Home.tsx`).
3. Cài đặt riêng của người đó (bảng `user_feature_overrides`).
4. Cài đặt chung (bảng `app_features`). Khách chưa đăng nhập chỉ dùng mức này.
5. `defaultEnabled` trong `features.ts`.

App lưu cờ lần cuối vào máy để mở offline vẫn ẩn/hiện đúng. Phía máy chủ, mọi thao tác quản trị đi qua các hàm
`admin_*`, mỗi hàm tự kiểm tra `is_admin`. Người dùng không tự sửa được cột `is_admin` (chỉ được sửa tên và avatar).

## Kiểm tra trước khi phát hành

```bash
npm run check      # typecheck + lint + unit test
npx supabase start # cần Docker
npm run test:db    # kiểm thử luật máy chủ (RLS, RPC, quyền quản trị)
npm run deploy     # build và đưa lên Vercel
```

Khi có file SQL mới: chạy nó trên Supabase thật (SQL Editor) **trước** khi deploy code dùng đến nó.

## Quy ước

- Chữ hiển thị viết tiếng Việt; comment giải thích "tại sao" bằng tiếng Việt.
- Lỗi từ máy chủ được viết sẵn bằng tiếng Việt trong SQL (`raise exception '...'`) và hiện thẳng qua `errText()`.
- Import bằng `@/` (ví dụ `@/core/db`) thay cho đường dẫn tương đối dài.
- Nút ≥ 44px, ô nhập 16px (iPhone không tự phóng to), tôn trọng `prefers-reduced-motion`.
