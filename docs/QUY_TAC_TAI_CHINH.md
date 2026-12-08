# QUY TẮC TÀI CHÍNH – Giai đoạn 0

> Tài liệu ghi các quy tắc **trích từ file nguồn**, kèm địa chỉ ô làm căn cứ. Trạng thái của mỗi quy tắc:
> - ✅ **Đã xác minh:** quy tắc tái hiện đúng giá trị Excel (xem `kiem_tra_golden.py`). Điều này chưa có nghĩa là nghiệp vụ đã được duyệt.
> - ❓ **Chờ xác nhận:** chưa được dùng làm logic chính thức. Tham chiếu tới [VAN_DE_CAN_XAC_NHAN.md](VAN_DE_CAN_XAC_NHAN.md) theo mã Qxx.
> - 🔒 **Đã chốt:** Chủ tịch hoặc kế toán đã xác nhận. **Hiện chưa có quy tắc nào ở trạng thái này.**
>
> Ứng dụng **không** được viết cứng bất kỳ tỷ lệ nào trong tài liệu này vào mã nguồn. Mọi tỷ lệ được nạp vào bảng `ty_le_ap_dung` (xem [ANH_XA_EXCEL_DATABASE.md](ANH_XA_EXCEL_DATABASE.md)) kèm năm hiệu lực và căn cứ.

## 1. Quy tắc chung về tiền

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-TIEN-01 | Đơn vị tiền là **đồng**, không có phần lẻ thập phân | B07 `E9`, B14 `F12` "Đơn vị tính: đồng". Mọi giá trị trong 3 file đều là số nguyên | ✅ |
| R-TIEN-02 | Cả 100 công thức đều cho ra **số nguyên** với dữ liệu hiện có. Không có hàm ROUND nào | Kiểm tra tái hiện | ✅ |
| R-TIEN-03 | Phép nhân tỷ lệ có thể ra số lẻ với dữ liệu khác, ví dụ quỹ lương không chia hết. **Chưa biết cách làm tròn** (bước nào, kiểu làm tròn nào) | – | ❓ Q16 |
| R-TIEN-04 | Engine tính bằng số hữu tỷ hoặc decimal, chỉ làm tròn tại các điểm đã xác nhận. Lưu `DECIMAL(18,0)` | PLAN §9 | Quy tắc kỹ thuật |

## 2. Sổ thu chi hằng ngày (căn cứ `2026.xls`)

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-SO-01 | Tồn cuối tháng = Tồn đầu tháng + Tổng thu − Tổng chi | Mọi sheet: `F30 = +F4+F29-G29` | ✅ |
| R-SO-02 | Tồn đầu tháng sau = Tồn cuối tháng trước | `F4 = <tháng trước>!F30` (tháng 2–12) | ✅ |
| R-SO-03 | Tồn đầu tháng 1 là số **nhập tay** (49.263.200 cho năm 2026). Nguồn chưa rõ | `1-26!F4` | ❓ Q04, Q14 |
| R-SO-04 | Tổng thu và tổng chi tháng là tổng của mọi dòng trong tháng | `F29 = SUM(F6:F28)`, `G29 = SUM(G6:G28)` | ✅ |
| R-SO-05 | Cột F được dùng như **Thu**, cột G như **Chi**, dù tiêu đề ghi "Nợ"/"Có" | Theo R-SO-01 | ❓ Q04 |
| R-SO-06 | Sổ chỉ có **một** chuỗi số dư, không tách tiền mặt và ngân hàng | Bố cục sheet | ❓ Q05 |
| R-SO-07 | Số dư **được phép âm** trong file (7/12 tháng âm) | `F30` các tháng 3, 4, 7, 8, 10, 11, 12 | ❓ Q04 |
| R-SO-08 | Mỗi dòng chi thuộc đúng **một** nhóm: thăm hỏi, phong trào + CTV, khác (văn nghệ), chi hộ cấp trên, lương. Nhóm được suy ra từ công thức `H7`…`L7` | 128/128 dòng | ✅ (cách đọc) |
| R-SO-09 | Tổng nhóm tháng: `I29` thăm hỏi, `I30` phong trào, `I31` chi hộ, `I32` lương | Mọi sheet | ✅ |
| R-SO-10 | Tổng nhóm năm = tổng `I29..I32` của 12 tháng. File **sai ở K32** (thiếu tháng 10) | `12-26 !K29:K32` | ✅ (ứng dụng tính đủ 12 tháng; sai lệch của file ghi ở Q07) |
| R-SO-11 | Số phiếu thu và số phiếu chi được **đánh lại từ 1 mỗi tháng**, riêng cho thu và chi | Cột B, C | ❓ Q15 |
| R-SO-12 | Dòng thu **không** được phân loại nhóm | Không ô H–L nào tham chiếu cột F | ✅ |
| R-SO-13 | Khối dự trù `E43:F78` **không** tham gia số dư hay tổng phát sinh (ngược lại, `F43 = F30 + F41` đọc số dư để tính tồn dự kiến) | Không công thức chính nào tham chiếu khối này | ✅ |
| R-SO-14 | **Nhóm sổ ≠ mã TCCĐ.** Ví dụ nộp kinh phí cấp trên đang nằm trong nhóm "phong trào". Mã TCCĐ phải được gán **cho từng giao dịch**, không suy ra cứng từ nhóm | `6-26!G23`, `12-26 !G8` | ❓ Q06 |

