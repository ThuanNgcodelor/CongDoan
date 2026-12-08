# GĐ3 – Thu chi hằng ngày và báo cáo dòng tiền

**Mục tiêu:** thay thế file `2026.xls` bằng sổ thu chi có kiểm soát, nhập được lịch sử 2026 và khớp từng tháng với file gốc.

## Điều kiện bắt đầu
- GĐ1, GĐ2 đạt.
- Có thể làm ngay phần khung (bảng, màn hình, nhập xem trước).
- **Ghi sổ chính thức và nhập thật dữ liệu lịch sử** cần trả lời Q04 (F/G, số dư âm, tồn đầu), Q05 (tài khoản tiền), Q07 (dòng lỗi), Q15 (đánh số phiếu, ngày trống). Gán mã TCCĐ cần Q06.

## Công việc
- [ ] Migration: `tai_khoan_tien`, `ky_tai_chinh`, `nhom_so`, `giao_dich`, `du_tru`, `lo_nhap`, `dau_vet_nhap` (theo ANH_XA_EXCEL_DATABASE.md §2)
- [ ] Engine số dư: tồn cuối = đầu + thu − chi theo tài khoản và kỳ. Kiểm thử bằng golden `so_thu_chi_2026.json`
- [ ] API và màn hình: danh sách theo tháng (bố cục giống sổ: ngày, số phiếu, người nộp/nhận, nội dung, thu, chi), lập phiếu thu và phiếu chi (nhập nhanh trên điện thoại), chi tiết, đính kèm chứng từ
- [ ] Luồng: Nháp → Chờ duyệt → Đã ghi sổ; điều chỉnh hoặc hủy có lý do; không tự duyệt phiếu của mình (mặc định)
- [ ] Khóa và mở kỳ tháng (mở lại phải ghi lý do và nhật ký)
- [ ] Quyền xem chi tiết người nộp/nhận và nội dung tách khỏi quyền xem tổng
- [ ] Nhập lịch sử `2026.xls` (xem QUY_TAC_TAI_CHINH.md §6):
  - [ ] Đọc `.xls` ở backend (thư viện đọc BIFF8 phía Node, hoặc script chuyển đổi đã kiểm chứng). Giải mã công thức H7–L7 để lấy nhóm
  - [ ] Màn hình xem trước: dòng hợp lệ, dòng thiếu ngày, thiếu tiền, trùng số phiếu; người dùng quyết định từng dòng
  - [ ] Đối chiếu sau nhập: thu, chi, tồn cuối 12 tháng khớp `F29`, `G29`, `F30`
  - [ ] Nhập theo lô, không ghi đè, lưu dấu vết nguồn
- [ ] Báo cáo: sổ tháng, tổng hợp năm theo nhóm (sửa lỗi K32), dòng tiền theo tháng
- [ ] Xuất sổ `.xlsx` theo bố cục 12 sheet giống file gốc
- [ ] Gợi ý mã TCCĐ theo nhóm (`anh_xa_nhom_ma`); người lập xác nhận từng giao dịch

## Tiêu chí hoàn thành
- Golden: nhập `2026.xls` trên DB test thì tồn cuối 12 tháng, tổng thu, tổng chi, tổng nhóm khớp; năm = −116.335.526; tổng lương năm = 62.500.000 (khác Excel 47.500.000 do lỗi nguồn, có giải thích)
- Test: kỳ khóa chặn ghi; trùng số phiếu bị chặn; gửi lại cùng idempotency key không tạo bản ghi trùng; người không có quyền không thấy diễn giải
- File xuất mở được bằng Excel/LibreOffice và có tổng tháng đúng
- Ảnh chụp màn hình mobile phần lập phiếu
