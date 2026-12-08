# VẤN ĐỀ CẦN XÁC NHẬN

> Danh sách các điểm nghiệp vụ **chưa đủ căn cứ** sau Giai đoạn 0. Phần tài chính phụ thuộc vào câu trả lời sẽ **không** được chốt hay dùng để nghiệm thu cho tới khi có trả lời được ghi nhận vào bảng này.
>
> Người cần trả lời: **CT** = Chủ tịch Công đoàn, **KT** = cán bộ tài chính/kế toán, **ND** = người dùng/quản trị dự án.
> Mức ưu tiên: 🔴 chặn Giai đoạn 3–5 · 🟠 chặn một phần · 🟢 không chặn.
> Trạng thái: `Mở` / `Đã trả lời` (ghi ngày, người trả lời, nội dung) / `Đóng`.

## A. Quyết toán và dự toán

### Q01 🔴 Bản quyết toán 2025 nào là bản chính thức? KPCĐ hạch toán theo cách nào? — KT, CT — `Mở`
- Hai bản cho hai kết quả tích lũy cuối kỳ khác nhau: `B07-2025!E41` = **157.222.900** và `C Loan sửa!E41` = **134.756.900**.
- `B07-2025` ghi KPCĐ 2% vào mã **23** (`E14 = F7*2%` = 388.280.000). `C Loan sửa` ghi 75% vào mã **28.01** (`E21` = 291.210.000) và coi 25% là phải nộp cấp trên. B14 2026 làm theo cách của `C Loan sửa` (F18 trống, `F25 = G8*2%*75%` = 301.500.000).
- `C Loan sửa` ghi thêm 36.000.000 vào 28.02 (cấp trên hỗ trợ) và cộng cùng số đó vào chi 3.1 (`E27 = 357159100+36000000`).
- **Cần trả lời:** bản nào đã nộp cấp trên? Có bản nào được cấp trên duyệt (cột F trống ở cả hai bản) không? Cách ghi KPCĐ đúng là mã 23 hay 28.01? Nếu có bản cuối cùng khác hai bản này, xin cung cấp.

### Q02 🔴 Tỷ lệ đoàn phí áp dụng là bao nhiêu và đổi từ khi nào? — KT — `Mở`
- B07 2025 `E13` tính 6 tháng 1% và 6 tháng 0,5% trên **cùng một quỹ lương năm**.
- `DT 2025!F16` dùng 1%. B14 2026 `F17` dùng 0,5%, nhưng ghi chú `H17` ghi "trích 1% TL đóng BHXH".
- **Cần trả lời:** tỷ lệ đoàn phí từ tháng nào là bao nhiêu, căn cứ văn bản nào? Quyết toán tính trên quỹ lương năm hay quỹ lương thực tế từng kỳ?

### Q03 🔴 Tích lũy đầu kỳ của dự toán lấy từ đâu? — KT — `Mở`
- B14 2026 `F15` = 146.562.000 là số nhập tay. Số này **trùng với đầu kỳ năm 2025** (B07 `E11`), không phải cuối kỳ 2025 (157.222.900 hoặc 134.756.900).
- Cột D "Ước thực hiện năm trước" của B14 trống toàn bộ.
- **Cần trả lời:** khi lập dự toán năm N, mã 10 lấy theo số nào? Cột D có bắt buộc điền không, và lấy từ đâu (sổ thu chi năm N−1, ước tính…)?

### Q12 🔴 Mã 39, mã 46 và phụ biểu thuyết minh không khớp nhau — KT — `Mở`
- `B07-2025`: `E40` (mã 46 "còn phải nộp") = 110.100.000 nhập tay, nhưng phụ biểu cùng sheet ghi 110.100.000 là **đã nộp** (`E48`, `F48`), và **còn phải nộp = 0** (`F49`). Mã 39 (đã nộp) để trống.
- `C Loan sửa`: `E36` (mã 39) = 13.030.000 chỉ là phần đoàn phí đã nộp (`D55`), trong khi tổng đã nộp `F55` = 110.100.000. `E40 = F56` = 22.466.000. `F56 = C56 + D56` bỏ qua cột "tiết giảm 9c".
- Số đầu kỳ −33.300.000: bản thứ nhất ghi ở cột "tiết giảm 9c", bản thứ hai ghi ở cột "Kinh phí".
- Cột "Dự toán được giao năm 2025": các số chi tiết (`D13`, `D21`, `D27`, `D28`, `D29`, `D32`) là nhập tay, các số tổng là công thức (`D25` = 516.200.000). `DT 2025` trong cùng file chưa có đầu vào nên không phải là nguồn của các số này.
- **Cần trả lời:** số đúng của mã 39 và mã 46 năm 2025? Khoản 33.300.000 thuộc loại nào? Số dự toán được giao lấy từ văn bản nào?