## 3. Quyết toán – Mẫu B07-TLĐ (căn cứ file quyết toán 2025)

### 3.1 Quy tắc tổng hợp (cấu trúc mẫu, giống nhau ở cả hai bản)

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-B07-01 | [25] = [25.01] + [25.02] | `E16 = E17+E18` | ✅ |
| R-B07-02 | Cộng thu TCCĐ = [22] + [23] + [24] + [25] | `E19` | ✅ |
| R-B07-03 | [28] = [28.01] + [28.02] | `E20 = E21+E22` | ✅ |
| R-B07-04 | Tổng cộng thu (II) = Cộng thu TCCĐ + [28] + [40] + [47] | `E25` | ✅ |
| R-B07-05 | [34] = [34.01] + [34.02] + [34.03] | `E30` | ✅ |
| R-B07-06 | Cộng chi = [31] + [32] + [33] + [34] + [37] | `E35` | ✅ |
| R-B07-07 | Tổng cộng chi (III) = Cộng chi + [39] + [41] + [48] | `E39` | ✅ |
| R-B07-08 | [50] Tích lũy cuối kỳ = [10] + II − III − [46] | `E41 = E11+E25-E39-E40` | ✅ |
| R-B07-09 | Cột D (dự toán được giao) dùng cùng các công thức tổng như cột E | `D16`, `D19`, `D20`, `D25`, `D30`, `D35`, `D39`, `D41` | ✅ |

### 3.2 Quy tắc tính chỉ tiêu theo quỹ lương (phần dễ khác nhau theo năm)

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-B07-10 | [22] Đoàn phí = quỹ lương ĐPCĐ × (1% × 6 + 0,5% × 6) / 12. Tức là năm 2025 có **6 tháng 1% và 6 tháng 0,5%**, tính trên **cùng một quỹ lương năm** | `E13` cả hai bản | ✅ công thức / ❓ Q02 (tháng chuyển mức, quỹ lương theo kỳ) |
| R-B07-11a | **Phương án A** (`B07-2025`): [23] Thu KPCĐ = quỹ lương KPCĐ × 2%; [28.01] để trống | `B07-2025!E14` | ❓ Q01 |
| R-B07-11b | **Phương án B** (`C Loan sửa`): [23] để trống; [28.01] = quỹ lương KPCĐ × 2% × 75%; phần 25% là phải nộp cấp trên | `C Loan sửa!E21`, `C54` | ❓ Q01 |
| R-B07-12 | [28.02] hỗ trợ của cấp trên (36.000.000) được ghi thu, và **cùng số đó** được cộng vào chi [31] | `C Loan sửa!E22`, `E27` | ❓ Q01 |
| R-B07-13 | [31], [32], [33], [34.02] là số thực chi nhập tay (cộng điều chỉnh nếu có) | `E27:E32` | ✅ (cấu trúc) |

### 3.3 Thuyết minh mã 46 (TCCĐ phải nộp cấp trên)

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-B07-20 | Mỗi dòng có 3 cột thành phần: Kinh phí, Đoàn phí, Kinh phí tiết giảm theo NQ 9c. Tổng = tổng 3 cột | `F46:F49`, `F53:F55` | ✅ |
| R-B07-21 | Còn phải nộp lũy kế cuối kỳ = lũy kế đầu kỳ + phải nộp trong năm − đã nộp trong năm | `C Loan sửa!C56`, `D56` | ✅ chỉ ở bản C Loan sửa. Bản B07-2025 **không** có công thức này: `F49 = C49+D49+E49`, cả ba ô trống nên ra 0 |
| R-B07-22 | Phải nộp trong năm: KPCĐ = quỹ lương KPCĐ × 2% × 25%; ĐPCĐ = [22] × 30% | `C Loan sửa!C54`, `D54` | ❓ Q01, Q12 |
| R-B07-23 | [46] trên bảng chính = tổng còn phải nộp lũy kế cuối kỳ | `C Loan sửa!E40 = F56` | ❓ Q12 (bản B07-2025 dùng số nhập tay khác) |
| R-B07-24 | Đề xuất: [39] (đã nộp) trên bảng chính **bằng** tổng "đã nộp năm" của thuyết minh. Cả hai bản đều **không** thỏa: `B07-2025` có `E36` trống nhưng `F48` = 110.100.000; `C Loan sửa` có `E36` = 13.030.000 nhưng `F55` = 110.100.000 | `E36`, `F48`, `F55` | ❓ Q12 |
| R-B07-25 | Công thức `F56 = C56 + D56` bỏ qua cột E (NQ 9c), trong khi các dòng khác cộng đủ 3 cột | `C Loan sửa!F56` | ❓ Q12 |

