# PHÂN TÍCH FILE NGUỒN – Giai đoạn 0

> Ngày phân tích: 07/12/2026. Người thực hiện: Claude (agent chính), Codex (rà soát chéo, chỉ đọc).
> Tài liệu chỉ ghi những gì **đọc được trong file**. Mọi điểm cần diễn giải nghiệp vụ được đánh dấu ❓ và chuyển sang [VAN_DE_CAN_XAC_NHAN.md](VAN_DE_CAN_XAC_NHAN.md).
> Theo nguyên tắc bảo mật, tài liệu **không ghi tên người** hay nội dung có thông tin cá nhân. Khi cần dẫn chứng, tài liệu trích theo địa chỉ ô.

## 0. Phương pháp và công cụ

| Việc | Công cụ | Ghi chú |
|---|---|---|
| Đọc `.xls` (BIFF8) | Python `xlrd 2.0.1`, có `formatting_info` | `xlrd` không trả về công thức, nên đã giải mã bản ghi FORMULA (0x0006) bằng `xlrd.formula.decompile_formula`. Script: [scripts/giai-doan-0/doc_cong_thuc_xls.py](../scripts/giai-doan-0/doc_cong_thuc_xls.py) |
| Đọc `.xlsx` | `openpyxl 3.1.5`, đọc hai lần: lấy công thức và lấy giá trị lưu sẵn | openpyxl **không tính lại** công thức. Giá trị dùng là giá trị Excel đã lưu |
| Tạo bộ đối chiếu | [scripts/giai-doan-0/tao_golden.py](../scripts/giai-doan-0/tao_golden.py) → `tests/golden/*.json` | Không chứa tên người hay diễn giải. Vẫn có ngày, số tiền giao dịch thật, nên thư mục là **riêng tư** (đã đưa vào `.gitignore`) và tạo lại được từ nguồn |
| Kiểm tra tái hiện | [scripts/giai-doan-0/kiem_tra_golden.py](../scripts/giai-doan-0/kiem_tra_golden.py) | So golden với dữ liệu tạo lại từ nguồn; tính lại bằng `Fraction` (số hữu tỷ chính xác); chỉ chấp nhận sai lệch nguồn đã biết. Đã thử cố ý sửa golden (công thức, ngày, tổng, đầu vào) và script đều phát hiện |

**Kết quả kiểm tra tái hiện:** cả **100 công thức** trong B07-2025 (24), C Loan sửa (30), DT 2025 (15) và B14 (31) đều được tính lại **khớp tuyệt đối** với giá trị Excel lưu sẵn, và mọi kết quả đều là số nguyên. Chuỗi số dư 12 tháng của sổ thu chi cũng khớp. Không có file nào chứa macro, liên kết ngoài hay defined name. File gốc không bị sửa: bản trong `tai-lieu-nguon/` giống byte-to-byte với bản trong `docs/`.

---

## 1. `2026.xls` – Sổ thu chi hằng ngày năm 2026

### 1.1 Thông tin file
- Định dạng thực: Composite Document File (BIFF8, Excel 97–2003), code page 1252. File tạo năm 2019 và được dùng lại qua nhiều năm.
- Có 12 sheet, đều ở trạng thái hiện, sắp **ngược** từ `12-26 ` đến `1-26`. Hai tên sheet `6-26 ` và `12-26 ` có **dấu cách ở cuối**.
- Không có sheet ẩn, dòng ẩn, cột ẩn hay defined name, và không có vùng in được định nghĩa.
- Mỗi sheet có 78 dòng. Ô gộp gồm `A2:G2` (tiêu đề tháng) và `D38:E39`.

### 1.2 Bố cục một sheet tháng

