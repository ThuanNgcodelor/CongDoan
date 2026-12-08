# MASTER PLAN – ỨNG DỤNG QUẢN LÝ CÔNG ĐOÀN CÔNG TY CFC

> Phiên bản 2 – hoàn thiện ngày 07/12/2026 sau khi Claude và Codex cùng đọc ba file Excel nguồn và đối chiếu chéo kết quả.
> Bản này thay thế bản nháp đầu tiên. Bản nháp được viết khi chưa ai đọc file Excel. Các điểm mới được đánh dấu **[MỚI]**, các điểm đã sửa được đánh dấu **[SỬA]**.
> Đây là bản kế hoạch. Mọi lựa chọn đề xuất ở đây chưa phải là xác nhận nghiệp vụ của Công đoàn.

---

## 1. Mục tiêu và phạm vi MVP

Xây dựng Web App/PWA quản lý Công đoàn Công ty Cổ phần Phân bón và Hóa chất Cần Thơ, tên làm việc là **CÔNG ĐOÀN CFC**. Ứng dụng dùng được trên máy tính, điện thoại Android, iPhone và máy tính bảng. Ưu tiên nhanh, nhẹ, dễ dùng, bảo mật, dễ bảo trì và dễ mở rộng.

Phạm vi giai đoạn đầu:
- **Tài chính Công đoàn:** thu chi hằng ngày, báo cáo dòng tiền, quyết toán thu chi tài chính (mẫu B07-TLĐ) và dự toán năm sau (mẫu B14-TLĐ), căn cứ ba file Excel nguồn.
- **Văn thư và giao việc:** công văn đến, công văn đi, phân công, theo dõi tiến độ lập báo cáo và trình duyệt. Quy trình mô phỏng cách quản lý công việc của Base nhưng đơn giản hơn.
- **Công văn đi và báo cáo chuyên đề:** khen thưởng, hỗ trợ khó khăn cho NLĐ, tặng quà Tết NLĐ, hỗ trợ Mái ấm Công đoàn và các loại báo cáo được cấu hình thêm.
- **Quản trị:** người dùng, phân quyền, danh mục, thông báo và nhật ký.

Chủ tịch Công đoàn là người duyệt nghiệp vụ mặc định. Không suy đoán họ tên Chủ tịch, không tạo tài khoản hay mật khẩu giả. Tên hiển thị và tài khoản Chủ tịch do người quản trị cấu hình từ thông tin thực tế. Không mở rộng thành ERP hay hệ thống kế toán tổng hợp của công ty. Không tích hợp AI khi vận hành, không tích hợp Base hay chữ ký số trong MVP nếu chưa được yêu cầu.

## 2. Công nghệ và hạ tầng

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, shadcn/ui (dùng có chọn lọc), Lucide React, React Router, TanStack Query, React Hook Form, Zod. Chỉ dùng Zustand khi cần trạng thái giao diện dùng chung |
| Backend | Node.js 22, Fastify, TypeScript, Drizzle ORM và mysql2, Redis, Argon2id, JWT, Pino |
| Tính tiền | Số nguyên VND hoặc thư viện số thập phân như decimal.js. Không dùng phép tính dấu phẩy động |
| Xuất Excel | ExcelJS, điền dữ liệu vào bản sao của mẫu đã xác nhận **[MỚI]** |
| Database | MySQL cổng 3306, database `cfc_cong_doan`, user riêng, không dùng root |
| Cache/phiên | Redis cổng 6790, tiền tố khóa riêng `cfc:congdoan:<env>:` |
| Công cụ | pnpm Workspaces, lockfile, TypeScript strict, ESLint, Prettier, Vitest, Playwright |
| Kiến trúc | Modular Monolith trong monorepo, không dùng Microservices. Ở Production, Fastify phục vụ cả frontend đã build và API trên cùng một origin |
| Production | PM2 và Cloudflare Tunnel, HTTPS |

- Port backend đề xuất là 3000, Vite dev là 5173. Phải kiểm tra cổng thực tế trước khi chạy. Không đưa MySQL, Redis hay thư mục lưu tệp ra Internet.
- Toàn bộ giao diện, thông báo, lỗi nghiệp vụ, tài liệu và báo cáo viết bằng tiếng Việt. Định danh nghiệp vụ dùng tiếng Việt không dấu một cách nhất quán, giữ nguyên định danh kỹ thuật bắt buộc. Ngày hiển thị dạng DD/MM/YYYY, giờ 24h, tiền VND, múi giờ hiển thị Asia/Ho_Chi_Minh, thời điểm lưu theo UTC.

### 2.1 [MỚI] Hiện trạng hạ tầng (khảo sát ngày 07/12/2026)

| Hạng mục | Hiện trạng | Quy định |
|---|---|---|
| Node.js | v22 đã cài | Dùng luôn |
| MySQL 3306 | Đang chạy, **lắng nghe `0.0.0.0`** | Không sửa cấu hình. Ghi khuyến nghị giới hạn truy cập vào `docs/SECURITY.md`. **Xin phép** trước khi tạo database và user |
| Redis 6790 | **Chưa chạy** | Đến Giai đoạn 1, **dừng lại xin phép** trước khi cài hoặc chạy |
| pnpm, PM2 | **Chưa cài** | Như trên. pnpm sẽ cài qua corepack nếu được phép |
| cloudflared | Đã cài | Không động vào tunnel hay cấu hình đang chạy. Chỉ thêm ingress mới khi được phép |
| Python openpyxl/xlrd | Có | Chỉ dùng để phân tích file nguồn ở Giai đoạn 0 |
| LibreOffice | Chưa có | Nếu cần tính lại công thức hoặc kiểm tra file xuất thì xin phép cài, hoặc người dùng kiểm tra bằng Excel |

## 3. Giai đoạn 0 – Phân tích tài liệu nguồn (bắt buộc trước khi lập trình nghiệp vụ tài chính)

| File nguồn | Mục đích |
|---|---|
| `2026.xls` | Sổ thu chi hằng ngày năm 2026, làm cơ sở cho sổ thu chi và báo cáo dòng tiền |
| `Phuong Loan QT PB Cần Thơ 2025 - R.xlsx` | Quyết toán thu chi tài chính năm 2025, mẫu B07-TLĐ |
| `PBCT - Mẫu B14 CĐCS 2026 có công thức- Du toan 2026.xlsx` | Dự toán tài chính năm 2026, mẫu B14-TLĐ, có công thức |

> **[MỚI] Cảnh báo bảo mật:** đến ngày 07/12/2026, sáu file Excel thật (trong `docs/` và `tai-lieu-nguon/`) **đã được commit** vào repo git có remote `origin` trên GitHub. Việc thêm `.gitignore` không gỡ được những file đã commit. Người dùng cần quyết định: kiểm tra repo GitHub có đang để public không, dùng `git rm --cached` để ngừng theo dõi, và có cần xóa khỏi lịch sử commit không (thao tác viết lại lịch sử, phải được cho phép rõ ràng). Agent **không** tự viết lại lịch sử hay force push.

