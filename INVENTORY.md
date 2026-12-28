# Kiểm kê NotDore (T0)

> Tạo: 2026-12-25. Không sửa codebase.

---

## 1. Trang HTML (công khai)

| File | Mục đích | Ghi chú |
|------|----------|---------|
| `index.html` | Trang chủ blog + công cụ + liên hệ | Hero bài viết, grid bài mới, công cụ từ Supabase |
| `about.html` | Giới thiệu NotDore | |
| `contact.html` | Form liên hệ (gửi Resend qua `/api/contact`) | Handler trong Cloudflare Worker | |
| `privacy.html` | Chính sách bảo mật | |
| `resources.html` | Tài nguyên — tải file công cụ (backup) | 11 card tool, JS nội tuyến sinh HTML |
| `library.html` | ~~Thư viện link ngoài~~ | **Đã xóa** (2026-12-25) — chuyển thành `resources.html` |

## 2. Trang Blog (bài viết)

| File | Tiêu đề | Ngôn ngữ | Ghi chú |
|------|---------|----------|---------|
| `blog/index.html` | Danh sách bài viết | VI | Hero bài mới nhất, grid 4 bài |
| `blog/superpowers-vi.html` | Superpowers: Quy trình lặp lại | VI | 5 phút đọc |
| `blog/superpowers.html` | Superpowers: One question to settle | EN | Cross-link VI/EN |
| `blog/mattpocock-skills-vi.html` | Matt Pocock Skills | VI | 5 phút |
| `blog/mattpocock-skills.html` | Matt Pocock Skills | EN | Cross-link VI/EN |
| `blog/addyosmani-agent-skills.html` | Agent Skills của Addy Osmani | VI | 6 phút |
| `blog/gstack.html` | gstack: review, QA và ship | VI | 6 phút |
| `blog/dont-rush-build-tools.html` | Đừng vội làm công cụ | VI | 6 phút |
| `blog/ponytail.html` | Ponytail: Senior dev "nói không, viết 1 dòng" | VI | 6 phút, Bootstrap inline |
| `blog/rea.html` | REA: Reverse Engineer Anything | VI | 6 phút, Bootstrap inline |
| `blog/ecc.html` | ECC — (nội dung chưa rõ) | VI | 3.7 KB — cần xem |
| `blog/cinetic.html` | Cinetic — (nội dung chưa rõ) | VI | 3.7 KB — cần xem |

## 3. Công cụ (tools/)

| File | Tên công cụ | Kích thước | Ghi chú |
|------|-------------|------------|---------|
| `tools/admin-divisions.html` | Tra cứu địa giới hành chính | 14 KB | Gọi Supabase, embed Google Maps |
| `tools/calculate-bhxh-allocation.html` | Tính phân bổ BHXH | 13 KB | Tính toán client-side |
| `tools/excel-formulas.html` | Excel công thức | 10 KB | Client-side |
| `tools/hoa-don-xml.html` | Hóa đơn XML | 18 KB | Parse XML, client-side |
| `tools/invoice-lookup.html` | Tra cứu hóa đơn | 9 KB | Supabase + JSON fallback |
| `tools/move-files.html` | Di chuyển file | 13 KB | Client-side |
| `tools/pdf-password.html` | Sinh mật khẩu PDF | 11 KB | Client-side |
| `tools/qr-barcode.html` | QR / Barcode | 14 KB | Dùng @zxing/library CDN |
| `tools/read-bhxh-xml.html` | Đọc XML BHXH | 22 KB | Parse XML, client-side |
| `tools/read-markdown.html` | Đọc Markdown | 10 KB | Client-side |
| `tools/rename-files.html` | Sửa tên file | 12 KB | Client-side |

## 4. Trang Admin (không công khai — nội bộ, không sửa cho đến khi chủ trang yêu cầu)

