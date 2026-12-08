-- Tạo CSDL cho ứng dụng Công đoàn CFC và cấp quyền cho tài khoản ứng dụng `sa`.
-- Chạy bằng tài khoản quản trị MySQL (root). Không đụng tới CSDL của dự án khác.
CREATE DATABASE IF NOT EXISTS congdoan CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS congdoan_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON congdoan.* TO 'sa'@'%';
GRANT ALL PRIVILEGES ON congdoan_test.* TO 'sa'@'%';
FLUSH PRIVILEGES;