### Q13 🟠 Các điểm chưa rõ của mẫu B14 — KT — `Mở`
- `F40` (mã 60, nhãn "ĐPCĐ, KPCĐ phải nộp cấp trên") chỉ tính 30% đoàn phí = 54.000.000. Bảng phụ `O20` tính cả 25% KPCĐ = 154.500.000.
- `F45` (mã 50) = `F15 + F29 − F43`, **không trừ** dự phòng `F44` (mã 70), dù nhãn ghi "−IV".
- `N40` (nguyên văn): "Các nội dung được quy định tỷ lệ chi tối đa nếu không chi hết bổ sung cho các nội dung chi có tỷ lệ tối thiều". Chưa có công thức.
- Ghi chú định mức trong B07 (`G27:G34`) chỉ là văn bản.
- **Cần trả lời:** mã 60 có gồm KPCĐ không? Mã 50 có trừ dự phòng không? Quy tắc chuyển phần chưa chi hết là gì? Ứng dụng nên **cảnh báo** hay **chặn** khi vượt định mức, và so định mức với nguồn nào (dự toán hay thực thu)?

### Q16 🟠 Quy tắc làm tròn — KT — `Mở`
- Với dữ liệu hiện có, mọi công thức đều ra số nguyên, nhưng với quỹ lương khác có thể ra số lẻ.
- **Cần trả lời:** làm tròn đến đồng hay nghìn đồng? Làm tròn ở từng chỉ tiêu hay chỉ ở kết quả cuối?

### Q17 🟠 Thiếu dữ liệu để kiểm chứng phép tổng hợp từ sổ thu chi sang quyết toán — KT — `Mở`
- Sổ thu chi là năm **2026**, còn quyết toán là năm **2025**. Không có cặp dữ liệu cùng năm để chứng minh ứng dụng tổng hợp đúng từ sổ sang B07.
- **Cần:** sổ thu chi **năm 2025** (khuyến nghị), hoặc quyết toán **năm 2026** khi lập xong.

## B. Sổ thu chi

### Q04 🔴 Ý nghĩa các cột và số dư âm — KT — `Mở`
- Cột F tiêu đề "Nợ" nhưng được dùng như **thu**. Cột G tiêu đề "Có" nhưng được dùng như **chi** (`F30 = F4 + F29 − G29`).
- Tồn cuối âm ở 7/12 tháng, cuối năm là −116.335.526.
- Tồn đầu năm `1-26!F4` = 49.263.200 là số nhập tay.
- **Cần trả lời:** xác nhận F = thu, G = chi? Số dư âm nghĩa là gì (Công đoàn ứng trước, công ty tạm ứng, chưa ghi khoản thu)? Ứng dụng nên cảnh báo hay chặn khi chi làm số dư âm? Số 49.263.200 lấy từ đâu?

### Q05 🔴 Có tách tiền mặt và tài khoản ngân hàng không? — KT — `Mở`
- Sổ chỉ có một chuỗi số dư. Có dấu hiệu dùng ngân hàng (phí nộp tiền 32.000, `12-26 !G9`) và tiền mặt (nhắc tới "tiền mặt" trong diễn giải tháng 5).
- **Cần trả lời:** Công đoàn có bao nhiêu tài khoản hoặc quỹ? Đối soát với sổ phụ hay sao kê nào?

### Q06 🔴 Gán mã TCCĐ cho từng giao dịch — KT — `Mở`
- Sổ chỉ có 5 nhóm (thăm hỏi, phong trào + CTV, khác, chi hộ cấp trên, lương), không có mã TCCĐ.
- Nhóm "phong trào" có cả khoản **nộp kinh phí, đoàn phí cho cấp trên** (`6-26!G23` 80.000.000, `12-26 !G8` 96.966.000).
- **Cần trả lời:** bảng tương ứng nhóm → mã TCCĐ mặc định (31, 32, 33, 34.02, 37, 39…)? Ai chịu trách nhiệm gán mã cho từng giao dịch? Phí ngân hàng thuộc mã nào?

### Q07 🟠 Xử lý dữ liệu lỗi khi nhập lịch sử 2026 — KT — `Mở`
- `5-26` dòng 10: có số phiếu chi nhưng không có số tiền.
- `12-26 !K32`: tổng lương cả năm = 47.500.000, bỏ sót tháng 10 (15.000.000). Đúng phải là 62.500.000.
- Các dòng dự trù `E45:F78` (nhãn năm cũ "Q4/21") được chép qua mọi tháng. Riêng `F43 = F30 + F41` thay đổi theo số dư.
- `5-26!G9` là công thức `=28*500000` (28 suất × 500.000).
- **Cần trả lời:** dòng 10 tháng 5 là phiếu hủy hay thiếu số liệu? Có đồng ý bỏ khối dự trù cũ khi nhập không? Khi **xuất lại** sổ 2026 từ ứng dụng, tổng lương năm ghi 62.500.000 (đã sửa) hay giữ 47.500.000 như file, hay ghi cả hai kèm ghi chú điều chỉnh?