| Vùng | Nội dung | Loại ô |
|---|---|---|
| `A2` | "THÁNG m NĂM 2026" | Trình bày |
| `E4`/`F4` | "Tồn đầu kỳ" / số tiền | Tháng 1: **nhập tay** (49.263.200). Tháng 2–12: **công thức** `=<tháng trước>!F30` |
| `A5:L5` | Tiêu đề cột (xem 1.3) | Trình bày |
| Dòng 7–28 | Mỗi dòng là một phiếu thu hoặc phiếu chi | **Nhập** (A–G). Ngoại lệ: `5-26!G9 = 28*500000` (14.000.000) là công thức |
| `H7`, `I7`, `J7`, `K7`, `L7` | Tổng chi theo nhóm của cả tháng, là công thức **cộng các ô G được chọn**. Trên 12 tháng có **29 ô công thức**, các ô của nhóm không phát sinh để trống. `J7` luôn trống | **Tính** (cũng là nơi lưu phân loại, xem 1.4) |
| `E29`/`F29`/`G29` | "Tổng phát sinh": `F29=SUM(F6:F28)`, `G29=SUM(G6:G28)` | Tính |
| `F30` | Tồn cuối kỳ: `=+F4+F29-G29` | Tính |
| `I29:J32` | Tổng nhóm của tháng: `I29=H7` (thăm hỏi), `I30=I7` (phong trào), `I31=K7` (chi hộ cấp trên), `I32=L7` (lương CBCĐ). Cột J là nhãn. Ngoại lệ: tháng không phát sinh nhóm thì ô trỏ tới ô trống ở dòng 10 (`I30=I10` ở tháng 2 và 11; `I31=K10` ở 9 tháng; `I32=L10` ở 9 tháng), nên kết quả bằng 0. Riêng tháng 4 có `L10 = L7` (16.400.000) | Tính |
| `12-26 !K29:K32` | Tổng nhóm **cả năm**, cộng `I29..I32` liên sheet | Tính (có lỗi, xem 1.6) |
| `G41`, `E43:F78` | Khối "dự trù/tạm tính": `F43 = F30 + F41` ("tong kp du tru", **thay đổi theo số dư từng tháng**), rồi các dòng dự trù "Du tru chi qua tet 500k/phan", nộp ĐP+KP "Q4/21"… với công thức kiểu `248*500000` | **Không phải giao dịch**. Các dòng dự trù 45–78 giống nhau ở mọi tháng và có nhãn năm cũ (Q4/21) |
| `J23`, `K23`, `K24` (tháng 2–5) | `J23=J18`, `K23=J23*25%`, `K24=J23*30%`, đều bằng 0 | Ô nháp, không dùng |

### 1.3 Cột dữ liệu (dòng 7–28)

| Cột | Tiêu đề gốc | Ý nghĩa đọc được | Kiểu / định dạng |
|---|---|---|---|
| A | Ngày | Ngày chứng từ | Số ngày Excel, định dạng `m/d/yy`. **70 dòng để trống** ❓ |
| B | Thu | Số phiếu thu, **đánh lại từ 1 mỗi tháng** | Số nguyên |
| C | Chi | Số phiếu chi, **đánh lại từ 1 mỗi tháng**, liên tục, không có khoảng trống | Số nguyên |
| D | Tên | Người nộp hoặc người nhận | Văn bản, **có thông tin cá nhân** |
| E | Nội dung thu chi | Diễn giải | Văn bản, có thể chứa **thông tin sức khỏe** (thăm ốm, viếng tang…) |
| F | "Nợ " | **Số tiền thu**, vì `F30 = F4 + F29 − G29` ❓ | Kế toán `#,##0`, VND |
| G | "Có" | **Số tiền chi** ❓ | Như trên |
| H–L | thăm hỏi / phong trào + l ctac vien / khác (văn nghệ) / Chi hộ CĐ cấp trên / Luong | Nhóm phân loại chi (chỉ có giá trị ở dòng 7, xem 1.4) | Tính |

### 1.4 Cách sổ phân loại khoản chi (phát hiện quan trọng)

Các ô `H7`, `I7`, `J7`, `K7`, `L7` **không phải số nhập tay**. Mỗi ô là công thức cộng một tập các ô ở cột G. Ví dụ ở `1-26`:

```
H7 = G7+G8+G9+G11+G17+G18+G10+G15+G16   (thăm hỏi)
I7 = G13+G14                            (phong trào + CTV)
K7 = G21                                (chi hộ cấp trên)
L7 = G12                                (lương)
```

⇒ **Nhóm của từng dòng chi có thể suy ra chính xác** dựa vào việc ô nhóm nào tham chiếu tới dòng đó. Đã kiểm tra trên cả 12 tháng:
- 128/128 dòng chi đều thuộc **đúng một** nhóm. Không có dòng chưa phân loại hay thuộc hai nhóm.
- Nhóm "khác (văn nghệ)" (cột J) **không được dùng** trong năm 2026.
- Ngoại lệ: `4-26!L10 = L7` (ô trung gian), và `I32` của tháng 4 tham chiếu `L10`. Kết quả vẫn đúng.