Bản gốc nằm trong `tai-lieu-nguon/`. Thư mục này đã được tạo và đã có bản sao byte-to-byte từ `docs/`. Bản trong `docs/` sẽ được xóa sau khi người dùng xác nhận, để `docs/` chỉ còn tài liệu MD. Với file nguồn: chỉ đọc, không sửa, không ghi đè, không chạy macro hay liên kết ngoài. Không commit lên Git, không tải lên dịch vụ ngoài khi chưa được phép.

Khi phân tích, Agent phải:
- Kiểm tra định dạng thực của từng file.
- Đọc toàn bộ sheet, kể cả sheet ẩn và veryHidden, tiêu đề nhiều tầng, ô gộp, dòng và cột ẩn.
- Ghi lại công thức, giá trị lưu sẵn, liên kết giữa các sheet, số dư đầu và cuối kỳ, đơn vị tiền, mã chỉ tiêu, vùng in, định dạng và ô ký.
- Phân loại từng ô: ô nhập, ô tính, ô tổng hợp, ô chỉ để trình bày.
- Không coi thư viện đọc Excel mặc nhiên tính lại được mọi công thức.

Sản phẩm của giai đoạn này gồm bốn tài liệu:
- `docs/PHAN_TICH_FILE_NGUON.md`
- `docs/QUY_TAC_TAI_CHINH.md`
- `docs/ANH_XA_EXCEL_DATABASE.md`
- `docs/VAN_DE_CAN_XAC_NHAN.md`

Ngoài ra có **[MỚI]** bộ dữ liệu đối chiếu chuẩn (golden dataset), nằm trong `tests/golden/`. Mỗi trường hợp gồm:
1. **Đầu vào** đã loại thông tin cá nhân. Phải phân biệt ô trống với ô có giá trị 0.
2. **Giá trị Excel lưu sẵn**, dùng cho test tái hiện.
3. **Giá trị nghiệp vụ đã được xác nhận** sau khi xử lý lỗi nguồn, dùng cho test nghiệm thu.

Bộ dữ liệu không chứa tên người hay diễn giải cá nhân. Tuy vậy, nó vẫn có ngày và số tiền giao dịch thật, nên `tests/golden/` là thư mục **riêng tư** (nằm trong .gitignore) và được tạo lại bằng `scripts/giai-doan-0/tao_golden.py`.

Không mặc định quy tắc của quyết toán 2025 và dự toán 2026 áp dụng cho các năm sau. Không tự đặt ra định mức, tỷ lệ phân bổ, quy định tài chính hay biểu mẫu pháp lý. Nếu thiếu file hoặc không đọc được công thức: báo rõ tên file, sheet và vấn đề, tiếp tục phần nền tảng, nhưng không hoàn thiện logic tài chính bằng dữ liệu giả.

### 3.1 [MỚI] Kết quả khảo sát sơ bộ (Claude và Codex, 07/12/2026)

Mục này chỉ ghi những gì đã đọc thấy trong file. Giai đoạn 0 vẫn phải phân tích đầy đủ và kiểm tra lại từng điểm.

**a) `2026.xls`: sổ thu chi, định dạng BIFF8 (Excel 97–2003)**
- Có 12 sheet theo tháng, từ `1-26` đến `12-26`, đều ở trạng thái hiện. Tên `6-26 ` và `12-26 ` có **dấu cách ở cuối**, nên bộ nhập phải chuẩn hóa tên sheet.
- Tiêu đề cột `A5:L5`: Ngày | Thu | Chi | Tên | Nội dung thu chi | Nợ | Có | thăm hỏi | phong trào + l ctac vien | khác (văn nghệ) | Chi hộ CĐ cấp trên | Luong. Cột B và C chứa **số phiếu** thu và chi. Dữ liệu nằm ở các dòng 7–28. Cả năm có **139 dòng**: 10 dòng thu, 128 dòng chi có tiền, 1 dòng chi thiếu tiền.
- Dòng 29 là tổng phát sinh. Dòng 30 tính tồn cuối kỳ theo công thức `F30 = F4 + F29 - G29`, nghĩa là cột **F đang dùng như THU và cột G như CHI**, dù tiêu đề ghi "Nợ/Có". Điểm này cần xác nhận.
- Các ô `H7`–`L7` là **công thức cộng các ô G được chọn** (ví dụ `1-26!H7 = G7+G8+G9+…`). Nhờ vậy **nhóm của từng dòng chi suy ra chính xác được** từ công thức: 128/128 dòng chi thuộc đúng một nhóm (xác minh ở Giai đoạn 0, xem `docs/PHAN_TICH_FILE_NGUON.md` §1.4). Tuy nhiên **nhóm ≠ mã TCCĐ**: nhóm "phong trào" có cả khoản nộp kinh phí cho cấp trên.
- **Sổ không có cột mã TCCĐ**, nên cần một bảng ánh xạ từ phân loại sang mã chỉ tiêu quyết toán.
- Số dư nối từ tháng này sang tháng sau: `F4` của tháng sau lấy `F30` của tháng trước. Sổ chỉ có **một chuỗi số dư**, chưa tách tiền mặt và ngân hàng. Có **số dư âm**, ví dụ `12-26!F4 = -19.037.526`.
- Sheet tháng 12 có phần tổng hợp năm liên sheet tại `K29:K32`. Codex phát hiện `12-26 !K32` bỏ sót `10-26!I32` (15.000.000 đ).
- Vùng `E43:F78` là **số dự trù hoặc tạm tính**, ví dụ "Dự trù chi quà Tết 500k/phần". Đây không phải giao dịch thật, nên không được nhập vào sổ như phát sinh.
- Dữ liệu có chỗ chưa đủ:
  - **70 dòng có tiền nhưng để trống ngày**, ví dụ `1-26!A10`. Có vẻ đây là cách ghi "cùng ngày với dòng trên", nhưng cần xác nhận.
  - Có dòng có số phiếu nhưng thiếu số tiền (`5-26!C10`, `G10`).
- **Số phiếu được đánh lại từ 1 mỗi tháng.** Ví dụ `1-26!C7` và `2-26!C7` đều là phiếu chi số 1.
- Có cặp thu và chi hộ cấp trên cùng số tiền: `1-26!F20` (thu 311.000.000) và `G21` (chi 311.000.000). Tồn đầu năm `1-26!F4 = 49.263.200` khác với tích lũy cuối kỳ của cả hai bản B07 2025, nên cần bảng đối chiếu giữa số dư sổ (tiền thực) và tích lũy TCCĐ.
- Cột Tên và Nội dung có **thông tin cá nhân và sức khỏe**, ví dụ các khoản thăm ốm.

