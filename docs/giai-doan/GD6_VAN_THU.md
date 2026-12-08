# GĐ6 – Công văn đến, công việc của tôi, công văn đi và báo cáo chuyên đề

**Mục tiêu:** quản lý văn thư và giao việc theo luồng trình Chủ tịch duyệt (đơn giản hơn Base).

## Điều kiện bắt đầu
GĐ1, GĐ2 đạt. **Không phụ thuộc** câu hỏi tài chính, nên có thể làm song song khi GĐ3–5 đang chờ trả lời. Mẫu chi tiết của từng chuyên đề cần người dùng cung cấp (nếu chưa có thì chỉ làm phần chung).

## Công việc
- [ ] Tệp đính kèm dùng chung: lưu ngoài thư mục public, tên ngẫu nhiên, kiểm tra loại tệp theo nội dung, giới hạn kích thước, tải qua API có kiểm tra quyền
- [ ] Thông báo trong ứng dụng (chống gửi trùng): được giao, đổi hạn, trình, trả lại, duyệt, sắp đến hạn
- [ ] **Công văn đến:** số và ký hiệu, ngày nhận, ngày ban hành, nơi gửi, trích yếu, ưu tiên, hạn, người phụ trách, người phối hợp, tệp. Luồng: Tiếp nhận → Phân công → Đang xử lý → Chờ duyệt → Hoàn thành; trả lại có lý do; chỉ báo quá hạn
- [ ] **Công việc của tôi:** việc được giao, chờ duyệt, sắp đến hạn, quá hạn, lịch sử trao đổi
- [ ] **Công văn đi – chuyên đề:** danh mục loại báo cáo có cấu hình (5 loại mặc định); hồ sơ: Nháp → Trình → Duyệt → Phát hành; phiên bản; không sửa âm thầm sau khi duyệt; liên kết công văn đến, nhiệm vụ và giao dịch chi (không tự ghi sổ)
- [ ] Xuất theo mẫu **chỉ khi** có mẫu thực tế

## Tiêu chí hoàn thành
- E2E: giao việc, trình, trả lại, trình lại, duyệt, phát hành; người phối hợp không thao tác ngoài phạm vi
- Test: tải tệp trái quyền trả 403; sửa hồ sơ đã duyệt bị chặn
- Ảnh chụp 3 kích thước màn hình
