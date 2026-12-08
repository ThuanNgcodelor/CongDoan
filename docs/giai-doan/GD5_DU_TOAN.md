# GĐ5 – Dự toán tài chính năm sau (B14-TLĐ)

**Mục tiêu:** lập dự toán theo tham số và tỷ lệ có phiên bản, chuyển số từ quyết toán, có bảng phân phối và định mức, duyệt, chốt và xuất đúng mẫu.

## Điều kiện bắt đầu
- GĐ4 đạt (dùng chung engine).
- Chốt logic cần trả lời Q02 (tỷ lệ đoàn phí 0,5% hay 1%), Q03 (nguồn mã 10, cột ước thực hiện), Q13 (mã 60, dự phòng 70, quy tắc N40), Q16 (làm tròn).

## Công việc
- [ ] Seed phiên bản B14 2026 (danh mục có 42/60/70) và tỷ lệ `de_xuat` theo QUY_TAC_TAI_CHINH.md §4.1
- [ ] **Golden tái hiện:** tính B14 2026 từ đầu vào (`C8:C10`, `G8:G9`, `F15`, `F44`), so với `tests/golden/du_toan_b14_2026.json` (F29 = F43 = 481.500.000, F45 = 146.562.000)
- [ ] Màn hình nhập tham số; bảng phân phối nguồn (tương đương `N11:Q40`); hiển thị mức sàn và mức trần của từng định mức
- [ ] Chuyển số: mã 10 từ mã 50 của B07 năm trước đã chốt (nếu Q03 xác nhận), lưu nguồn; cột ước thực hiện từ sổ năm hiện hành theo mã, cho chỉnh có lý do
- [ ] So sánh dự toán với thực hiện theo mã
- [ ] Luồng duyệt, chốt, snapshot, xuất Excel bằng mẫu `mau-xuat-excel/B14_TLD/<năm>/`

## Tiêu chí hoàn thành
- Golden tái hiện B14: khớp 100%
- Đổi tỷ lệ cho năm mới không làm thay đổi dự toán năm cũ đã chốt (test)
- File xuất mở được, ô gộp D:E được ghi đúng ô góc
