# Kế hoạch theo giai đoạn

Mỗi giai đoạn có một file riêng gồm: mục tiêu, điều kiện bắt đầu, công việc, sản phẩm, tiêu chí hoàn thành, câu hỏi đang chặn và lệnh kiểm tra. Trạng thái tổng hợp được theo dõi ở [TODO.md](../../TODO.md). Căn cứ chung là [PLAN.md](../../PLAN.md).

| GĐ | Tên | File | Phụ thuộc | Trạng thái |
|---|---|---|---|---|
| 0 | Phân tích tài liệu nguồn | [GD0](GD0_PHAN_TICH_NGUON.md) | – | ✅ Hoàn thành phần agent (chờ trả lời câu hỏi) |
| 1 | Nền tảng: monorepo, DB, auth, RBAC | [GD1](GD1_NEN_TANG.md) | GĐ0; **xin phép** cài pnpm/Redis/PM2, tạo DB | ⏳ Chưa bắt đầu |
| 2 | Design System, trang chủ, quản trị, PWA | [GD2](GD2_GIAO_DIEN_PWA.md) | GĐ1 | ⏳ |
| 3 | Thu chi hằng ngày – dòng tiền | [GD3](GD3_THU_CHI.md) | GĐ1, GĐ2; Q04, Q05, Q07, Q15 | ⏳ |
| 4 | Quyết toán B07 | [GD4](GD4_QUYET_TOAN.md) | GĐ3; Q01, Q02, Q06, Q12, Q14, Q16 | ⏳ |
| 5 | Dự toán B14 | [GD5](GD5_DU_TOAN.md) | GĐ4; Q02, Q03, Q13, Q16 | ⏳ |
| 6 | Công văn, công việc, báo cáo chuyên đề | [GD6](GD6_VAN_THU.md) | GĐ1, GĐ2 (làm song song khi GĐ3–5 chờ câu trả lời) | ⏳ |
| 7 | Kiểm thử tổng thể, bảo mật, sao lưu | [GD7](GD7_KIEM_THU.md) | GĐ3–6 | ⏳ |
| 8 | Triển khai Cloudflare Tunnel, bàn giao | [GD8](GD8_TRIEN_KHAI.md) | GĐ7; **được phép** triển khai | ⏳ |

## Quy tắc chung cho mọi giai đoạn
1. Trước khi bắt đầu: đọc file giai đoạn, kiểm tra điều kiện bắt đầu và các câu hỏi đang chặn trong [VAN_DE_CAN_XAC_NHAN.md](../VAN_DE_CAN_XAC_NHAN.md).
2. Phần nào bị chặn bởi câu hỏi chưa trả lời thì chỉ làm khung có cấu hình, không chốt logic, và ghi rõ trong báo cáo.
3. Khi kết thúc: chạy typecheck, lint, test, build (từ GĐ1), rà soát bảo mật, nhờ Codex rà soát chéo (chỉ đọc), cập nhật TODO.md và CHANGELOG.md, rồi báo cáo bằng tiếng Việt theo mẫu ở cuối mỗi file.
4. Không đánh dấu ✅ cho mục nào chưa chạy kiểm thử thật (xem NGUYEN_TAC_TRUNG_THUC.md khi có).
