# GĐ0 – Phân tích tài liệu nguồn

**Mục tiêu:** hiểu chính xác ba file Excel, trích quy tắc có căn cứ, lập bộ dữ liệu đối chiếu, liệt kê điểm cần xác nhận. Giai đoạn này không viết mã ứng dụng.

## Công việc
- [x] Sao chép ba file gốc vào `tai-lieu-nguon/` và kiểm tra giống byte-to-byte (`cmp`)
- [x] Đọc mọi sheet, kể cả veryHidden; ô gộp; dòng và cột ẩn; định dạng số; data validation; thiết lập in; người sửa cuối
- [x] Giải mã công thức `.xls` (BIFF8) → `scripts/giai-doan-0/doc_cong_thuc_xls.py`
- [x] Suy ra nhóm của từng dòng chi từ công thức `H7`–`L7`
- [x] Tạo bộ golden không chứa tên người hay diễn giải → `tests/golden/*.json` (`scripts/giai-doan-0/tao_golden.py`). Thư mục là **riêng tư**, đã đưa vào `.gitignore`
- [x] Kiểm tra tầng tái hiện: 100/100 công thức và 12/12 tháng khớp; golden khớp tuyệt đối với dữ liệu tạo lại từ nguồn (`scripts/giai-doan-0/kiem_tra_golden.py`)
- [x] Thử cố ý sửa golden (công thức H7, ngày, tổng nhóm, tổng năm, quỹ lương) và script đều báo LỆCH (thoát mã 1)
- [x] `docs/PHAN_TICH_FILE_NGUON.md`
- [x] `docs/QUY_TAC_TAI_CHINH.md`
- [x] `docs/ANH_XA_EXCEL_DATABASE.md`
- [x] `docs/VAN_DE_CAN_XAC_NHAN.md` (Q01–Q19)
- [x] Codex rà soát chéo bốn tài liệu, golden và script (07/12/2026). Claude kiểm chứng từng điểm trên file gốc rồi sửa, chi tiết ở CHANGELOG.md
- [ ] **Người dùng** chuyển danh sách câu hỏi cho Chủ tịch và kế toán; ghi câu trả lời vào nhật ký của VAN_DE_CAN_XAC_NHAN.md
- [ ] **Người dùng** quyết định Q19 (dữ liệu thật trên Git)
- [ ] Bổ sung **sổ thu chi năm 2025** hoặc quyết toán 2026 (Q17) để kiểm chứng phép tổng hợp từ sổ sang B07

## Sản phẩm
`docs/PHAN_TICH_FILE_NGUON.md`, `docs/QUY_TAC_TAI_CHINH.md`, `docs/ANH_XA_EXCEL_DATABASE.md`, `docs/VAN_DE_CAN_XAC_NHAN.md`, `tests/golden/`, `scripts/giai-doan-0/`.

## Tiêu chí hoàn thành
- Phần của agent: ✅ (tất cả mục [x] ở trên).
- Phần nghiệp vụ: chưa hoàn thành, vì đang chờ trả lời các câu hỏi 🔴. Các giai đoạn GĐ1, GĐ2, GĐ6 **không** bị chặn.

## Kiểm tra
```bash
python3 scripts/giai-doan-0/tao_golden.py       # tạo lại golden từ tai-lieu-nguon/
python3 scripts/giai-doan-0/kiem_tra_golden.py  # kỳ vọng: "tầng tái hiện ĐẠT"
```
Chạy từ một thư mục bất kỳ. Script tự tìm gốc dự án và cần `openpyxl`, `xlrd`.