**b) `Phuong Loan QT PB Cần Thơ 2025 - R.xlsx`: quyết toán, mẫu B07-TLĐ (dùng cho CĐCS)**
- File có bốn sheet:
  - `Kangatang`: trạng thái *veryHidden*, không có dữ liệu.
  - `B07-2025`: một phiên bản quyết toán.
  - `C Loan sửa`: phiên bản quyết toán thứ hai.
  - `DT 2025`: dự toán 2025.
- Các cột: TT | Nội dung | Mã TCCĐ | Dự toán được giao | Quyết toán | Cấp trên duyệt | Ghi chú.
- Chỉ tiêu cơ bản: số lao động tính quỹ lương đóng KPCĐ, số đoàn viên, quỹ lương đóng KPCĐ, quỹ lương đóng ĐPCĐ.
- Các mã chỉ tiêu: 10, 22, 23, 24, 25 (25.01, 25.02), 28 (28.01, 28.02), 40, 47, 31, 32, 33, 34 (34.01–34.03), 37, 39, 41, 48, 46, 50.
- Hai phiên bản **xử lý KPCĐ khác nhau**:
  - `B07-2025!E14 = F7*2%` ghi KPCĐ vào mã 23 (thu tại cơ sở).
  - `C Loan sửa!E21 = F7*2%*75%` ghi vào mã 28.01 (cấp trên phân phối), có thêm `E22` hỗ trợ 36.000.000 đ và `E36` đã nộp cấp trên.
  - Kết quả tích lũy cuối kỳ (mã 50) khác nhau: **157.222.900 đ** ở `B07-2025` và **134.756.900 đ** ở `C Loan sửa`.
- Đoàn phí tính theo `E13 = (F8*1%*6 + F8*0,5%*6)/12`, tức là **tỷ lệ đổi giữa năm** (6 tháng 1%, 6 tháng 0,5%).
- Có số nhập tay cộng thẳng trong công thức, ví dụ `C Loan sửa!E27 = 357159100+36000000`.
- Có phụ biểu thuyết minh mã 46 (TCCĐ còn phải nộp cấp trên), gồm các cột Kinh phí, Đoàn phí, Kinh phí tiết giảm theo NQ 9c và Tổng. **Phụ biểu và bảng chính không khớp nhau:**
  - `B07-2025!E40` (mã 46) là số nhập tay 110.100.000. Trong phụ biểu, số này lại là số **đã nộp** (`F48`), còn số *còn phải nộp* (`F49`) bằng 0.
  - `C Loan sửa!E40 = F56 = 22.466.000`, còn `E36` (mã 39, đã nộp) chỉ lấy phần đoàn phí 13.030.000, trong khi tổng đã nộp `F55` là 110.100.000.
- Sheet `DT 2025` là mẫu dự toán **chưa điền đủ**: `G8:G9` trống, kết quả bằng 0. Trong khi đó cột "Dự toán được giao" ở B07 (`D25 = 516.200.000`) được nhập tay. Cần xác minh nguồn của số dự toán được giao.
- Công thức `E13` dùng **cùng một quỹ lương năm** cho cả hai mức tỷ lệ. Nó không cho biết tháng bắt đầu áp dụng mức mới, cũng không dùng quỹ lương thực tế của từng kỳ.
- Không có liên kết với workbook khác.

**c) `PBCT - Mẫu B14 CĐCS 2026….xlsx`: dự toán, mẫu B14-TLĐ (theo HD 47/HD-TLĐ ngày 30/12/2021)**
- File có một sheet `DT Mẫu 2025 có công thức`, ô `A5` ghi "NĂM 2026". Có 31 công thức và 57 vùng ô gộp.
- Vị trí các phần:
  - Đầu vào: `C8:C10` (số lao động, số đoàn viên, số cán bộ chuyên trách) và `G8:G9` (quỹ lương đóng KPCĐ, quỹ lương đóng ĐPCĐ).
  - Bảng chính: `A13:H45`, gồm cột D "Ước thực hiện năm trước" và cột F "Dự toán năm nay".
  - Bảng phụ tính phân phối: `N11:Q40`.
- Các tỷ lệ **viết cứng trong công thức**:
  - KPCĐ 2%, chia 25% cho cấp trên và 75% cho cơ sở.
  - ĐPCĐ 0,5%, chia 30% cho cấp trên và 70% cho cơ sở.
  - Định mức chi:
    - Mã 31: tối thiểu 60% KPCĐ và 40% ĐPCĐ của cơ sở.
    - Mã 32: tối đa 25% KPCĐ.
    - Mã 33: tối đa 15% KPCĐ.
    - Mã 34: tối đa 45% ĐPCĐ.
    - Mã 37: tối đa 15% ĐPCĐ.
  - Mã 60: `F40 = F17*30%`.
- Các giá trị lưu sẵn: `F29 = 481.500.000`, `F43 = 481.500.000`, `F45 = 146.562.000`.
- Điểm mâu thuẫn hoặc bỏ trống:
  - `F17 = G9*0,5%` nhưng ghi chú `H17` lại ghi "trích 1%".
  - `F18` (mã 23) để trống.
  - `F15` (mã 10, tích lũy đầu kỳ) là số nhập tay 146.562.000. Số này **trùng với đầu kỳ năm 2025**, không phải cuối kỳ năm 2025.
  - Cột D để trống.
  - Ô ký ghi "năm 2025".
  - `F40` (mã 60) chỉ tính 30% đoàn phí (54.000.000), dù nhãn `B40` ghi cả ĐPCĐ và KPCĐ. Bảng phụ `O20` thì tính cả hai (154.500.000).
  - `F45 = F15 + F29 - F43` không trừ dự phòng `F44`, dù diễn giải `B45` có trừ IV. Hiện `F44 = 0` nên chưa thấy sai lệch.
  - `N40` ghi chú rằng phần chưa chi hết của các khoản có mức trần được chuyển sang các khoản có mức sàn. Quy tắc này chưa được thể hiện bằng công thức.
- Các mã chỉ có ở dự toán: 60 (phải nộp cấp trên), 42 (bàn giao) và 70 (dự phòng). Mẫu không có vùng in được định nghĩa.

## 4. Trang chủ và giao diện module

Trang chủ theo mô hình Application Launcher: lưới thẻ ứng dụng, mỗi thẻ có icon, tên, mô tả ngắn và số việc chờ xử lý. Số việc chỉ hiển thị khi có dữ liệu thật. Các module:
1. Thu chi hằng ngày – Dòng tiền
2. Quyết toán tài chính
3. Dự toán tài chính
4. Công văn đến
5. Công văn đi – Báo cáo chuyên đề
6. Công việc của tôi
7. Quản trị hệ thống

