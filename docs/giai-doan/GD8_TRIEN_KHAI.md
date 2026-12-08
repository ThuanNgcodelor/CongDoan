# GĐ8 – Triển khai Cloudflare Tunnel và bàn giao

**Mục tiêu:** đưa ứng dụng vào vận hành an toàn qua HTTPS.

## Điều kiện bắt đầu (xin phép)
- GĐ7 đạt
- Người dùng **cho phép triển khai** và xác nhận subdomain (Q10)
- Kiểm tra cấu hình `cloudflared` hiện có. **Không sửa** tunnel hay ingress của hệ thống khác; chỉ thêm ingress mới sau khi được đồng ý

## Công việc
- [ ] Build production; Fastify bind `127.0.0.1:<PORT>` phục vụ web và API
- [ ] PM2 (`ecosystem.config.cjs`), tự khởi động lại, khởi động cùng hệ thống, xoay vòng log
- [ ] `.env` production: `COOKIE_SECURE=true`, `TRUST_PROXY` đúng, secret mới
- [ ] Ingress Cloudflare Tunnel → port thực tế; HTTPS; API và dữ liệu riêng tư trả `no-store`
- [ ] Lịch sao lưu tự động và kiểm tra khôi phục
- [ ] Kiểm tra trên máy tính và điện thoại thật; cài PWA trên Android và iOS
- [ ] Kế hoạch rollback (phiên bản trước, migration down hoặc khôi phục)
- [ ] `docs/DEPLOYMENT.md`, hướng dẫn vận hành, hướng dẫn người dùng tiếng Việt

## Tiêu chí hoàn thành
Người dùng xác nhận vận hành; health check xanh; đã thử rollback.
