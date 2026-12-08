# CHANGELOG

## 08/12/2026 – Nền tảng + Văn thư (đăng nhập, phân quyền, công văn đến/đi, công việc, PWA)

### Thêm
- Monorepo pnpm (`frontend/`, `backend/`, `packages/shared`), cài bằng `corepack pnpm` (không cài toàn cục).
- Backend Fastify 5 + Drizzle (MySQL) + Redis (cổng 6390, DB 3, tiền tố `cfc:congdoan:dev:`):
  - Đăng nhập JWT trong cookie HttpOnly. Refresh token xoay vòng bằng Lua CAS, có ân hạn đồng thời 15s. Dùng lại token cũ sẽ thu hồi phiên.
  - CSRF theo phiên. Kiểm tra Origin. Khóa tài khoản 15 phút sau 5 lần nhập sai. Bắt buộc đổi mật khẩu tạm.
  - RBAC lưu trong CSDL; quyền được đọc lại ở mỗi yêu cầu.
  - Vai trò đề xuất: Chủ tịch, Văn thư, Cán bộ, Quản trị kỹ thuật. Quản trị kỹ thuật không có quyền duyệt nghiệp vụ.
  - Công văn đến: số đến tự tăng theo năm (khóa dòng). Phân công tạo công việc liên kết. Lưu tham khảo. Trạng thái đồng bộ theo công việc.
  - Công việc: giao, phối hợp, tiến độ, trình, duyệt/trả lại (bắt buộc lý do, không tự duyệt), đổi hạn, hủy, trao đổi. Nhắc hạn định kỳ có khóa chống trùng.
  - Công văn đi / báo cáo chuyên đề:
    - Loại báo cáo lưu trong CSDL. Mỗi lần trình lưu một phiên bản; sau khi duyệt chỉ sửa được bằng "điều chỉnh" có lý do.
    - Số ký hiệu nhập tay khi phát hành, không được trùng trong năm.
  - Tệp đính kèm: kiểm tra magic bytes, đặt tên ngẫu nhiên, lưu sha256. Khi tải về luôn kiểm tra quyền trên đối tượng cha.
  - Nhật ký kiểm toán, lịch sử xử lý, thông báo trong ứng dụng.
- Frontend React 19 + Vite 7 + Tailwind 4 + TanStack Query:
  - Design System dùng chung (Button/Field/Modal/Toast/hộp xác nhận); không dùng `alert`/`confirm`, eslint chặn.
  - Launcher lọc theo quyền.
  - Các trang: đăng nhập, đổi mật khẩu, công văn đến, công việc, công văn đi, quản trị (người dùng, ma trận quyền, cấu hình, loại báo cáo, nhật ký), thông báo.
- PWA (vite-plugin-pwa): icon từ logo, chỉ cache vỏ ứng dụng, không cache `/api`, hỏi người dùng trước khi cập nhật.
- CLI `tao-quan-tri`: không có mật khẩu mặc định, nhập mật khẩu ẩn.
- `.env.example`, `scripts/csdl/tao-csdl.sql`, test tích hợp `backend/test/` (auth, quy trình nghiệp vụ, tệp).

### Đã kiểm chứng
- `tsc` (backend, shared, frontend), `eslint .`, `vite build`, `tsup` đều không lỗi.
- Service Worker sinh ra có `denylist: [/^\/api\//]` và không có runtime cache.

### Chưa kiểm chứng
- Migration và test tích hợp CHƯA chạy, vì CSDL `congdoan` và `congdoan_test` chưa được tạo (tài khoản `sa` chưa có quyền).
- Giao diện chưa được chạy thử trên trình duyệt.

## 07/12/2026 – Giai đoạn 0: Phân tích tài liệu nguồn