| File | Mục đích |
|------|----------|
| `admin/public/index.html` | Giao diện admin |
| `admin/public/app.js` | Logic admin (57 KB) |
| `admin/public/styles.css` | Style admin |
| `admin/server.mjs` | Server Node (PostgREST + SQL) |
| `admin/supabase.example.txt` | Mẫu config Supabase (chứa key) |

> **Lưu ý:** Trang admin không công khai. Không chỉnh sửa cho đến khi chủ trang yêu cầu.

## 5. File API (Cloudflare Worker)

> Đã migrate từ Vercel Functions → Cloudflare Worker (`worker/index.js`).

| File | Endpoint | Mục đích |
|------|----------|----------|
| `worker/index.js` | `/api/config` | Trả `SUPABASE_URL` + `SUPABASE_ANON_KEY` |
| `worker/index.js` | `/api/contact` | Gửi form liên hệ qua Resend |
| `worker/index.js` | `/api/report` | Báo lỗi qua Resend |

## 6. File JS (frontend)

| File | Kích thước | Mục đích |
|------|------------|----------|
| `assets/js/db.js` | 10 KB | Lớp Supabase duy nhất — `getCatalog()`, `getCommunes()`, v.v. |
| `assets/js/config.js` | 2 KB | Cấu hình `NOTDORE_CONFIG` |
| `assets/js/tools.js` | 12 KB | Render grid công cụ, tìm kiếm, panel danh mục |
| `assets/js/dia-gioi.js` | 16 KB | Logic tra cứu địa giới |
| `assets/js/di-chuyen-file.js` | 7 KB | Logic di chuyển file |
| `assets/js/excel-cong-thuc.js` | 9 KB | Logic Excel công thức |
| `assets/js/hoa-don-xml.js` | 35 KB | Logic parse hóa đơn XML |
| `assets/js/online-counter.js` | 3 KB | Đếm người dùng online |
| `assets/js/qr-barcode.js` | 24 KB | Logic QR/Barcode |
| `assets/js/read-markdown.js` | 14 KB | Logic đọc Markdown |
| `assets/js/sinh-mat-khau-pdf.js` | 3 KB | Logic sinh mật khẩu |
| `assets/js/sua-ten-file.js` | 7 KB | Logic sửa tên file |
| `assets/js/tinh-phan-bo-bhxh.js` | 12 KB | Logic phân bổ BHXH |
| `assets/js/toast.js` | 3 KB | Toast notification |
| `assets/js/tra-cuu-hoa-don.js` | 3 KB | Logic tra cứu hóa đơn |
| `assets/js/oneko.js` | 9 KB | Animation oneko |
| `assets/js/api/db.js` | 2 KB | Module Supabase API |
| `assets/js/api/dia-gioi-api.js` | 1 KB | Hàm API địa giới |
| `assets/js/util/file-tools.js` | 2 KB | Tiện ích file |
| `assets/js/util/tinh-phanbo-bhxh.js` | 3 KB | Tiện ích BHXH |

## 7. File JS (thứ bên)

| File | Kích thước | Nguồn |
|------|------------|-------|
| `assets/plugins/bootstrap/js/bootstrap.bundle.min.js` | 80 KB | Bootstrap 5 CDN |
| `graphify-out/three.min.js` | 614 KB | Three.js |
| `graphify-out/OrbitControls.umd.js` | 26 KB | Three.js OrbitControls |

## 8. Supabase

| File | Mục đích |
|------|----------|
| `db/create_online_visitors.sql` | Tạo bảng `online_visitors` |
| `db/import_invoice_links.sql` | Import link tra cứu hóa đơn |
| `assets/js/config.js` | Chứa `supabaseUrl`, `supabaseAnonKey` (trống — cần cấu hình) |

**Các bảng đang dùng:**
- `tools` — Danh mục công cụ
- `tool_categories` — Danh mục tool
- `communes` — 3.321 xã/phường/đặc khu
- `admin_units` — Đơn vị hành chính
- `agency_management` — Cơ quan BHXH/thuế/hải quan
- `invoice_links` — Link tra cứu hóa đơn
- `online_visitors` — Đếm người dùng online