Dùng Module Registry để quản lý route, icon, chức năng và quyền. Người dùng chỉ thấy module mình được cấp quyền. Mỗi module có menu riêng và nút quay về trang chủ. Có tìm kiếm chức năng, thông báo và bộ lọc. Module chưa triển khai thì không hiện, không làm màn hình giả. Logo có sẵn tại `Image/union-logo-clean.png`.

## 5. Module Thu chi hằng ngày – Báo cáo dòng tiền [SỬA theo file thật]

**Trường dữ liệu** (căn cứ `2026.xls`, chốt lại sau Giai đoạn 0): ngày chứng từ, loại phiếu (thu hoặc chi), số phiếu, người nộp hoặc nhận (cột Tên), nội dung, số tiền, phân loại sổ, mã TCCĐ, tài khoản hoặc quỹ, chứng từ đính kèm, người lập, trạng thái, liên kết hồ sơ chuyên đề.

**[MỚI] Mô hình dữ liệu:**
- **Tài khoản tiền** được tách khỏi **mã chỉ tiêu TCCĐ**. Mặc định chỉ có một sổ duy nhất như file gốc, cho đến khi xác nhận có tách tiền mặt và ngân hàng.
- **Danh mục phân loại sổ** có năm hiệu lực. Danh mục khởi tạo lấy đúng tên các cột của file gốc: thăm hỏi, phong trào + CTV, khác (văn nghệ), chi hộ CĐ cấp trên, lương.
- **Bảng ánh xạ từ phân loại sổ sang mã TCCĐ** có năm hiệu lực. Mỗi giao dịch cũng được gán mã trực tiếp nếu cần.
- Các khoản "chi hộ cấp trên" và "nộp KPCĐ/ĐPCĐ cấp trên" xử lý theo mã 39, 46 hoặc 60 **sau khi được xác nhận**. Không tự xếp vào chi hoạt động.
- **Dự trù và tạm tính** là một đối tượng riêng, không phải giao dịch, và không tham gia số liệu chính thức.

**Số dư:**
- Số dư cuối kỳ = đầu kỳ + thu − chi, tính theo từng tài khoản.
- Số dư đầu kỳ đầu tiên phải được nhập có căn cứ và được duyệt. Không tự giả định bằng 0.
- Số dư âm được phép nhưng phải cảnh báo, chờ xác nhận ý nghĩa.
- Không đếm trùng các khoản chuyển nội bộ giữa tài khoản.

**Luồng kiểm soát:**
- Các bước: Nháp → Chờ duyệt → Đã ghi sổ, theo quy chế được xác nhận.
- Chỉ giao dịch đã ghi sổ mới vào số liệu chính thức.
- Điều chỉnh hoặc hủy phải có lý do và được truy vết.
- Không sửa được trong kỳ đã khóa.
- Ghi sổ không có nghĩa là đã thanh toán qua ngân hàng.

**Nhập lịch sử từ `2026.xls`:**
1. Đọc 12 sheet, chuẩn hóa tên sheet.
2. Bỏ qua vùng dự trù.
3. Đưa các dòng thiếu ngày, thiếu tiền hay trùng số phiếu vào danh sách cần xử lý.
4. Cho xem trước trước khi nhập.
5. Đối chiếu tổng phát sinh và tồn cuối từng tháng với ô `F29`, `G29`, `F30` của file.
6. Chỉ nhập thật khi người có quyền xác nhận.
7. Mỗi giao dịch nhập vào lưu **dấu vết nguồn**: file, sheet, dòng, giá trị gốc và quyết định xử lý (ví dụ ngày kế thừa từ dòng trên, phân loại được gán). Nhờ đó có thể nhập lại và đối soát.
8. Áp dụng quy tắc điền ngày trống **chỉ sau khi được xác nhận**.

Nhập theo lô, có nhật ký và không ghi đè dữ liệu đang có. Không dùng Excel làm database vận hành.

**Tính năng:** nhập nhanh trên điện thoại, tìm kiếm, lọc theo ngày/tháng/năm, khóa kỳ theo tháng, xuất sổ theo tháng giống bố cục file gốc, và báo cáo tổng hợp năm theo phân loại (thay cho `K29:K32` trong sheet tháng 12, đồng thời sửa lỗi bỏ sót đã nêu).

## 6. Module Quyết toán thu chi tài chính (B07-TLĐ) [SỬA]

- Giữ đúng mã chỉ tiêu, cách nhóm, thứ tự, công thức tổng, phần chỉ tiêu cơ bản (A), phần thuyết minh mã 46 (C) và phần ký như mẫu đã xác nhận.
- **[MỚI]** Mỗi chỉ tiêu có **một nguồn chính được khai báo** trong bộ quy tắc, để không bị cộng hai lần:
  - (a) tổng giao dịch đã ghi sổ theo mã TCCĐ;
  - (b) tính theo quỹ lương và tỷ lệ;
  - (c) nhập tay có căn cứ.

  Với nguồn (b), hệ thống hiển thị thêm số thực thu trên sổ để đối soát và báo chênh lệch. Có thể cộng thêm các **bút toán điều chỉnh quyết toán**. Mỗi bút toán phải có lý do, người lập và chứng từ. Cơ chế này thay cho kiểu cộng tay trong ô Excel như `357159100+36000000`.
- Các chỉ tiêu tính theo quỹ lương (mã 22, 23, 28.01) dùng công thức trong **bộ quy tắc có phiên bản** (mục 8) và tỷ lệ theo thời gian hiệu lực, ví dụ đoàn phí 1% sáu tháng đầu năm và 0,5% sáu tháng cuối năm 2025.
- Cột "Dự toán được giao" lấy từ dự toán đã duyệt của năm đó. Cột "Cấp trên duyệt" do người có quyền nhập sau khi có văn bản của cấp trên.
- Chỉ tiêu không có dữ liệu nguồn phải nhập hoặc đối chiếu rõ ràng. Không tự điền 0 thay cho dữ liệu thiếu.
- Có các chức năng: chọn năm, xem chi tiết giao dịch tạo nên từng chỉ tiêu, đối chiếu tích lũy cuối kỳ với số dư sổ, báo chênh lệch, trình Chủ tịch duyệt, lưu phiên bản và khóa bản đã chốt. **Bản đã chốt có snapshot** để việc sửa giao dịch về sau không làm thay đổi bản lịch sử.
- Xuất Excel theo mẫu (mục 9). Không tự tạo chữ ký, không giả lập đã ký.

## 7. Module Dự toán tài chính năm sau (B14-TLĐ) [SỬA]