⚠️ **Nhóm phân loại không tương đương mã TCCĐ.** Nhóm "phong trào" có cả các khoản **nộp kinh phí cho cấp trên** (`6-26!G23` = 80.000.000 "Nộp ĐPCĐ…", `12-26 !G8` = 96.966.000 "nộp kinh phí + đoàn phí…"). Theo B07, các khoản này thuộc mã 39 (đã nộp cấp trên), không thuộc mã 31/32. Nhóm "thăm hỏi" có cả khoản viếng tang người ngoài đơn vị. Ngoài ra có phí ngân hàng (`12-26 !G9` = 32.000) ❓.

### 1.5 Số liệu tổng hợp (giá trị Excel = giá trị tính lại)

| Tháng | Tồn đầu (F4) | Thu (F29) | Chi (G29) | Tồn cuối (F30) | Số dòng thu/chi |
|---|---:|---:|---:|---:|---:|
| 1 | 49.263.200 | 511.000.000 | 337.100.000 | 223.163.200 | 2/13 |
| 2 | 223.163.200 | 0 | 4.500.000 | 218.663.200 | 0/8 |
| 3 | 218.663.200 | 1.000.000 | 220.853.200 | **−1.190.000** | 2/19 |
| 4 | −1.190.000 | 0 | 43.977.000 | −45.167.000 | 0/6 |
| 5 | −45.167.000 | 242.672.000 | 57.805.000 | 139.700.000 | 1/9 (*) |
| 6 | 139.700.000 | 500.000 | 121.371.400 | 18.828.600 | 1/20 |
| 7 | 18.828.600 | 0 | 53.439.000 | −34.610.400 | 0/16 |
| 8 | −34.610.400 | 0 | 3.875.000 | −38.485.400 | 0/9 |
| 9 | −38.485.400 | 94.716.874 | 39.619.000 | 16.612.474 | 4/10 |
| 10 | 16.612.474 | 0 | 34.650.000 | −18.037.526 | 0/12 |
| 11 | −18.037.526 | 0 | 1.000.000 | −19.037.526 | 0/3 |
| 12 | −19.037.526 | 0 | 97.298.000 | **−116.335.526** | 0/3 |
| **Năm** | **49.263.200** | **849.888.874** | **1.015.487.600** | **−116.335.526** | 10/128 (*) |

(*) Ngoài ra `5-26` dòng 10 có số phiếu chi (số 4) nhưng **không có số tiền**. Dòng này không được tính trong số dòng chi.

Tổng chi cả năm theo nhóm, tính từ từng dòng: thăm hỏi 35.800.000, phong trào + CTV 603.187.600, chi hộ cấp trên 314.000.000, lương 62.500.000, khác 0. Tổng các nhóm bằng tổng chi.

Các loại khoản thu đọc được (diễn giải đã lược tên người):
- Tạm trích kinh phí CĐ (`1-26` 200.000.000; `5-26` 242.672.000 "còn lại năm 2025 và quý 1-2026").
- Thu tiền CĐ Tập đoàn hỗ trợ CNLĐ khó khăn 311.000.000 (`1-26!F20`), cùng tháng chi hộ đúng số này (`G21`).
- Thu hộ đoàn phí trong lương (`9-26`: 29.020.725 và 47.496.149).
- Thu hộ CĐ cấp trên (quà 8/3, khen thưởng, hỗ trợ tháng công nhân).
- Thu tiền khen thưởng con đoàn viên.

### 1.6 Sai sót và điểm bất thường trong file