**Quyền Supabase:**
- Frontend chỉ dùng `anon`/`publishable` key
- Admin dùng `service_role` key (chỉ trong `admin/supabase.txt`)
- Chưa rõ RLS (Row Level Security) đã bật chưa

## 9. File cấu hình & khác

| File | Mục đích |
|------|----------|
| `.assetsignore` | Chặn file khỏi deploy — `.git`, `.env*`, `.dev.vars`, `node_modules`, `worker`, `wrangler.jsonc`, `admin/`, `api/`, `KE-HOACH-CAI-THIEN.md`, `INVENTORY.md` |
| `.gitignore` | Git ignore |
| `.vercelignore` | ~~Vercel ignore~~ | **Đã xóa** (deploy trên Cloudflare) |
| `wrangler.jsonc` | Cloudflare Workers config |
| `vercel.json` | ~~Vercel config~~ | **Đã xóa** (deploy trên Cloudflare) |
| `package.json` | npm dependencies |
| `robots.txt` | Robots directive |
| `sitemap.xml` | Sitemap (4 KB) |
| `ads.txt` | Google AdSense (đã có) |
| `README.md` | Docs repo |
| `CREDITS.md` | Ghi công bên thứ 3 |
| `webpack.config.mjs` | Webpack config (dùng cho dev?) |
| `content/ai-skills.json` | Metadata skill AI |
| `content/ai-skills.md` | Notes skill AI |
| `scripts/check-links.mjs` | Kiểm tra link nội bộ |
| `scripts/dev-server.mjs` | Server local dev |
| `scripts/make-brain3d.mjs` | Sinh graph 3D |

## 10. Nơi gọi Supabase

| File | Gọi Supabase cho |
|------|------------------|
| `assets/js/db.js` | `getCatalog()`, `getCommunes()`, `getAgencyData()` — trang chủ, dia-gioi |
| `assets/js/dia-gioi.js` | Fetch agency data, communes |
| `assets/js/online-counter.js` | `online_heartbeat()` — đếm người dùng online |
| `assets/js/tra-cuu-hoa-don.js` | Tra cứu hóa đơn |
| `assets/js/api/db.js` | Module API Supabase |
| `assets/js/api/dia-gioi-api.js` | API địa giới |
| `admin/server.mjs` | Admin: service_role key để CRUD |
| `worker/index.js` | `/api/config` trả SUPABASE_URL + ANON_KEY (Cloudflare Worker) |

## 11. Đã xử lý (T0 + T1)

- ✅ **T0**: Tạo `INVENTORY.md` — bảng kiểm kê 11 mục
- ✅ **T0**: Xóa `vercel.json` (deploy trên Cloudflare Workers)
- ✅ **T0**: Xóa `api/` (Vercel Functions) — migrate sang `worker/index.js`
- ✅ **T0**: Update `worker/index.js` — 3 endpoint API (config, contact, report)
- ✅ **T0**: Update `scripts/dev-server.mjs` — đổi "Vercel" → "Cloudflare Workers"
- ✅ **T0**: Chuẩn hóa tiếng Việt trong blog VI (ponytail, rea, dont-rush-build-tools)
- ✅ **T1**: Update `.assetsignore` — chặn `admin/`, `api/`, `*.json`, `*.txt` (trừ ads.txt, robots.txt, LICENSE.txt)
- ✅ **T1**: Add blocking patterns trong `worker/index.js` — trả 404 cho file nội bộ
- ✅ **T1**: Trang admin: không công khai, không chỉnh sửa cho đến khi chủ trang yêu cầu

- TODO(chủ trang): Xác nhận các mục cần làm tiếp theo từ `KE-HOACH-CAI-THIEN.md`.

---

*Task T0 hoàn tất.*
