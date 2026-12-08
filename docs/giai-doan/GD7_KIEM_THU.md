# GĐ7 – Kiểm thử tổng thể, bảo mật, sao lưu và khôi phục

**Mục tiêu:** đạt toàn bộ tiêu chí nghiệm thu ở PLAN.md §17 trước khi triển khai.

## Công việc
- [ ] Chạy toàn bộ: typecheck, lint, unit, integration, E2E (Playwright: desktop và mobile viewport), build
- [ ] Golden: tái hiện (B07, B14, sổ 2026) và nghiệm thu (số đã xác nhận)
- [ ] Bảo mật: chạy lại checklist `skills/security/SKILL.md`; quét phụ thuộc (`pnpm audit`); kiểm tra header; kiểm tra cookie; CSRF; IDOR trên mọi API theo ID; giới hạn tần suất; log không lộ dữ liệu nhạy cảm; Codex rà soát chéo
- [ ] PWA: xác nhận không cache API hay dữ liệu riêng tư; hành vi khi offline
- [ ] Hiệu năng: danh sách 10.000 giao dịch, báo cáo năm < 2 giây trên máy chủ thực tế
- [ ] Sao lưu: script dump MySQL và nén `storage/uploads`, mã hóa, xoay vòng; **khôi phục thử** vào DB riêng và đối chiếu số dư
- [ ] Rà soát giao diện thật trên điện thoại Android và iPhone (người dùng hỗ trợ)

## Tiêu chí hoàn thành
Tất cả mục ở PLAN.md §17 đạt, có log kết quả lưu trong `docs/TESTING.md`. Mọi sai lệch tài chính đều có giải thích được duyệt.
