# GĐ2 – Design System, đăng nhập, trang chủ, quản trị, PWA

**Mục tiêu:** có giao diện nền thống nhất, đúng phong cách phần mềm nghiệp vụ, chạy tốt trên desktop, tablet và điện thoại.

## Điều kiện bắt đầu
GĐ1 đạt. Q11 (bộ skill UI/UX): nếu chưa có thì agent dùng `skills/ui-ux-design/SKILL.md` tự xây.

## Công việc
- [ ] `docs/UI_UX.md` và `skills/ui-ux-design/SKILL.md`: màu, chữ (Be Vietnam Pro), khoảng cách, bo góc nhỏ, trạng thái, mật độ bảng; **không** dùng gradient, glassmorphism, emoji hay số liệu giả
- [ ] Frontend: Vite, React, TS, Tailwind, shadcn/ui (chọn lọc), React Router, TanStack Query; cấu trúc `src/{app,components,layouts,modules,services,styles}`
- [ ] API client: cookie, CSRF header, refresh single-flight, thử lại tối đa 1 lần, hết phiên thì về trang đăng nhập
- [ ] Component dùng chung: Button, Input, **MoneyInput** (định dạng VND, không dùng float), Select, DatePicker (DD/MM/YYYY), DataTable (cuộn ngang, cố định cột đầu), Pagination, Filter, FileUpload, Modal, Drawer, Toast, ConfirmDialog (async), Loading, Skeleton, EmptyState, ErrorState, Header, Sidebar, ModuleCard
- [ ] Chặn dùng `window.alert`, `confirm`, `prompt` (luật ESLint)
- [ ] Module Registry: route, icon, quyền. Trang chủ launcher chỉ hiện module có quyền. **Không** hiện module chưa làm
- [ ] Trang đăng nhập, đổi mật khẩu
- [ ] Quản trị: người dùng, vai trò và quyền, nhật ký, cấu hình (tên Chủ tịch, tên đơn vị, Công đoàn cấp trên – Q10)
- [ ] PWA: manifest, icon 192/512/maskable từ `Image/union-logo-clean.png`, service worker chỉ cache app shell, trang offline, thông báo có bản mới, hướng dẫn cài Android/iOS. **Không** cache `/api/*`

## Tiêu chí hoàn thành
- Ảnh chụp thật ở 3 kích thước (1440, 768, 390px) cho: đăng nhập, trang chủ, quản trị người dùng
- Playwright E2E: đăng nhập, xem trang chủ theo quyền, đăng xuất
- Kiểm tra service worker không cache API (DevTools hoặc test)
- typecheck, lint, test, build đạt
