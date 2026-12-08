# TODO – Công đoàn CFC

> Trạng thái tổng hợp theo giai đoạn. Chi tiết từng giai đoạn ở [docs/giai-doan/](docs/giai-doan/README.md). Câu hỏi nghiệp vụ ở [docs/VAN_DE_CAN_XAC_NHAN.md](docs/VAN_DE_CAN_XAC_NHAN.md).
> Ký hiệu: ✅ xong và đã kiểm tra · 🟡 đang chờ · ⏳ chưa bắt đầu · ⛔ bị chặn

## Việc của người dùng (đang chặn tiến độ)
- [ ] ⛔ **Q19 – Dữ liệu thật đã commit lên Git và GitHub.** Cần quyết định trước commit tiếp theo: repo đang public hay private, có `git rm --cached` không, có viết lại lịch sử không
- [ ] Gửi [VAN_DE_CAN_XAC_NHAN.md](docs/VAN_DE_CAN_XAC_NHAN.md) cho Chủ tịch và kế toán. Ưu tiên các câu 🔴: Q01, Q02, Q03, Q04, Q05, Q06, Q12, Q14
- [ ] Cung cấp **sổ thu chi năm 2025** để kiểm chứng phép tổng hợp từ sổ sang quyết toán (Q17)
- [ ] Cho phép bắt đầu GĐ1: cài pnpm, Redis 6790, PM2; tạo database và user MySQL
- [ ] (Tùy chọn) Cung cấp bộ skill UI/UX (Q11), tên Chủ tịch, tên đơn vị, subdomain (Q10)
- [ ] Đồng ý xóa ba file Excel trùng lặp trong `docs/` (bản gốc đã có trong `tai-lieu-nguon/`)

## Giai đoạn
| GĐ | Nội dung | Trạng thái |
|---|---|---|
| 0 | Phân tích tài liệu nguồn | ✅ phần agent · 🟡 chờ trả lời câu hỏi |
| 1 | Nền tảng | ⏳ chờ cho phép cài đặt |
| 2 | Giao diện, PWA | ⏳ |
| 3 | Thu chi hằng ngày | ⏳ (nhập lịch sử chính thức cần Q04, Q05, Q07, Q15) |
| 4 | Quyết toán B07 | ⏳ (chốt logic cần Q01, Q02, Q06, Q12, Q14, Q16) |
| 5 | Dự toán B14 | ⏳ (chốt logic cần Q02, Q03, Q13, Q16) |
| 6 | Văn thư, công việc | ⏳ (không bị chặn bởi câu hỏi tài chính) |
| 7 | Kiểm thử tổng thể | ⏳ |
| 8 | Triển khai | ⏳ chờ cho phép |

## GĐ0 – đã làm (07/12/2026)
- [x] Bốn tài liệu phân tích trong `docs/`
- [x] Golden riêng tư và script tạo lại, kiểm tra (`python3 scripts/giai-doan-0/kiem_tra_golden.py` → ĐẠT)
- [x] Codex rà soát chéo, các điểm đã được kiểm chứng và sửa
- [x] `.gitignore` chặn dữ liệu thật **mới**. Lưu ý: không gỡ được các file đã commit trước đó (xem Q19)
