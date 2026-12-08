# GĐ4 – Quyết toán thu chi tài chính (B07-TLĐ)

**Mục tiêu:** lập quyết toán năm từ sổ đã ghi sổ, theo bộ quy tắc có phiên bản, có thuyết minh mã 46, duyệt, chốt snapshot và xuất đúng mẫu.

## Điều kiện bắt đầu
- GĐ3 đạt.
- Làm được ngay: engine biểu thức, bảng `bieu_mau`, `phien_ban_bieu_mau`, `chi_tieu`, `cong_thuc_chi_tieu`, `ty_le_ap_dung`, và test tái hiện B07.
- **Chốt logic nghiệp vụ** cần trả lời Q01 (bản chính thức, mã 23 hay 28.01), Q02 (đoàn phí), Q06 (mã của giao dịch), Q12 (mã 39/46), Q14 (thu hộ/chi hộ), Q16 (làm tròn). Kiểm chứng phép tổng hợp cần Q17 (sổ 2025).

## Công việc
- [ ] Engine biểu thức khai báo (không `eval`): `+ − × ÷ ( )`, tham chiếu chỉ tiêu, tham số, tỷ lệ, `SUM(con)`, `TB_THANG(tỷ lệ, năm)`; tính bằng decimal; phát hiện vòng lặp; lỗi rõ ràng khi thiếu đầu vào (NULL ≠ 0)
- [ ] Seed phiên bản B07 2025 ở hai biến thể (A: `B07-2025`, B: `C Loan sửa`) **chỉ cho test**; phiên bản chính thức chọn theo Q01
- [ ] **Golden tái hiện:** tính B07-2025 và C Loan sửa từ đầu vào, so với `tests/golden/quyet_toan_b07_2025.json`, khớp tuyệt đối
- [ ] Tổng hợp từ giao dịch: mỗi chỉ tiêu theo `nguon_chinh`; màn hình xem giao dịch tạo nên chỉ tiêu; đối soát chỉ tiêu theo công thức với số thực thu trên sổ (báo chênh lệch)
- [ ] Bút toán điều chỉnh quyết toán (lý do bắt buộc)
- [ ] Thuyết minh mã 46 (tồn đầu, phải nộp, đã nộp, tồn cuối × 3 cột) và kiểm tra ràng buộc [39] = đã nộp, [46] = tồn cuối (R-B07-24)
- [ ] Cảnh báo định mức (không chặn) theo Q13
- [ ] Luồng: Nháp → Trình → Trả lại hoặc Duyệt → Chốt; snapshot bất biến; phiên bản
- [ ] Xuất Excel bằng mẫu sạch trong `mau-xuat-excel/B07_TLD/<năm>/` và bản đồ ô; kiểm tra lại sau khi xuất

## Tiêu chí hoàn thành
- Golden tái hiện B07 (2 biến thể): khớp 100%
- Golden nghiệm thu: khớp số đã được kế toán xác nhận (sau Q01, Q12)
- Sửa giao dịch sau khi chốt không làm đổi snapshot (test)
- File xuất mở được, đúng ô, đúng định dạng số, đúng vùng ký; không có chữ ký giả