### 3.4 Kiểm tra định mức (chỉ là ghi chú văn bản trong B07, không có công thức)
Các ghi chú `G27:G34` nêu tỷ lệ tối thiểu và tối đa. Ứng dụng **có thể cảnh báo** khi vượt định mức, nhưng **không chặn** và không tự điều chỉnh số liệu, cho tới khi xác nhận cách so sánh (theo nguồn thu nào, của năm nào) ❓ Q13.

## 4. Dự toán – Mẫu B14-TLĐ (căn cứ file dự toán 2026)

### 4.1 Tỷ lệ đọc được (đề xuất nạp vào `ty_le_ap_dung` cho năm 2026, **chờ xác nhận**)

| Khóa đề xuất | Giá trị trong file | Căn cứ | Ghi chú |
|---|---|---|---|
| `kpcd_ty_le_trich` | 2% | `F25`, `O11`, `H18` | Thống nhất giữa các ô |
| `kpcd_ty_le_co_so` | 75% | `F25`, `Q19` | Cấp trên giữ 25% (`O19`) |
| `dpcd_ty_le_trich` | **0,5%** | `F17`, `O12`, `N12` | ❓ Q02: ghi chú `H17` ghi 1%; DT 2025 dùng 1% |
| `dpcd_ty_le_nop_cap_tren` | 30% | `F40`, `O18` | Cơ sở giữ 70% (`Q18`) |
| `dinh_muc_31_kpcd_toi_thieu` | 60% của KPCĐ cơ sở | `F31`, `P25` | |
| `dinh_muc_31_dpcd_toi_thieu` | 40% của ĐPCĐ cơ sở | `F31`, `P26` | |
| `dinh_muc_32_toi_da` | 25% của KPCĐ cơ sở | `F32`, `P29` | |
| `dinh_muc_33_toi_da` | 15% của KPCĐ cơ sở | `F33`, `P32` | |
| `dinh_muc_34_toi_da` | 45% của ĐPCĐ cơ sở | `F34`, `P34` | |
| `dinh_muc_37_toi_da` | 15% của ĐPCĐ cơ sở | `F38`, `P36` | |

Kiểm tra: 60% + 25% + 15% = 100% KPCĐ cơ sở; 40% + 45% + 15% = 100% ĐPCĐ cơ sở. Vì vậy dự toán 2026 phân bổ **hết** nguồn cơ sở được sử dụng (427.500.000).

### 4.2 Công thức B14 (tái hiện được)

| Mã | Quy tắc | Căn cứ | Trạng thái |
|---|---|---|---|
| R-B14-01 | [22] = quỹ lương ĐPCĐ × `dpcd_ty_le_trich` | `F17` | ✅ / ❓ Q02 |
| R-B14-02 | [23] **để trống**: KPCĐ không ghi thu tại cơ sở mà ghi qua [28.01] | `F18` | ❓ Q01 (thống nhất với phương án B của B07) |
| R-B14-03 | [28.01] = quỹ lương KPCĐ × 2% × 75% | `F25` | ✅ |
| R-B14-04 | [31] = KPCĐ cơ sở × 60% + [22] × 70% × 40% | `F31` | ✅ |
| R-B14-05 | [32] = KPCĐ cơ sở × 25%; [33] = KPCĐ cơ sở × 15% | `F32`, `F33` | ✅ |
| R-B14-06 | [34] = [22] × 70% × 45%; [37] = [22] × 70% × 15% | `F34`, `F38` | ✅ |
| R-B14-07 | [60] = [22] × 30% (chỉ phần đoàn phí) | `F40` | ❓ Q13: nhãn ghi "ĐPCĐ, KPCĐ"; `O20` tính cả 25% KPCĐ = 154.500.000 |
| R-B14-08 | Tổng thu, cộng chi, tổng chi: công thức tổng như B07, mã bàn giao chi là **42** (B07 dùng 41) | `F23`, `F29`, `F39`, `F43` | ✅ |
| R-B14-09 | [50] = [10] + II − III (**không trừ** [70] dự phòng), dù nhãn ghi "−IV" | `F45` | ❓ Q13 |
| R-B14-10 | [10] tích lũy đầu kỳ: **nhập tay** | `F15` | ❓ Q03 |
| R-B14-11 | Cột D "Ước thực hiện năm trước": không có công thức, để trống | `D15:D45` | ❓ Q03 |
| R-B14-12 | Phần chưa chi hết của các khoản có mức trần được bổ sung cho các khoản có mức sàn | `N40` (văn bản) | ❓ Q13: chưa có công thức |