| # | Vị trí | Mô tả |
|---|---|---|
| S1 | `12-26 !K32` | Tổng lương cả năm = 47.500.000, **bỏ sót `10-26!I32`** (15.000.000). Đúng phải là 62.500.000 |
| S2 | `12-26 !K30`, `K31`, `K32` | Chỉ cộng một số tháng. Hiện các tháng bị bỏ có giá trị 0 nên không lệch (trừ S1), nhưng cấu trúc công thức dễ sai |
| S3 | 70 dòng | Có tiền nhưng để trống ngày ❓ |
| S4 | `5-26` dòng 10 | Có số phiếu nhưng không có số tiền ❓ |
| S5 | Tháng 3, 4, 7, 8, 10, 11, 12 | Tồn cuối âm ❓ |
| S6 | Khối `E45:F78` | Các dòng dự trù năm cũ được chép qua mọi tháng (riêng `F43`, `F55`, `F70`, `F78` thay đổi theo số dư) |
| S7 | Tiêu đề F/G | Ghi "Nợ/Có" nhưng được dùng như Thu/Chi ❓ |

---

## 2. `Phuong Loan QT PB Cần Thơ 2025 - R.xlsx` – Quyết toán năm 2025

### 2.1 Thông tin file
- Định dạng: OOXML (`.xlsx`). Tạo bởi "Dell 1", sửa lần cuối bởi "KETOAN_CHI DIEN" ngày 21/01/2026.
- Không có liên kết ngoài hay defined name. Không có vùng in hay tiêu đề in được định nghĩa.

| Sheet | Trạng thái | Vùng | Công thức | Ghi chú |
|---|---|---|---:|---|
| `Kangatang` | **veryHidden** | A1 (rỗng) | 0 | Không có dữ liệu ❓ (có thể là sheet rác hoặc dấu vết add-in) |
| `B07-2025` | Hiện | A1:L52 | 24 | Bản quyết toán thứ nhất. A2 chưa điền tên CĐCS |
| `C Loan sửa` | Hiện | A1:L59 | 30 | Bản quyết toán thứ hai, đã điền tên CĐCS ❓ bản nào chính thức |
| `DT 2025` | Hiện | A1:N50 | 15 | Mẫu B14 năm 2025, **chưa nhập đầu vào** (G8:G9 trống ⇒ mọi kết quả = 0) |

Định dạng in của hai sheet B07: khổ giấy `paperSize=9` (A4), hướng dọc, lề trái và phải 0, lề trên 0,25". Định dạng số `_(* #,##0_);_(* (#,##0);_(* "-"??_)` (dấu `-` khi bằng 0). Có data validation kiểu decimal cho `D11:E41` (hoặc `D11:E48`) với thông báo "Yêu cầu nhập đúng định dạng số tiền".

### 2.2 Cấu trúc biểu mẫu B07-TLĐ (dùng cho CĐCS)

**Phần A – Chỉ tiêu cơ bản (đầu vào):** `C7` số lao động tính quỹ lương đóng KPCĐ ("267 người", dạng **văn bản**), `C8` số đoàn viên ("260 người", văn bản), `F7` quỹ lương đóng KPCĐ = 19.414.000.000, `F8` quỹ lương đóng ĐPCĐ = 30.576.000.000.

**Phần B – Bảng chỉ tiêu** (cột: TT | Nội dung | Mã | D "Dự toán được giao năm 2025" | E "Quyết toán năm 2025" | F "Cấp trên duyệt" | G–L ghi chú định mức, gộp ô):

