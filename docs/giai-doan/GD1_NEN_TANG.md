# GĐ1 – Nền tảng: monorepo, database, xác thực, phân quyền, nhật ký

**Mục tiêu:** dựng bộ khung chạy được, an toàn, đủ để các module nghiệp vụ gắn vào.

## Điều kiện bắt đầu (dừng lại xin phép người dùng)
- [ ] Cài **pnpm** qua corepack (`corepack enable`)
- [ ] Cài và chạy **Redis 6790**: chỉ bind `127.0.0.1`, có mật khẩu, không đụng Redis hay port khác nếu có
- [ ] Tạo database `cfc_cong_doan`, user `cfc_cd_app` (chỉ cấp quyền trên DB này) và DB test riêng `cfc_cong_doan_test`. Cần người dùng cung cấp tài khoản quản trị MySQL hoặc tự chạy lệnh
- [ ] Người dùng quyết định Q19 (Git) trước commit đầu tiên của mã nguồn

## Công việc
**Monorepo và công cụ**
- [ ] `package.json` gốc (engines node 22, packageManager pnpm), `pnpm-workspace.yaml` (`frontend`, `backend`, `packages/*`), `.nvmrc`, `.editorconfig`, `.gitignore` (chặn `.env`, `tai-lieu-nguon/`, `storage/`, `*.xls*` ngoài `mau-xuat-excel/`)
- [ ] TypeScript strict dùng chung, ESLint, Prettier, Vitest
- [ ] `packages/shared`: Zod schema, kiểu dữ liệu, mã lỗi, hằng số quyền

**Backend (`backend/`)**
- [ ] Fastify + TS; cấu trúc `src/{config,core,database,plugins,modules}`
- [ ] Config: đọc `.env`, validate bằng Zod, dừng khởi động nếu thiếu hoặc yếu secret; `.env.example`
- [ ] Pino log (che token, mật khẩu, cookie), Request ID, xử lý lỗi tiếng Việt thống nhất
- [ ] Drizzle + mysql2, migration; bảng nền: `nguoi_dung`, `vai_tro`, `quyen`, `vai_tro_quyen`, `nguoi_dung_vai_tro`, `don_vi`, `nhat_ky`, `cau_hinh_he_thong`
- [ ] Auth: đăng nhập (Argon2id), access JWT 15 phút và refresh 7 ngày trong cookie HttpOnly; refresh xoay vòng và phát hiện dùng lại (hash lưu Redis); đăng xuất và thu hồi phiên; CSRF (double-submit); kiểm tra Origin; giới hạn tần suất; Redis lỗi thì từ chối an toàn
- [ ] RBAC + phạm vi dữ liệu: decorator hoặc hook `requirePermission`, kiểm tra theo đối tượng
- [ ] Nhật ký kiểm toán: ai, khi nào, hành động, đối tượng, lý do, phần thay đổi
- [ ] Health check `/api/v1/health` (DB, Redis)
- [ ] Script tạo tài khoản quản trị đầu tiên từ CLI. **Không** seed mật khẩu mặc định

**Tài liệu**
- [ ] `AGENTS.md`, `CLAUDE.md` (tham chiếu, không chép lại), `NGUYEN_TAC_TRUNG_THUC.md`, `README.md`, `CHANGELOG.md`
- [ ] `docs/ARCHITECTURE.md`, `SECURITY.md` (gồm khuyến nghị MySQL đang bind `0.0.0.0`), `DATABASE.md`, `API.md`, `TESTING.md`
- [ ] `skills/*/SKILL.md` (10 skill), ưu tiên `security`, `backend-development`, `database-design`, `excel-finance`

## Tiêu chí hoàn thành
- `pnpm typecheck`, `pnpm lint`, `pnpm test` đạt
- Test tích hợp auth (DB và Redis test): đăng nhập đúng/sai, refresh, refresh dùng lại bị chặn, refresh đồng thời, thu hồi, thiếu CSRF bị từ chối, API trái quyền trả 403, Redis lỗi trả 503 an toàn
- Không có secret trong repo (`git grep` các mẫu secret)
- Codex rà soát bảo mật auth

## Câu hỏi liên quan
Q08 (quy chế quyền, chỉ ảnh hưởng dữ liệu seed vai trò), Q10, Q19.