### Thêm
- `PLAN.md` (Master Plan v2), hoàn thiện cùng Codex dựa trên ba file Excel thật.
- `tai-lieu-nguon/`: bản sao byte-to-byte của ba file gốc (đã kiểm tra bằng `cmp`).
- `docs/PHAN_TICH_FILE_NGUON.md`, `docs/QUY_TAC_TAI_CHINH.md`, `docs/ANH_XA_EXCEL_DATABASE.md`, `docs/VAN_DE_CAN_XAC_NHAN.md` (Q01–Q19).
- `docs/giai-doan/`: kế hoạch chi tiết GĐ0–GĐ8; `TODO.md`.
- `scripts/giai-doan-0/`:
  - `doc_cong_thuc_xls.py`: giải mã công thức BIFF8.
  - `tao_golden.py`: tạo golden.
  - `kiem_tra_golden.py`: tái hiện công thức bằng `Fraction` và so golden với nguồn.
- `tests/golden/*.json`: thư mục riêng tư, không đưa lên Git.
- `.gitignore`: chặn `.env`, `tai-lieu-nguon/`, `storage/`, `tests/golden/`, `*.xls*`.

### Phát hiện chính
- 100/100 công thức B07/B14 tái hiện khớp tuyệt đối. Chuỗi số dư 12 tháng của sổ 2026 khớp.
- Nhóm phân loại của từng dòng chi suy ra được từ công thức `H7:L7` (128/128 dòng). Tuy nhiên nhóm ≠ mã TCCĐ.
- Lỗi nguồn `12-26 !K32` thiếu 15.000.000. Hai bản quyết toán 2025 cho kết quả khác nhau. Phụ biểu mã 46 không khớp bảng chính.

### Sửa sau khi Codex rà soát chéo (Claude kiểm chứng từng điểm trên file gốc)
- Mô tả `H7:L7`: có 29 ô công thức, `J7` luôn trống. Ghi rõ các ngoại lệ `I30=I10`, `I31=K10`, `I32=L10`, `4-26!L10=L7`.
- `5-26!G9` là công thức `=28*500000`. Sửa số dòng chi: tháng 5 có 9 dòng, cả năm 128 dòng (cộng 1 dòng thiếu tiền).
- Khối dự trù: `F43 = F30 + F41` thay đổi theo số dư, không phải "chép nguyên".
- Cột D của B07: các số tổng là công thức, chỉ số chi tiết là nhập tay.
- R-B07-21, R-B07-24 và `thuyet_minh_46`: mô tả riêng từng bản quyết toán.
- `N40`: chép nguyên văn, bỏ ghi chú "bị cắt". Q01: sửa mô tả `F25`.
- R-NHAP-02 thống nhất với R-NHAP-03 và Q07. Ánh xạ `F4` thống nhất. Ràng buộc chống trùng có đủ cột để triển khai.
- Golden:
  - Thêm tham số cột C (`C7`, `C8`, `C8:C10`), bỏ mã chỉ tiêu giả (`270`, `0`).
  - Thêm công thức ô tiền và ô tổng. Giữ tên sheet gốc có dấu cách. Không làm tròn số.
  - Thay tên file bằng sha256.
- `kiem_tra_golden.py`:
  - So golden với dữ liệu tạo lại từ nguồn.
  - Tính lại công thức nhóm từ số tiền từng dòng.
  - Chỉ chấp nhận sai lệch nguồn đã biết.
  - Đã thử cố ý sửa golden và script đều báo lỗi.
- Bổ sung câu hỏi vào Q07, Q14, Q15: đối chiếu số dư sổ với B07, cách tách khoản 242.672.000 theo kỳ, xử lý dòng không xác định được ngày, cách xuất lại K32.
- `PLAN.md`: sửa nhận định cũ "không phân loại được từng dòng chi".

### Chưa làm hoặc chưa kiểm thử
- Chưa có mã ứng dụng. Chưa cài pnpm, Redis, PM2. Chưa tạo database.
- Chưa kiểm chứng được phép tổng hợp từ sổ sang B07, vì sổ (2026) và quyết toán (2025) thuộc hai năm khác nhau (Q17).
- Dữ liệu Excel thật đã nằm trong lịch sử Git và remote GitHub từ trước. Chưa xử lý, chờ quyết định của người dùng (Q19).