- Tham số nhập: số lao động, số đoàn viên, số cán bộ chuyên trách, quỹ lương đóng KPCĐ, quỹ lương đóng ĐPCĐ, và các khoản khác mà mẫu cho phép nhập.
- Các chỉ tiêu phụ thuộc được tính theo **bộ quy tắc có phiên bản**, gồm cả bảng phân phối và định mức (vùng `N11:Q40`). Hiển thị mức trần và mức sàn của từng định mức, cảnh báo khi vượt.
- **[MỚI]** Tích lũy đầu kỳ (mã 10) lấy từ tích lũy cuối kỳ (mã 50) của **quyết toán năm trước đã duyệt**, chỉ khi nghiệp vụ xác nhận cách làm này. Phải lưu nguồn của số chuyển sang. Cột "Ước thực hiện năm trước" lấy từ sổ thu chi năm hiện hành theo ánh xạ mã, có thể điều chỉnh kèm lý do.
- Có so sánh dự toán với thực hiện theo các mã đã có ánh xạ được xác nhận.
- Có các bước trình duyệt, trả lại, chốt phiên bản và xuất Excel.
- Nếu không tính được một công thức, phải báo lỗi rõ ràng và không phát hành báo cáo như thể đã đúng.

## 8. [MỚI] Bộ quy tắc biểu mẫu có phiên bản

Không viết cứng tỷ lệ hay công thức tài chính trong mã nguồn. Các bảng dự kiến (chốt lại sau Giai đoạn 0):
- `bieu_mau`: B07-TLĐ, B14-TLĐ, sổ thu chi.
- `phien_ban_bieu_mau`: năm áp dụng, văn bản căn cứ (ví dụ HD 47/HD-TLĐ), file mẫu xuất, trạng thái xác nhận.
- `chi_tieu`: mã, tên, cấp cha, thứ tự, loại (nhập, tính, tổng), dấu.
- `cong_thuc_chi_tieu`: biểu thức khai báo, đã được kiểm tra. Chỉ dùng các phép cộng, trừ, nhân, chia (ví dụ `/12` trong B07 `E13`), tỷ lệ, tổng chỉ tiêu con và tham số nhập. Không cho chạy mã tùy ý. Mỗi chỉ tiêu khai báo nguồn chính: giao dịch, công thức hoặc nhập tay.
- `ty_le_ap_dung`: khóa (ví dụ `doan_phi`, `kpcd`, `kpcd_cap_tren`, `dinh_muc_31_kp`…), giá trị, `hieu_luc_tu`, `hieu_luc_den`, căn cứ. Phải biểu diễn được tỷ lệ thay đổi giữa năm theo tháng.
- `anh_xa_phan_loai_ma`: phân loại sổ → mã TCCĐ, theo năm hiệu lực.

Mọi thay đổi quy tắc đều cần người có quyền duyệt và được ghi nhật ký. Báo cáo đã chốt lưu kèm phiên bản quy tắc đã dùng.

## 9. [MỚI] Tính toán, kiểm thử đối chiếu và xuất Excel

- Backend tự tính bằng bộ quy tắc. Không nhờ thư viện đọc Excel tính lại.
- Tiền lưu kiểu `DECIMAL(18,0)` VND. Phép nhân tỷ lệ dùng decimal. Quy tắc làm tròn (bước nào, làm tròn thế nào) được làm rõ ở Giai đoạn 0. Hiện file gốc không có hàm ROUND.
- **Golden test có hai tầng:**
  - **Tái hiện:** dùng bộ quy tắc mô phỏng đúng công thức Excel gốc, kết quả phải khớp tuyệt đối giá trị lưu sẵn. Test này chứng minh engine tính đúng.
  - **Nghiệm thu:** dùng bộ quy tắc nghiệp vụ đã được xác nhận, kết quả phải khớp giá trị nghiệp vụ đã xác nhận. Mọi chỗ khác với Excel gốc phải có lý do ghi trong `QUY_TAC_TAI_CHINH.md` và được người dùng duyệt.

  Không nghiệm thu tài chính khi còn sai lệch chưa giải thích.
- **Xuất Excel:** điền dữ liệu vào **bản sao của mẫu `.xlsx` đã được xác nhận** trong `mau-xuat-excel/<bieu-mau>/<phien-ban>/`, giữ nguyên ô gộp, định dạng, vùng in và ô ký. Mặc định xuất `.xlsx`. Mẫu `.xls` cần xác nhận lại. Kiểm tra file xuất mở được và có giá trị khớp, bằng LibreOffice headless nếu được phép cài hoặc bằng Excel trên máy người dùng.
- Không điền tên hay ngày ký giả. Ngày ký lấy từ dữ liệu thực tế.

## 10. Module Công văn đến và theo dõi công việc

Thông tin quản lý: số và ký hiệu, ngày nhận, ngày ban hành, đơn vị gửi, trích yếu, tệp đính kèm, mức ưu tiên, hạn báo cáo, người phụ trách, người phối hợp, trạng thái, lịch sử xử lý và công văn phản hồi liên quan. Danh mục và trường bắt buộc được cấu hình theo nghiệp vụ.

Luồng xử lý: Tiếp nhận → Phân công → Đang xử lý → Chờ Chủ tịch duyệt → Đã duyệt/Hoàn thành. Khi bị trả lại: ghi lý do → người phụ trách sửa → trình lại. "Quá hạn" là chỉ báo tính từ hạn và tình trạng, không ghi đè trạng thái xử lý.

Có trang Việc của tôi, danh sách chờ duyệt, sắp đến hạn, quá hạn, bộ lọc và lịch sử trao đổi. Thông báo trong ứng dụng khi được giao việc, đổi hạn, trình duyệt, trả lại, duyệt và khi sắp đến hạn, có chống gửi trùng. Không mặc định tích hợp email hay Zalo. Tên Chủ tịch lấy từ tài khoản được cấu hình.

## 11. Module Công văn đi – Báo cáo chuyên đề

Danh mục mặc định: Khen thưởng, Hỗ trợ khó khăn cho NLĐ, Tặng quà Tết NLĐ, Hỗ trợ Mái ấm Công đoàn, Báo cáo khác. Quản trị có thể thêm loại báo cáo mới mà không phải sửa lõi hệ thống.

Phần chung của mỗi hồ sơ: số và ký hiệu, loại báo cáo, năm hoặc kỳ, trích yếu, nơi nhận, người lập, hạn gửi, nội dung, tệp đính kèm, liên kết công văn đến hoặc nhiệm vụ, trạng thái, lịch sử và phiên bản. Trường chi tiết theo từng chuyên đề (danh sách NLĐ, mức hỗ trợ…) chỉ là thiết kế dự kiến và phải xác nhận mẫu trước khi chốt.

Luồng xử lý: Nháp → Trình Chủ tịch duyệt → Đã duyệt → Đã phát hành. Khi trả lại, bắt buộc ghi lý do và lưu phiên bản. Duyệt nội bộ không có nghĩa là đã ký số. Hồ sơ đã duyệt không được sửa âm thầm, nếu cần sửa thì tạo phiên bản điều chỉnh và trình lại. Có thể liên kết hồ sơ với khoản chi thực tế nhưng **không tự ghi sổ** từ báo cáo đã duyệt. Chưa có mẫu thực tế thì không tuyên bố xuất đúng biểu mẫu.