### 4.3 Khác biệt giữa B07 và B14 cần lưu ý trong mô hình dữ liệu
- Mã bàn giao chi: B07 dùng **41**, B14 dùng **42**.
- Mã nộp cấp trên: B07 dùng **39** (đã nộp) và **46** (còn phải nộp), B14 dùng **60** (phải nộp).
- Mã dự phòng **70** chỉ có trong B14.
- Thứ tự trình bày của nhóm thu trong công thức B14 khác B07 (`F17+F18+F20+F19`), nhưng kết quả cộng như nhau.

⇒ Mỗi biểu mẫu có **danh mục chỉ tiêu riêng theo phiên bản**, không dùng chung một danh mục mã cho cả hai.

## 5. Quan hệ giữa sổ thu chi, quyết toán và dự toán (chưa chốt)

| Mã | Đề xuất | Trạng thái |
|---|---|---|
| R-LK-01 | Số thực chi các mã 31/32/33/34/37/39 trong B07 = tổng giao dịch đã ghi sổ có mã tương ứng trong năm, cộng các bút toán điều chỉnh quyết toán (có lý do) | ❓ Q06 |
| R-LK-02 | Các mã 22/23/28.01 trong B07 có **nguồn chính là công thức theo quỹ lương**. Số thực thu trên sổ chỉ dùng để đối soát và báo chênh lệch | ❓ Q01, Q02 |
| R-LK-03 | [10] của B14 năm N = [50] của B07 năm N−1 đã duyệt | ❓ Q03: file 2026 không theo quy tắc này |
| R-LK-04 | Thu hộ và chi hộ cấp trên (ví dụ 311.000.000 tháng 1/2026) **không** là thu hay chi TCCĐ của cơ sở | ❓ Q14 |
| R-LK-05 | Số dư sổ (tiền thực) khác tích lũy TCCĐ. Cần một bảng đối chiếu riêng | ❓ Q14 |

## 6. Quy tắc nhập dữ liệu lịch sử từ `2026.xls`

| Mã | Quy tắc | Trạng thái |
|---|---|---|
| R-NHAP-01 | Chuẩn hóa tên sheet (bỏ khoảng trắng, đọc `m-yy`) và kiểm tra tiêu đề `A2` khớp tháng | Quy tắc kỹ thuật |
| R-NHAP-02 | Giao dịch lấy từ dòng 7–28, cột A–G (giá trị; nếu ô tiền là công thức như `5-26!G9` thì lưu cả công thức vào dấu vết). Nhóm lấy từ **công thức** `H7:L7` (R-NHAP-03). Ô nháp `J23:K24` bỏ qua. Khối dự trù `E43:F78`: **đề xuất không nhập**, chờ Q07 | ✅ / ❓ Q07 |
| R-NHAP-03 | Nhóm của dòng chi lấy từ công thức `H7`–`L7` | ✅ |
| R-NHAP-04 | Dòng trống ngày: **không tự điền**. Đưa vào danh sách chờ quyết định, có đề xuất "ngày của dòng trên" | ❓ Q15 |
| R-NHAP-05 | Dòng có số phiếu nhưng không có tiền: đưa vào danh sách chờ quyết định, không nhập là 0 | ❓ Q07 |
| R-NHAP-06 | Sau khi nhập, tổng thu, tổng chi và tồn cuối từng tháng **phải khớp** `F29`, `G29`, `F30` | ✅ (golden) |
| R-NHAP-07 | Lưu dấu vết nguồn: file, sheet, dòng, giá trị gốc, quyết định xử lý | Quy tắc kỹ thuật |
| R-NHAP-08 | Tên người và diễn giải được nhập vào DB như dữ liệu nhạy cảm, có kiểm soát quyền xem. Không đưa vào log | Quy tắc kỹ thuật |