| Dòng | TT | Mã | Chỉ tiêu | Công thức E (B07-2025) | Công thức E (C Loan sửa) |
|---|---|---|---|---|---|
| 11 | I | 10 | Tích lũy đầu kỳ | nhập 146.562.000 | nhập 146.562.000 |
| 13 | 2.1 | 22 | Thu đoàn phí | `((F8*1%*6)+(F8*0.5%*6))/12` = 229.320.000 | giống |
| 14 | 2.2 | 23 | Thu KPCĐ | `=+F7*2%` = 388.280.000 | **trống** |
| 15 | 2.3 | 24 | NSNN hỗ trợ | – | – |
| 16 | 2.4 | 25 | Thu khác = 25.01 + 25.02 | `E17+E18` | giống |
| 19 | | | Cộng thu TCCĐ | `E13+E14+E15+E16` | giống |
| 20 | 2.5 | 28 | TCCĐ cấp trên cấp = 28.01 + 28.02 | `E21+E22` = 0 | = 327.210.000 |
| 21 | | 28.01 | … theo phân phối | – | `=F7*2%*75%` = 291.210.000 |
| 22 | | 28.02 | … hỗ trợ | – | nhập 36.000.000 |
| 23–24 | 2.6, 2.7 | 40, 47 | Nhận bàn giao; khác tăng nguồn | – | – |
| 25 | II | | Tổng cộng thu | `E19+E20+E23+E24` = **617.600.000** | = **556.530.000** |
| 27 | 3.1 | 31 | Chi chăm lo, bảo vệ, đào tạo | nhập 357.159.100 | `=357159100+36000000` = 393.159.100 |
| 28 | 3.2 | 32 | Chi tuyên truyền | 62.217.000 | giống |
| 29 | 3.3 | 33 | Chi quản lý hành chính | 30.763.000 | giống |
| 30 | 3.4 | 34 = 34.01+34.02+34.03 | Lương, phụ cấp | `E31+E32+E33`; E32 = 46.700.000 | giống |
| 34 | 3.5 | 37 | Chi khác | – | – |
| 35 | | | Cộng chi | `E27+E28+E29+E30+E34` = 496.839.100 | = 532.839.100 |
| 36 | 3.6 | 39 | TCCĐ **đã nộp** cấp trên | – | nhập 13.030.000 |
| 37–38 | 3.7, 3.8 | 41, 48 | Bàn giao; khác giảm nguồn | – | – |
| 39 | III | | Tổng cộng chi | `E35+E36+E37+E38` = 496.839.100 | = 545.869.100 |
| 40 | IV | 46 | TCCĐ **còn phải nộp** cấp trên | nhập 110.100.000 | `=F56` = 22.466.000 |
| 41 | V | 50 | Tích lũy cuối kỳ (V = I + II − III − IV) | `E11+E25-E39-E40` = **157.222.900** | = **134.756.900** |

Cột D (dự toán được giao) giống nhau ở cả hai bản. Các **số chi tiết là nhập tay**: D13 = 264.500.000, D21 = 251.700.000, D27 = 225.080.000, D28 = 62.925.000, D29 = 37.755.000, D32 = 83.317.500. Các **số tổng là công thức**: D25 = 516.200.000, D39 = 409.077.500, D41 = 107.122.500. DT 2025 trong cùng file không tính ra các số chi tiết này ❓. Cột F "Cấp trên duyệt" trống.

Ghi chú định mức (G27:G34, văn bản): 3.1 "Tối thiểu 60% nguồn thu kinh phí + 40% nguồn thu đoàn phí CĐCS được sử dụng"; 3.2 "Tối đa 25% KPCĐ CĐCS được sử dụng"; 3.3 "Tối đa 15% KPCĐ…"; 3.4 "Tối đa 45% nguồn thu đoàn phí…"; 3.5 "Tối đa 15% nguồn thu đoàn phí…".

**Phần C – Thuyết minh mã 46** (cột: Kinh phí | Đoàn phí | Kinh phí tiết giảm theo NQ 9c | Tổng cộng):

| Dòng | B07-2025 (A45:F49) | C Loan sửa (A52:F56) |
|---|---|---|
| 1. Còn phải nộp lũy kế đến 31/12/2024 | E46 = −33.300.000 (cột "tiết giảm 9c") | C53 = −33.300.000 (cột "Kinh phí") |
| 2. Phải nộp theo QT/DT 2025 | E47 = `110100000+33300000` = 143.400.000 | C54 = `F7*2%*25%` = 97.070.000; D54 = `E13*30%` = 68.796.000; F54 = 165.866.000 |
| 3. Đã nộp năm 2025 | E48 = `E47+E46` = 110.100.000 | C55 = `F7*2%*25%` = 97.070.000; D55 = 13.030.000; E55 = `E54+E53` = 0; F55 = 110.100.000 |
| 4. Còn phải nộp lũy kế đến 31/12/2025 | F49 = 0 | C56 = −33.300.000; D56 = 55.766.000; F56 = `C56+D56` = 22.466.000 |

Phần ký: "NGƯỜI LẬP BIỂU" (A52 hoặc A59), "TM. BAN CHẤP HÀNH" (D52 hoặc D59). Không có ô ngày ký.