## 12. Authentication, phân quyền và kiểm soát dữ liệu

Vai trò đề xuất (có thể cấu hình lại):

| Chức năng | Chủ tịch CĐ | Văn thư | Người lập BC | Cán bộ tài chính |
|---|---|---|---|---|
| Tiếp nhận công văn | ✓ | ✓ | — | — |
| Phân công công việc | ✓ | ✓* | — | — |
| Lập báo cáo | ✓* | ✓* | ✓ | ✓* |
| Duyệt báo cáo | ✓ | — | — | — |
| Nhập thu chi | ✓* | — | — | ✓ |
| Duyệt/ghi sổ tài chính | ✓ | — | — | — |
| Lập quyết toán, dự toán | ✓* | — | — | ✓ |
| Xem báo cáo tài chính | ✓ | — | — | ✓ |
| **[MỚI] Xem diễn giải chi tiết có thông tin cá nhân** | ✓ | — | — | ✓* |
| **[MỚI] Xuất dữ liệu** | ✓ | — | — | ✓* |
| Theo dõi công việc | ✓ | ✓* | ✓* | ✓* |

\* Tùy quyền được cấp và phạm vi dữ liệu. Quản trị kỹ thuật **không** mặc nhiên có quyền duyệt nghiệp vụ hay xem toàn bộ dữ liệu tài chính.

- Phân quyền RBAC kết hợp phạm vi dữ liệu. Backend kiểm tra quyền ở từng API, từng đối tượng, từng lần tải tệp và từng hành động. Các quyền lập, duyệt, phát hành, ghi sổ, điều chỉnh, khóa/mở kỳ, xuất và quản trị được tách riêng.
- Mặc định không cho tự duyệt nghiệp vụ của chính mình. Quy tắc kiêm nhiệm cần Chủ tịch xác nhận. Không viết cứng tên người duyệt. Lưu lịch sử người đã duyệt thực tế.
- **[MỚI]** Diễn giải của sổ thu chi có thông tin sức khỏe và cá nhân. Quyền xem chi tiết được tách khỏi quyền xem số tổng. Mọi lần **xuất dữ liệu** đều được ghi nhật ký.
- Xác thực:
  - JWT access token và refresh token lưu trong cookie HttpOnly, không lưu trong localStorage hay sessionStorage.
  - Access token hết hạn sau 15 phút, refresh token sau 7 ngày, có thể cấu hình.
  - Refresh token xoay vòng sau mỗi lần dùng. Phiên lưu trong Redis dưới dạng hash, có TTL, có thể thu hồi, và phát hiện khi một refresh token cũ bị dùng lại.
  - Khi mở nhiều tab, phía client chỉ chạy một lệnh refresh tại một thời điểm (single-flight).
  - Khi access token hết hạn: gọi refresh, thử lại yêu cầu tối đa một lần, nếu vẫn lỗi thì yêu cầu đăng nhập lại.
  - Cookie Secure ở production, SameSite=Strict hoặc Lax, có CSRF token cho các yêu cầu thay đổi dữ liệu, kiểm tra Origin, giới hạn tần suất đăng nhập. Mật khẩu băm bằng Argon2id.
  - Khi Redis lỗi, các thao tác xác thực phải thất bại an toàn.

## 13. Thiết kế dữ liệu, tệp và API

- MySQL là nguồn dữ liệu chính thức. Các nhóm bảng: người dùng, vai trò, quyền, đơn vị; công văn, loại báo cáo, công việc, lịch sử duyệt, phiên bản; tài khoản tiền, giao dịch, phân loại, kỳ tài chính, số dư, bút toán điều chỉnh, dự trù; bộ quy tắc biểu mẫu (mục 8); quyết toán, dự toán, snapshot; thông báo, tệp, nhật ký.
- Dùng utf8mb4, khóa ngoại, ràng buộc unique, index, migration có kiểm soát. Chống trùng số phiếu theo **phạm vi đánh số được xác nhận**. File gốc đánh lại số từ 1 mỗi tháng, nên tạm thời dùng khóa tháng, loại phiếu và tài khoản. Không áp khóa theo năm khi chưa có xác nhận.
- Dùng transaction cho ghi sổ, duyệt, khóa kỳ và nhập lô. Có idempotency key để gửi lại yêu cầu không tạo bản ghi trùng.
- Nhật ký ghi người thực hiện, thời điểm, hành động, đối tượng, lý do và phần thay đổi. Không ghi token, mật khẩu hay thông tin cá nhân thừa vào log. Không xóa vĩnh viễn giao dịch đã ghi sổ hay hồ sơ đã phát hành.
- API dùng tiền tố `/api/v1`, kiểm tra dữ liệu ở server, có phân trang, lọc, tìm kiếm, Request ID và thông báo lỗi tiếng Việt thống nhất.
- Tệp lưu ở `storage/uploads/`, ngoài thư mục public. Có giới hạn kích thước và loại tệp, kiểm tra nội dung, đặt tên ngẫu nhiên, chỉ tải qua API có kiểm tra quyền.
- Sao lưu MySQL và tệp đồng bộ với nhau, bản sao được bảo vệ, có kiểm thử khôi phục.

## 14. Design System, Skills và PWA

- Phong cách phần mềm nghiệp vụ: gọn, dễ đọc, font Be Vietnam Pro hoặc font hệ thống hỗ trợ tiếng Việt. Không dùng gradient, glassmorphism, emoji thay icon, trang trí kiểu AI đại trà, dashboard hay biểu đồ giả, không bo góc quá mức. Thiết kế mobile-first. Bảng tài chính nhiều cột có cuộn ngang và cố định cột đầu, không ẩn số liệu quan trọng. Kiểm tra bằng ảnh chụp màn hình thật trên desktop, tablet và điện thoại.
- Component dùng chung: Button, Input, MoneyInput, Select, DatePicker, DataTable, Pagination, Filter, FileUpload, Modal, Drawer, Toast, ConfirmDialog, Loading, Skeleton, EmptyState, ErrorState, Header, Sidebar, ModuleCard. Toàn hệ thống dùng một cơ chế toast, popup và confirm. Confirm chạy bất đồng bộ. Không gọi `window.alert`, `window.confirm` hay `window.prompt`. Nút gửi phải chống nhấn lặp.
- **[SỬA] Skills:** người dùng **chưa cung cấp** bộ skill UI/UX. Agent tự xây `skills/ui-ux-design/SKILL.md` cho dự án. Nếu người dùng gửi bộ skill sau thì đọc và hợp nhất. Không tự nhận đã đọc skill khi chưa đọc. Bộ skill của dự án gồm: ui-ux-design, frontend-development, backend-development, database-design, excel-finance, security, pwa, testing, deployment, code-review. Mỗi thư mục có một `SKILL.md` kèm checklist.
- PWA: manifest, service worker, icon 192/512 và maskable tạo từ `Image/union-logo-clean.png`, chế độ standalone, trang offline, thông báo khi có bản cập nhật, hướng dẫn cài trên Android và iOS. Chỉ cache tài nguyên tĩnh và app shell. **Không cache** API xác thực, dữ liệu tài chính, hồ sơ NLĐ hay tệp riêng tư. Không ghi sổ hay phê duyệt khi offline.