### Q14 🔴 Quan hệ giữa số dư sổ và tích lũy TCCĐ; thu hộ và chi hộ — KT — `Mở`
- Tồn đầu năm 2026 của sổ (49.263.200) khác tích lũy cuối 2025 trong B07.
- Có các cặp thu hộ và chi hộ: tháng 1 thu 311.000.000 "CĐ Tập đoàn hỗ trợ CNLĐ khó khăn", chi hộ cùng số tiền. Tháng 3 và tháng 9 có "thu hộ CĐCNHCVN", "thu hộ đoàn phí trong lương".
- **Cần trả lời:** số dư sổ 49.263.200 được nối với tích lũy B07 qua những khoản nào (tiền chưa thu, công nợ cấp trên, số tính theo quỹ lương…)? Dựa vào chứng từ nào và ai xác nhận? Thu hộ và chi hộ có được tính vào thu chi TCCĐ trên B07 không? "Thu hộ đoàn phí trong lương" là thu đoàn phí (mã 22) hay thu hộ cấp trên? "Tạm trích kinh phí CĐ" (200.000.000 và 242.672.000) là KPCĐ do công ty chuyển (mã 23 hay 28.01)? Khoản 242.672.000 (`5-26!F16`) ghi "còn lại năm 2025 và quý 1-2026": khi lập B07 phải tách cho từng kỳ thế nào?

### Q15 🟠 Đánh số phiếu và ngày trống — KT — `Mở`
- Số phiếu thu và chi đánh lại từ 1 **mỗi tháng**.
- 70 dòng có tiền nhưng để trống ngày.
- **Cần trả lời:** từ nay đánh số theo tháng hay theo năm (ảnh hưởng ràng buộc chống trùng)? Ngày trống có được hiểu là "cùng ngày với dòng trên" không? Ứng dụng có bắt buộc nhập ngày với giao dịch mới không? (Khuyến nghị: có.) Với dữ liệu lịch sử, nếu kế toán **không xác định được ngày** của một dòng có tiền, dòng đó có được ghi sổ và đưa lên B07 không (ví dụ ghi ngày cuối tháng kèm ghi chú)?

## C. Quy chế, phân quyền, vận hành

### Q08 🟠 Quy chế lập, duyệt, ghi sổ — CT — `Mở`
Ai lập phiếu, ai duyệt hoặc ghi sổ? Có được tự duyệt hay kiêm nhiệm không? Ai được khóa và mở lại kỳ? Ai được xem diễn giải có thông tin cá nhân hoặc sức khỏe? Ai được xuất dữ liệu?

### Q09 🟢 Định dạng xuất — KT — `Mở`
Mẫu nộp cấp trên dùng `.xlsx` hay `.xls`? File xuất cần **giữ công thức** hay chỉ giá trị? Có cần xuất bảng phụ phân phối `N11:Q40` không?

### Q10 🟢 Thông tin tổ chức — CT/ND — `Mở`
Họ tên và tài khoản Chủ tịch? Tên đơn vị và tên Công đoàn cấp trên chính xác (B07 và B14 2026 ghi "CĐ Công nghiệp Hóa chất Việt Nam", DT 2025 ghi "CĐ Công Thương Việt Nam")? Subdomain chính thức (`congdoan.cfc.io.vn`?)?

### Q11 🟢 Bộ skill UI/UX — ND — `Mở`
Bạn có bộ skill UI/UX muốn dùng không? Nếu không, agent tự xây skill cho dự án.

### Q18 🟢 Sheet ẩn `Kangatang` — KT — `Mở`
File quyết toán có sheet `Kangatang` ở trạng thái veryHidden, rỗng. Đây có phải sheet thừa không? (Không ảnh hưởng tới tính toán.)

### Q19 🔴 Dữ liệu thật đã nằm trên Git/GitHub — ND — `Mở`
Sáu file Excel thật (trong `docs/` và `tai-lieu-nguon/`) đã được commit vào repo có remote GitHub. Cần quyết định: repo đang public hay private? Có dùng `git rm --cached` để ngừng theo dõi không? Có xóa khỏi lịch sử commit không (viết lại lịch sử, cần cho phép rõ ràng)? Agent **không** tự thực hiện các việc này.

---

## Nhật ký trả lời

| Ngày | Mã | Người trả lời | Nội dung | Ảnh hưởng |
|---|---|---|---|---|
| | | | | |