### 2.3 Khác biệt cốt lõi giữa hai bản B07 ❓
1. **KPCĐ:** B07-2025 ghi toàn bộ 2% vào mã 23 (thu tại cơ sở). C Loan sửa ghi 75% vào mã 28.01 (cấp trên phân phối) và coi 25% là phải nộp cấp trên.
2. **Hỗ trợ của cấp trên 36.000.000:** C Loan sửa ghi thu ở 28.02 và cộng vào chi 3.1.
3. **Mã 39/46:** B07-2025 ghi 110.100.000 vào mã 46 "còn phải nộp", trong khi thuyết minh của chính bản này cho thấy đó là số **đã nộp** (E48) và số còn phải nộp = 0 (F49). C Loan sửa ghi 13.030.000 (chỉ phần đoàn phí) vào mã 39, còn mã 46 = 22.466.000.
4. Kết quả tích lũy cuối kỳ chênh nhau 22.466.000 (157.222.900 so với 134.756.900).

### 2.4 Sheet `DT 2025`
Bố cục B14 cũ, đơn vị cấp trên ghi "CÔNG ĐOÀN CÔNG THƯƠNG VIỆT NAM" (khác với B07 và B14 2026 ghi "CÔNG ĐOÀN CÔNG NGHIỆP HÓA CHẤT VIỆT NAM"). Đoàn phí tính theo `F16 = G9*1%` (**1%**), các công thức còn lại giống B14 2026. Đầu vào trống. Ngày ký "năm 202".

---

## 3. `PBCT - Mẫu B14 CĐCS 2026 có công thức- Du toan 2026.xlsx` – Dự toán 2026

### 3.1 Thông tin file
- Định dạng: OOXML. Sửa lần cuối ngày 06/10/2026. Có một sheet `DT Mẫu 2025 có công thức` (tên sheet ghi 2025, nội dung là 2026).
- Có 57 vùng ô gộp, không có sheet, dòng hay cột ẩn, không có data validation, không có vùng in được định nghĩa. In A4 dọc, lề L 0,33 / R 0,2 / T 0,45 / B 0,75.
- Tiêu đề: "Mẫu: B14-TLĐ (Ban hành kèm theo Hướng dẫn số 47/HD-TLĐ ngày 30/12/2021 của Tổng Liên đoàn)".

### 3.2 Đầu vào (phần A)
| Ô | Ý nghĩa | Giá trị |
|---|---|---|
| C8 | Số lao động tính quỹ lương đóng KPCĐ | 270 |
| C9 | Số đoàn viên | 270 |
| C10 | Số cán bộ CĐ chuyên trách | 0 |
| G8 | Quỹ lương đóng KPCĐ | 20.100.000.000 |
| G9 | Quỹ lương đóng ĐPCĐ | 36.000.000.000 |
| F15 | Tích lũy đầu kỳ (mã 10) | 146.562.000 (**nhập tay**) |
| F44 | Kinh phí dự phòng (mã 70) | 0 (nhập tay) |

### 3.3 Bảng chỉ tiêu (cột F "Dự toán năm nay"; cột D "Ước thực hiện năm trước" để **trống toàn bộ**)

| Dòng | Mã | Chỉ tiêu | Công thức | Giá trị |
|---|---|---|---|---:|
| 15 | 10 | Tích lũy đầu kỳ | nhập | 146.562.000 |
| 17 | 22 | Thu đoàn phí | `G9*0.5%` (ghi chú H17: "trích 1% TL đóng BHXH") | 180.000.000 |
| 18 | 23 | Thu KPCĐ | **trống** (ghi chú H18: "trích 2%…") | – |
| 19 | 24 | NSNN hỗ trợ | – | – |
| 20 | 25 | Thu khác | `F21+F22` | 0 |
| 23 | | Cộng thu TCCĐ | `F17+F18+F20+F19` | 180.000.000 |
| 24 | 28 | Cấp trên cấp | `F25+F26` | 301.500.000 |
| 25 | 28.01 | … theo phân phối | `G8*2%*75%` | 301.500.000 |
| 26 | 28.02 | … hỗ trợ | – | – |
| 27, 28 | 40, 47 | | – | – |
| 29 | | Tổng cộng thu | `F17+F18+F20+F24+F27+F19+F28` | **481.500.000** |
| 31 | 31 | Chi chăm lo… | `G8*2%*75%*60% + F17*70%*40%` | 231.300.000 |
| 32 | 32 | Tuyên truyền | `(G8*2%*75%)*25%` | 75.375.000 |
| 33 | 33 | Quản lý hành chính | `(G8*2%*75%)*15%` | 45.225.000 |
| 34 | 34 | Lương, phụ cấp | `(F17*70%)*45%` | 56.700.000 |
| 38 | 37 | Chi khác | `(F17*70%)*15%` | 18.900.000 |
| 39 | | Cộng chi | `F31+F32+F33+F34+F38` | 427.500.000 |
| 40 | 60 | ĐPCĐ, KPCĐ phải nộp cấp trên | `F17*30%` | 54.000.000 |
| 41, 42 | 42, 48 | Bàn giao; giảm nguồn | – | – |
| 43 | | Tổng cộng chi | `SUM(F39:F42)` | **481.500.000** |
| 44 | 70 | Dự phòng | nhập 0 | 0 |
| 45 | 50 | Tích lũy cuối kỳ (nhãn: "IV=I+II−III−IV") | `F15+F29-F43` (không trừ F44) | **146.562.000** |