## 15. Cấu trúc thư mục và tài liệu bắt buộc [SỬA]

```
CongDoan/
  frontend/src/{app,components,layouts,modules,services,styles}/
      modules/{auth,trang-chu,thu-chi,quyet-toan,du-toan,cong-van-den,cong-van-di,cong-viec,quan-tri}
  backend/src/{config,core,database,plugins,modules}/
  packages/shared/          # schema Zod, kiểu dữ liệu, hằng số – không chứa secret
  skills/<ten-skill>/SKILL.md
  docs/                     # chỉ tài liệu MD
  tai-lieu-nguon/           # file Excel thật – gitignore
  mau-xuat-excel/           # mẫu xuất đã xác nhận, có phiên bản
  storage/uploads/          # gitignore
  tests/{golden,e2e}/
  scripts/
  Image/
  PLAN.md  AGENTS.md  CLAUDE.md  NGUYEN_TAC_TRUNG_THUC.md
  README.md  CHANGELOG.md  TODO.md
  .env.example  .gitignore  .editorconfig  .nvmrc (22)
  pnpm-workspace.yaml (frontend, backend, packages/*)  pnpm-lock.yaml
  package.json (engines node 22, packageManager pnpm)  ecosystem.config.cjs
```

- `.gitignore` chặn `.env`, `tai-lieu-nguon/`, `storage/`, và mọi file `*.xls`/`*.xlsx` nằm ngoài `mau-xuat-excel/`. File mẫu trong `mau-xuat-excel/` phải được xóa dữ liệu thật trước khi đưa vào.
- Tài liệu trong `docs/`: ARCHITECTURE.md, SECURITY.md, DATABASE.md, API.md, UI_UX.md, DEPLOYMENT.md, TESTING.md và bốn tài liệu của Giai đoạn 0.
- AGENTS.md quy định cách làm việc chung. CLAUDE.md tham chiếu AGENTS.md, PLAN.md và NGUYEN_TAC_TRUNG_THUC.md, không chép lại các quy tắc để tránh mâu thuẫn.

## 16. Environment và triển khai Cloudflare

Tạo `.env.example` đủ cấu hình. File `.env` thật không đưa vào Git. Cấu hình được kiểm tra khi khởi động, secret phải đủ mạnh và không được truyền qua biến `VITE_`.

```
APP_NAME="Công đoàn CFC"
APP_URL=http://localhost:5173
NODE_ENV=development
PORT=3000
TZ=Asia/Ho_Chi_Minh
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=cfc_cong_doan
MYSQL_USER=cfc_cd_app
MYSQL_PASSWORD=
REDIS_HOST=127.0.0.1
REDIS_PORT=6790
REDIS_PASSWORD=
REDIS_KEY_PREFIX=cfc:congdoan:dev:
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
COOKIE_SECURE=false
TRUST_PROXY=127.0.0.1
UPLOAD_DIR=./storage/uploads
MAX_UPLOAD_SIZE=20971520
LOG_LEVEL=info
```

Production:
- Build Vite, Fastify chỉ lắng nghe trên `127.0.0.1` và phục vụ cả web lẫn API.
- PM2 quản lý tiến trình và tự khởi động lại.
- Cloudflare Tunnel trỏ về port thực tế. Subdomain đề xuất `congdoan.cfc.io.vn`, chưa được xác nhận.
- Không sửa DNS, root domain hay tunnel của hệ thống khác. Không mở port trên router. Không dùng Vite dev làm production.
- Cookie Secure, API và dữ liệu riêng tư trả về header `no-store`, giới hạn trusted proxy đúng địa chỉ.
- Có health check, log, backup và kiểm thử rollback.
- Chỉ triển khai khi được cho phép.

## 17. Nguyên tắc trung thực và nghiệm thu

`NGUYEN_TAC_TRUNG_THUC.md` bắt buộc các điểm sau:
- Không báo đã hoàn thành, đã test hay đã deploy khi chưa có kết quả thật.
- Không tạo dữ liệu, chức năng, biểu mẫu, công thức, người dùng hay chữ ký giả trong production.
- Không che giấu lỗi, không bỏ qua kiểm tra kiểu hay kiểm tra quyền, không sửa cấu hình dịch vụ ngoài phạm vi.
- Không tự quyết nghiệp vụ tài chính khi chưa có căn cứ.
- Báo cáo ghi rõ: đã làm gì, đã kiểm thử gì, chưa kiểm thử gì, lỗi còn lại, lệnh đã chạy và các quyết định kỹ thuật.
- Dữ liệu giả chỉ dùng trong môi trường test độc lập và phải gắn nhãn.

Nghiệm thu tối thiểu:
- Xác thực: đăng nhập, refresh khi mở nhiều tab, thu hồi phiên, CSRF.
- Phân quyền: từ chối API và tệp trái quyền.
- Văn thư: giao việc, hạn, trả lại, trình lại, duyệt, phát hành; không sửa được hồ sơ đã duyệt.
- Nhập Excel: có xem trước và chống trùng; **tồn cuối 12 tháng khớp `2026.xls`**.
- Đối chiếu: **golden test tái hiện khớp tuyệt đối; golden test nghiệm thu khớp giá trị đã xác nhận**.
- Chốt và xuất: khóa kỳ, snapshot, file xuất mở được, đúng vùng in và ô ký.
- PWA: không cache dữ liệu riêng tư; giao diện chạy được trên desktop và mobile.
- Kỹ thuật: build, lint, typecheck, test, backup/restore đều chạy đạt.

## 18. [SỬA] Trình tự thực hiện

Kế hoạch chi tiết từng giai đoạn: [docs/giai-doan/](docs/giai-doan/README.md). Trạng thái: [TODO.md](TODO.md).