Các mã con 25.01, 25.02, 34.01, 34.02, 34.03 có trong bảng nhưng không có giá trị.

### 3.4 Bảng phụ `N11:Q40` (tính phân phối, nằm ngoài vùng in chính)
- `O11 = G8*2%` = 402.000.000 (Kinh phí 2%); `O12 = G9*0.5%` = 180.000.000 (Đoàn phí 0,5%).
- Cấp trên: `O18 = O12*30%` = 54.000.000; `O19 = O11*25%` = 100.500.000; `O20 = O18+O19` = 154.500.000.
- Cơ sở: `Q18 = O12*70%` = 126.000.000; `Q19 = O11*75%` = 301.500.000; `Q20` = 427.500.000.
- Định mức: `P25 = Q19*60%` = 180.900.000; `P26 = Q18*40%` = 50.400.000; `P27` = 231.300.000; `P29 = Q19*25%`; `P32 = Q19*15%`; `P34 = Q18*45%`; `P36 = Q18*15%`; `P38 = SUM(P27:P36)` = 427.500.000.
- `N40` (văn bản, nguyên văn): "(Các nội dung được quy định tỷ lệ chi tối đa nếu không chi hết bổ sung cho các nội dung chi có tỷ lệ tối thiều)".

### 3.5 Nhận xét về mô hình B14 2026
- Đây là dự toán **cân đối**: tổng chi = tổng thu (481.500.000), nên tích lũy cuối kỳ = tích lũy đầu kỳ.
- Mọi khoản chi được tính bằng tỷ lệ cố định trên nguồn, không có số nhập tay.
- Có các điểm mâu thuẫn: H17 với F17 (1% so với 0,5%); F18 để trống; F40 so với O20 (chỉ tính đoàn phí hay cả KPCĐ); F45 không trừ dự phòng; F15 trùng với tích lũy **đầu kỳ** 2025 (B07 E11) chứ không phải cuối kỳ; ô ký C48 ghi "năm 2025"; tên sheet ghi "2025".

---

## 4. Quan hệ giữa ba file

```
Sổ thu chi 2026 (2026.xls) ──(chưa có ánh xạ mã)──▶ Quyết toán B07 năm 2026 (chưa có file)
Quyết toán B07 2025 ──(F15? chưa rõ)──▶ Dự toán B14 2026 ──(cột D)──▶ Dự toán B14 2027
```

- **Không có công thức liên kết giữa các workbook.**
- **Sổ thu chi (2026) và quyết toán (2025) thuộc hai năm khác nhau.** Vì vậy chưa có cặp dữ liệu nào để kiểm chứng phép tổng hợp từ sổ sang B07. Golden test cho phần tổng hợp cần **sổ thu chi năm 2025** hoặc **quyết toán năm 2026** ❓.
- Tồn đầu năm 2026 của sổ (49.263.200) khác với tích lũy cuối 2025 của cả hai bản B07 (157.222.900 hoặc 134.756.900). Số dư sổ là **tiền thực có**, còn tích lũy B07 là **tích lũy TCCĐ theo quyết toán** (gồm cả số tính theo quỹ lương, công nợ cấp trên…). Hai khái niệm này khác nhau và cần bảng đối chiếu ❓.
- B07 (cột D) lấy dự toán được giao năm 2025, nhưng DT 2025 trong file chưa có đầu vào. Nguồn của số được giao là văn bản giao dự toán của cấp trên ❓.