| GĐ | Nội dung | Điều kiện hoàn thành |
|---|---|---|
| 0 | Phân tích ba file nguồn, viết 4 tài liệu, lập golden dataset, tạo danh sách câu hỏi | Codex đã rà soát chéo. Người dùng đã nhận danh sách câu hỏi. **Giai đoạn 3 chỉ nhập lịch sử chính thức khi Q04, Q05, Q07, Q15 có trả lời. Giai đoạn 4 và 5 chỉ chốt logic khi Q01–Q03, Q06, Q12–Q14, Q16 có trả lời** (mã câu hỏi theo `docs/VAN_DE_CAN_XAC_NHAN.md`) |
| 1 | Nền tảng: monorepo pnpm, tài liệu, skills, migration nền, Redis, auth, RBAC, nhật ký. **Dừng xin phép** trước khi cài pnpm, Redis 6790, PM2 và trước khi tạo database hay user MySQL | typecheck, lint, test auth đạt |
| 2 | Design System, đăng nhập, trang chủ launcher, quản trị tài khoản, PWA cơ bản | Có ảnh chụp 3 kích thước màn hình |
| 3 | **Thu chi hằng ngày:** nhập liệu, nhập lịch sử 2026.xls, đối soát, khóa kỳ, xuất sổ, bảng đối chiếu số dư sổ với tích lũy TCCĐ | Tồn cuối 12 tháng khớp file |
| 4 | **Quyết toán B07:** ánh xạ mã, bút toán điều chỉnh, phụ biểu 46, snapshot, xuất | Golden test B07 đạt cả hai tầng |
| 5 | **Dự toán B14:** tham số, tỷ lệ theo phiên bản, chuyển số, định mức, xuất | Golden test B14 đạt cả hai tầng |
| 6 | Công văn đến, Công việc của tôi, Công văn đi – báo cáo chuyên đề, thông báo, tệp | Luồng duyệt và trả lại đạt E2E |
| 7 | Kiểm thử tích hợp, bảo mật, UI/PWA, hiệu năng, backup/restore | Đạt toàn bộ mục 17 |
| 8 | Triển khai Cloudflare Tunnel (khi được phép), kiểm tra trên thiết bị thật, bàn giao | Người dùng xác nhận |

Các phần của Giai đoạn 1, 2 và 6 không phụ thuộc vào câu trả lời nghiệp vụ tài chính, nên có thể làm trong lúc chờ Chủ tịch và kế toán trả lời. Sau mỗi giai đoạn: cập nhật TODO và CHANGELOG, chạy các kiểm tra, báo cáo bằng tiếng Việt.

## 19. [MỚI] Phối hợp Claude và Codex

- Claude là agent triển khai chính. Codex rà soát chéo ở chế độ chỉ đọc vào cuối các mốc sau: Giai đoạn 0, schema tài chính, bộ quy tắc và công thức, bảo mật xác thực, trước khi triển khai.
- Khi hai bên bất đồng về nghiệp vụ, không tự chọn. Ghi điểm bất đồng vào `docs/VAN_DE_CAN_XAC_NHAN.md` để người dùng quyết định.

## 20. [MỚI] Câu hỏi cần Chủ tịch và kế toán xác nhận

**Đã chuyển sang [docs/VAN_DE_CAN_XAC_NHAN.md](docs/VAN_DE_CAN_XAC_NHAN.md) (Q01–Q19) và đây là nguồn theo dõi chính thức.** Danh sách dưới đây chỉ là bản tóm tắt ban đầu, số thứ tự tương ứng Qxx.

1. Bản quyết toán 2025 nào đã được duyệt, `B07-2025` hay `C Loan sửa`? KPCĐ được ghi vào mã 23 (thu tại cơ sở) hay mã 28.01 (cấp trên phân phối 75%)?
2. Tỷ lệ đoàn phí áp dụng cho từng kỳ là bao nhiêu (1% hay 0,5%, từ tháng nào)? Ô `B14!F17` dùng 0,5% nhưng ghi chú `H17` ghi 1%.
3. Tích lũy đầu kỳ của dự toán 2026 (`F15 = 146.562.000`) lấy từ đâu? Tại sao số này trùng với đầu kỳ 2025 mà không phải cuối kỳ 2025?
4. Trong sổ thu chi, cột "Nợ" là thu và cột "Có" là chi, đúng không? Số dư âm thể hiện điều gì (tạm ứng, nợ cấp trên…)?
5. Công đoàn có tách quỹ tiền mặt và tài khoản ngân hàng không? Đối soát bằng sao kê nào?
6. Năm cột phân loại (thăm hỏi, phong trào + CTV, khác, chi hộ cấp trên, lương) tương ứng với mã TCCĐ nào? Các khoản chi hộ cấp trên và nộp kinh phí cấp trên ghi vào mã nào (39, 46, 60)?
7. Khi nhập lịch sử: xử lý thế nào với dòng thiếu ngày, dòng thiếu tiền và vùng dự trù ở cuối sheet? Lỗi tổng hợp ở `12-26 !K32` sẽ được sửa ra sao?
8. Quy chế duyệt: ai lập, ai duyệt, có cho tự duyệt hay kiêm nhiệm không, ai được mở lại kỳ đã khóa, ai được xem và xuất dữ liệu có thông tin cá nhân?
9. Mẫu nộp chính thức là `.xlsx` hay `.xls`? File xuất cần giữ công thức hay chỉ giá trị? Quy tắc làm tròn là gì?
10. Họ tên và tài khoản của Chủ tịch là gì? Subdomain chính thức có phải là `congdoan.cfc.io.vn` không?
11. Bộ skill UI/UX mà bạn muốn dùng (nếu có) là bộ nào?
12. Phụ biểu mã 46 và bảng chính không khớp (`B07-2025!E40` so với `F48`, `F49`; `C Loan sửa!E36`, `E40` so với `F55`, `F56`). Số đúng là số nào? Cột "Dự toán được giao" năm 2025 (`D25 = 516.200.000`) lấy từ văn bản nào?
13. Dự toán B14: mã 60 có tính cả KPCĐ phải nộp cấp trên không (`F40` so với `O20`)? Tích lũy cuối kỳ có trừ dự phòng (mã 70) không? Phần chưa chi hết của khoản có mức trần được chuyển sang khoản nào (`N40`)?
14. Tồn đầu năm 2026 của sổ (`1-26!F4 = 49.263.200`) quan hệ thế nào với tích lũy TCCĐ cuối 2025? Khoản thu và chi hộ 311.000.000 (`1-26!F20`, `G21`) hạch toán ra sao?
15. Số phiếu thu chi đánh lại từ đầu mỗi tháng hay theo năm? Ngày để trống có được hiểu là cùng ngày với dòng trên không?

---

## Phụ lục – Câu lệnh khởi động cho AI Agent

> Hãy triển khai dự án ứng dụng quản lý Công đoàn Công ty CFC theo PLAN.md. Bắt đầu từ Giai đoạn 0: đọc PLAN.md, kiểm tra môi trường, phân tích đầy đủ ba file trong `tai-lieu-nguon/`, viết bốn tài liệu phân tích và golden dataset, rồi nhờ Codex rà soát chéo. Không suy diễn công thức, tỷ lệ, chỉ tiêu, tên người duyệt hay quy trình chưa có căn cứ. Không cài phần mềm, tạo database hay thay đổi dịch vụ khi chưa xin phép. Mọi trao đổi và tài liệu viết bằng tiếng Việt.
