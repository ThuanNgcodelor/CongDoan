# ÁNH XẠ EXCEL → DATABASE (MySQL) – Giai đoạn 0

> Đây là **thiết kế đề xuất** để triển khai ở Giai đoạn 3–5. Schema chi tiết được chốt sau khi trả lời các câu hỏi trong [VAN_DE_CAN_XAC_NHAN.md](VAN_DE_CAN_XAC_NHAN.md).
> Quy ước: tên bảng và cột dùng tiếng Việt không dấu, snake_case. Tiền dùng `DECIMAL(18,0)`. Thời điểm lưu theo UTC (`DATETIME(3)`), ngày chứng từ dùng `DATE`. Mọi bảng dùng utf8mb4.
> Các cột chung, không lặp lại ở từng bảng: `id` (BIGINT UNSIGNED, khóa chính), `tao_luc`, `tao_boi`, `cap_nhat_luc`, `cap_nhat_boi`.

## 1. Sơ đồ quan hệ tổng quát

```
tai_khoan_tien ─┐
nhom_so ────────┼──< giao_dich >── ma_tcc_d (chi_tieu của biểu mẫu "SO")
ky_tai_chinh ───┘        │
                         ├──< dau_vet_nhap >── lo_nhap
                         └──< tep_dinh_kem (chung)
du_tru (tách riêng, không phải giao dịch)

bieu_mau ──< phien_ban_bieu_mau ──< chi_tieu ──< cong_thuc_chi_tieu
                     │                 └── nguon_chi_tieu (giao_dich | cong_thuc | nhap_tay)
                     └──< ty_le_ap_dung (hieu_luc_tu/den)
phien_ban_bieu_mau ──< bao_cao (quyết toán/dự toán theo năm) ──< bao_cao_gia_tri
                                                              ──< but_toan_dieu_chinh
                                                              ──< bao_cao_snapshot
anh_xa_nhom_ma (nhom_so → chi_tieu, theo năm)
```

## 2. Sổ thu chi (`2026.xls`)

### 2.1 `tai_khoan_tien`
| Cột | Kiểu | Ghi chú |
|---|---|---|
| ma | VARCHAR(30) UNIQUE | Ví dụ `SO_CHUNG`. Hiện chỉ có 1 tài khoản (R-SO-06, ❓ Q05) |
| ten | VARCHAR(150) | |
| loai | ENUM('tien_mat','ngan_hang','chung') | Mặc định `chung` |
| dang_dung | BOOLEAN | |

### 2.2 `ky_tai_chinh`
| Cột | Kiểu | Nguồn Excel | Ghi chú |
|---|---|---|---|
| tai_khoan_id | FK | – | |
| nam, thang | SMALLINT, TINYINT | Tên sheet `m-26`, ô `A2` | UNIQUE(tai_khoan_id, nam, thang) |
| so_du_dau | DECIMAL(18,0) NULL | `1-26!F4` | Chỉ có giá trị ở kỳ đầu tiên của tài khoản (nhập có căn cứ và được duyệt). Các kỳ sau để NULL; số dư đầu được **tính** từ kỳ trước |
| so_du_dau_nguon | ENUM('nhap_tay','chuyen_ky_truoc') | `1-26!F4` nhập tay, còn lại là công thức | |
| trang_thai | ENUM('mo','khoa') | – | Khóa kỳ |
| khoa_luc, khoa_boi, ly_do_mo_lai | | – | Nhật ký mở lại kỳ |

### 2.3 `nhom_so` (danh mục phân loại của sổ)
| ma | ten (giữ đúng nhãn gốc) | Cột Excel | Hiệu lực |
|---|---|---|---|
| `tham_hoi` | thăm hỏi | H (tổng tháng ở `I29`) | 2026 |
| `phong_trao_ctv` | phong trào + l ctac vien | I (`I30`) | 2026 |
| `khac_van_nghe` | khác (văn nghệ) | J (không dùng năm 2026) | 2026 |
| `chi_ho_cap_tren` | Chi hộ CĐ cấp trên | K (`I31`) | 2026 |
| `luong` | Luong / lương CBCĐ | L (`I32`) | 2026 |

Các cột: `ma`, `ten`, `thu_tu`, `hieu_luc_tu`, `hieu_luc_den`, `ap_dung_cho` ENUM('chi','thu','ca_hai').

### 2.4 `giao_dich`
| Cột | Kiểu | Nguồn Excel (dòng 7–28) | Ràng buộc / ghi chú |
|---|---|---|---|
| tai_khoan_id | FK | – | |
| ky_id | FK `ky_tai_chinh` | sheet | Không cho ghi vào kỳ đã khóa |
| loai | ENUM('thu','chi') | F ≠ 0 → thu; G ≠ 0 → chi | Mỗi dòng Excel chỉ có F hoặc G |
| ngay_chung_tu | DATE NULL | A | NULL chỉ được phép ở trạng thái `nhap` (R-NHAP-04) |
| so_phieu | INT | B (thu) / C (chi) | UNIQUE(ky_id, loai, so_phieu). `ky_id` đã xác định tài khoản, năm và tháng, nên đây là **đánh số theo tháng** (R-SO-11). Nếu Q15 chọn đánh số theo năm thì đổi sang cột `nam` riêng |
| nguoi_nop_nhan | VARCHAR(150) | D | **Nhạy cảm**: quyền `thu_chi.xem_chi_tiet` |
| noi_dung | VARCHAR(500) | E | **Nhạy cảm** (có thể có thông tin sức khỏe) |
| so_tien | DECIMAL(18,0) > 0 | F hoặc G | CHECK(so_tien > 0) |
| nhom_so_id | FK NULL | Suy ra từ công thức H7–L7 | Bắt buộc với `chi` khi ghi sổ |
| chi_tieu_id | FK NULL → `chi_tieu` | – (không có trong file) | Mã TCCĐ gán **theo từng giao dịch** (R-SO-14, ❓ Q06) |
| la_thu_chi_ho | BOOLEAN | Suy ra từ nội dung "thu hộ"/"chi hộ" khi được xác nhận | ❓ Q14 |
| trang_thai | ENUM('nhap','cho_duyet','da_ghi_so','da_huy') | Lịch sử nhập vào = `nhap` cho tới khi được xác nhận | |
| ghi_so_luc, ghi_so_boi | | | Người ghi sổ khác người lập (mặc định) |
| giao_dich_goc_id | FK NULL | – | Cho bút toán điều chỉnh hoặc đảo |
| ly_do_dieu_chinh | VARCHAR(500) NULL | – | |
| ho_so_chuyen_de_id | FK NULL | – | Liên kết với công văn đi/chuyên đề |
| idempotency_key | CHAR(36) UNIQUE NULL | – | Chống gửi trùng |

Index: (ky_id, loai, so_phieu), (ngay_chung_tu), (chi_tieu_id), (nhom_so_id).

### 2.5 `du_tru` (khối `E43:F78`, không phải giao dịch)
| Cột | Ghi chú |
|---|---|
| nam, ten, so_luong, don_gia, so_tien | Ví dụ "Dự trù chi quà Tết": 248 × 500.000 |
| trang_thai | `nhap` / `da_dung` / `huy` |

Bảng này **không** tham gia số dư hay báo cáo chính thức. Dữ liệu dự trù cũ trong file (nhãn "Q4/21") **đề xuất không nhập**, chờ Q07 (R-NHAP-02).

### 2.6 `lo_nhap` và `dau_vet_nhap`
| Bảng | Cột chính |
|---|---|
| `lo_nhap` | ten_file, sha256_file, nguoi_nhap, trang_thai ENUM('xem_truoc','da_xac_nhan','huy'), tong_dong, so_dong_loi, ket_qua_doi_chieu JSON |
| `dau_vet_nhap` | lo_nhap_id, giao_dich_id NULL, sha256_file (sao chép từ lô), sheet, dong, gia_tri_goc JSON, cong_thuc_goc VARCHAR(500) NULL, van_de ENUM('thieu_ngay','thieu_tien','trung_so_phieu', …) NULL, quyet_dinh VARCHAR(300), quyet_dinh_boi, khoa_chong_trung VARCHAR(200) NULL |

Chống nhập trùng: khi lô chuyển sang `da_xac_nhan`, đặt `khoa_chong_trung = sha256_file|sheet|dong` cho từng dòng đã nhập, với UNIQUE(khoa_chong_trung). Dòng của lô xem trước hoặc đã hủy để NULL, vì MySQL cho phép nhiều giá trị NULL trong cột UNIQUE.

### 2.7 Ánh xạ ô → dữ liệu khi nhập `2026.xls`
| Ô Excel | Đích |
|---|---|
| Tên sheet / `A2` | `ky_tai_chinh.nam`, `thang` |
| `1-26!F4` | `ky_tai_chinh.so_du_dau` (tháng 1), nguồn `nhap_tay`. **Cần duyệt** |
| `F4` (tháng 2–12) | Không lưu (`so_du_dau` = NULL). Chỉ dùng để đối chiếu với số dư tính được |
| `A`, `B`/`C`, `D`, `E`, `F`/`G` dòng 7–28 | `giao_dich` (2.4) |
| Công thức `H7`…`L7` | `giao_dich.nhom_so_id`. Ô tiền là công thức (vd. `5-26!G9`) thì lưu giá trị vào `so_tien`, công thức vào `dau_vet_nhap.cong_thuc_goc` |
| `F29`, `G29`, `F30`, `I29:I32` | Không lưu. Dùng để **đối chiếu** sau khi nhập (golden `so_thu_chi_2026.json`) |
| `12-26 !K29:K32` | Không lưu. Báo cáo năm tính lại từ giao dịch (sửa lỗi S1) |
| `J23:K24` | Bỏ qua (ô nháp) |
| `E43:F78` | Đề xuất bỏ qua (dự trù cũ), chờ Q07 |

## 3. Bộ quy tắc biểu mẫu có phiên bản (B07, B14)

### 3.1 `bieu_mau`
| ma | ten |
|---|---|
| `B07_TLD` | Báo cáo quyết toán thu, chi TCCĐ cơ sở |
| `B14_TLD` | Báo cáo dự toán thu, chi TCCĐ |

### 3.2 `phien_ban_bieu_mau`
| Cột | Ví dụ |
|---|---|
| bieu_mau_id, nam_ap_dung | B14_TLD, 2026 |
| can_cu | "HD 47/HD-TLĐ ngày 30/12/2021" (B14 `C2`) |
| tep_mau_xuat | đường dẫn trong `mau-xuat-excel/` (bản mẫu đã xóa dữ liệu thật) |
| ban_do_o_xuat | JSON: chi_tieu → ô Excel (ví dụ `{"22":"F17"}`) |
| trang_thai | `nhap` / `da_xac_nhan` / `ngung` |
| xac_nhan_boi, xac_nhan_luc | Bắt buộc trước khi dùng cho báo cáo chính thức |

### 3.3 `chi_tieu`
| Cột | Ghi chú |
|---|---|
| phien_ban_id | Mỗi phiên bản có danh mục **riêng** (B07 có 39/41/46; B14 có 42/60/70) |
| ma | VARCHAR(10): `10`, `22`, `25.01`… Lưu dạng chuỗi, không dùng số thực |
| stt_hien_thi | `I`, `2.1`, `a-`… |
| ten | Đúng nhãn mẫu |
| cha_id | Ví dụ 25 → 25.01, 25.02 |
| loai | ENUM('nhap','tinh','tong','tieu_de','tham_so') |
| dau | +1/−1 trong công thức tổng (chỉ để hiển thị) |
| nguon_chinh | ENUM('giao_dich','cong_thuc','nhap_tay','chuyen_ky') (R-LK-02) |
| thu_tu | |

Chỉ tiêu **không có mã** nhưng có dòng riêng (Cộng thu TCCĐ, Tổng cộng thu, Cộng chi, Tổng cộng chi) được lưu với `ma` nội bộ, ví dụ `#CONG_THU_TCCD`, `#TONG_THU`, `#CONG_CHI`, `#TONG_CHI`.

**Tham số** (phần A) cũng là `chi_tieu` với `loai = 'tham_so'`: `so_lao_dong_kpcd` (B07 `C7`, B14 `C8`), `so_doan_vien` (`C8`/`C9`), `so_can_bo_chuyen_trach` (B14 `C10`), `quy_luong_kpcd` (`F7`/`G8`), `quy_luong_dpcd` (`F8`/`G9`).

### 3.4 `cong_thuc_chi_tieu`
| Cột | Ghi chú |
|---|---|
| chi_tieu_id, cot | Cột áp dụng: `du_toan_giao`, `quyet_toan`, `du_toan_nam_nay`… |
| bieu_thuc | Ngôn ngữ khai báo hạn chế, ví dụ `[quy_luong_kpcd] * {kpcd_ty_le_trich} * {kpcd_ty_le_co_so}`. `[ ]` là chỉ tiêu hoặc tham số, `{ }` là tỷ lệ. Chỉ cho phép `+ − × ÷ ( )`, hằng số và `SUM(con)` |
| o_excel_goc | `F25`, để truy vết |
| lam_tron | NULL cho tới khi xác nhận (❓ Q16) |

Ví dụ ánh xạ B14 2026:

| Chỉ tiêu | bieu_thuc | Ô gốc |
|---|---|---|
| 22 | `[quy_luong_dpcd] * {dpcd_ty_le_trich}` | F17 |
| 28.01 | `[quy_luong_kpcd] * {kpcd_ty_le_trich} * {kpcd_ty_le_co_so}` | F25 |
| 31 | `[28.01] * {dinh_muc_31_kpcd_toi_thieu} + [22] * (1 - {dpcd_ty_le_nop_cap_tren}) * {dinh_muc_31_dpcd_toi_thieu}` | F31 |
| 60 | `[22] * {dpcd_ty_le_nop_cap_tren}` | F40 |
| 50 | `[10] + [#TONG_THU] - [#TONG_CHI]` | F45 |

Ví dụ B07 2025, phần đoàn phí: `[22] = [quy_luong_dpcd] * TB_THANG({dpcd_ty_le_trich}, 2025)`. Trong đó `TB_THANG` là bình quân tỷ lệ theo số tháng hiệu lực của năm (1% × 6, 0,5% × 6), tương đương `E13`. Hàm này chỉ được bật khi Q02 được trả lời.

### 3.5 `ty_le_ap_dung`
| Cột | Ghi chú |
|---|---|
| khoa | Ví dụ `dpcd_ty_le_trich` |
| gia_tri | DECIMAL(9,6) – tỷ lệ, ví dụ 0.005000 |
| hieu_luc_tu, hieu_luc_den | DATE, cho phép đổi tỷ lệ giữa năm |
| can_cu | Văn bản hoặc ô Excel |
| trang_thai | `de_xuat` / `da_xac_nhan` |

Dữ liệu ban đầu: các tỷ lệ ở mục 4.1 của QUY_TAC_TAI_CHINH.md, trạng thái `de_xuat`.

### 3.6 `anh_xa_nhom_ma`
nhom_so_id → chi_tieu_id **mặc định** (gợi ý khi nhập), kèm năm hiệu lực. Ứng dụng chỉ **gợi ý**. Người lập vẫn phải xác nhận mã của từng giao dịch, vì nhóm "phong trào" có lẫn khoản nộp cấp trên (R-SO-14).

## 4. Báo cáo quyết toán và dự toán

### 4.1 `bao_cao`
| Cột | Ghi chú |
|---|---|
| phien_ban_id, nam | UNIQUE(phien_ban_id, nam, so_phien_ban) |
| loai | `quyet_toan` / `du_toan` |
| so_phien_ban | 1, 2… (ví dụ hai bản B07 2025 tương ứng hai phiên bản) |
| trang_thai | `nhap` / `cho_duyet` / `tra_lai` / `da_duyet` / `da_chot` |
| ten_don_vi, don_vi_cap_tren | B07 `A1:A2`, B14 `A1`. Có **cấu hình**, không viết cứng (DT 2025 và B14 2026 ghi khác nhau) |
| nguoi_lap, nguoi_duyet, duyet_luc | Không tự điền chữ ký |

### 4.2 `bao_cao_gia_tri`
| Cột | Ghi chú |
|---|---|
| bao_cao_id, chi_tieu_id, cot | Cột: `du_toan_giao` (B07 D), `quyet_toan` (B07 E), `cap_tren_duyet` (B07 F), `uoc_thuc_hien` (B14 D), `du_toan` (B14 F) |
| gia_tri | DECIMAL(18,0) NULL. **NULL khác 0** |
| nguon | `tinh` / `nhap_tay` / `giao_dich` / `chuyen_ky` |
| ghi_chu | Cột G/H của mẫu |

### 4.3 `but_toan_dieu_chinh`
bao_cao_id, chi_tieu_id, so_tien (có dấu), ly_do (bắt buộc), chung_tu_id. Ví dụ: phần "+36.000.000" trong `C Loan sửa!E27` sẽ là một bút toán điều chỉnh có lý do.

### 4.4 `thuyet_minh_46` (phụ biểu B07 phần C)
bao_cao_id, dong ENUM('ton_dau','phai_nop','da_nop','ton_cuoi'), kinh_phi, doan_phi, tiet_giam_9c DECIMAL(18,0) NULL. Cách tính `ton_cuoi` khai báo theo **phiên bản mẫu**: bản `C Loan sửa` tính theo R-B07-21, còn bản `B07-2025` có dòng 4 là tổng 3 ô trống (= 0). Chọn cách tính chính thức theo Q12.

### 4.5 `bao_cao_snapshot`
bao_cao_id, chot_luc, du_lieu JSON (tham số, tỷ lệ, giá trị, danh sách giao_dich_id kèm số tiền), sha256. Bảng chỉ cho ghi thêm, không cho sửa.

## 5. Ánh xạ ô B07 → `chi_tieu`

| Dòng | Mã | Cột D | Cột E | Cột F |
|---|---|---|---|---|
| 11 | 10 | D11 | E11 | F11 |
| 13 | 22 | D13 | E13 | F13 |
| 14 | 23 | D14 | E14 | F14 |
| 15 | 24 | D15 | E15 | F15 |
| 16 | 25 | D16 | E16 | F16 |
| 17 | 25.01 | D17 | E17 | F17 |
| 18 | 25.02 | D18 | E18 | F18 |
| 19 | #CONG_THU_TCCD | D19 | E19 | – |
| 20 | 28 | D20 | E20 | F20 |
| 21 | 28.01 | D21 | E21 | F21 |
| 22 | 28.02 | D22 | E22 | F22 |
| 23 | 40 | D23 | E23 | F23 |
| 24 | 47 | D24 | E24 | F24 |
| 25 | #TONG_THU | D25 | E25 | – |
| 27 | 31 | D27 | E27 | F27 |
| 28 | 32 | D28 | E28 | F28 |
| 29 | 33 | D29 | E29 | F29 |
| 30 | 34 | D30 | E30 | F30 |
| 31 | 34.01 | D31 | E31 | F31 |
| 32 | 34.02 | D32 | E32 | F32 |
| 33 | 34.03 | D33 | E33 | F33 |
| 34 | 37 | D34 | E34 | F34 |
| 35 | #CONG_CHI | D35 | E35 | – |
| 36 | 39 | D36 | E36 | F36 |
| 37 | 41 | D37 | E37 | F37 |
| 38 | 48 | D38 | E38 | F38 |
| 39 | #TONG_CHI | D39 | E39 | – |
| 40 | 46 | D40 | E40 | F40 |
| 41 | 50 | D41 | E41 | F41 |

Tham số: `C7` (văn bản "267 người", cần tách số), `C8`, `F7`, `F8`. Thuyết minh 46: `A45:F49` (B07-2025) hoặc `A52:F56` (C Loan sửa). Vị trí phụ biểu **không cố định** giữa hai bản, nên bản đồ ô phải lưu theo từng phiên bản mẫu.

## 6. Ánh xạ ô B14 2026 → `chi_tieu`

| Dòng | Mã | Cột D (ước TH) | Cột F (dự toán) | Ghi chú (G/H) |
|---|---|---|---|---|
| 15 | 10 | D15 | F15 | |
| 17 | 22 | D17 | F17 | H17 |
| 18 | 23 | D18 | F18 | H18 |
| 19 | 24 | D19 | F19 | |
| 20 | 25 | D20 | F20 | |
| 21–22 | 25.01, 25.02 | D21, D22 | F21, F22 | |
| 23 | #CONG_THU_TCCD | D23 | F23 | |
| 24 | 28 | D24 | F24 | |
| 25–26 | 28.01, 28.02 | D25, D26 | F25, F26 | |
| 27, 28 | 40, 47 | D27, D28 | F27, F28 | |
| 29 | #TONG_THU | D29 | F29 | |
| 31–34 | 31, 32, 33, 34 | D31–D34 | F31–F34 | H31–H34 |
| 35–37 | 34.01–34.03 | D35–D37 | F35–F37 | |
| 38 | 37 | D38 | F38 | H38 |
| 39 | #CONG_CHI | D39 | F39 | |
| 40 | 60 | D40 | F40 | |
| 41, 42 | 42, 48 | D41, D42 | F41, F42 | |
| 43 | #TONG_CHI | D43 | F43 | |
| 44 | 70 | D44 | F44 | |
| 45 | 50 | D45 | F45 | |

Cột D và E được gộp ô (`D15:E15`…). Khi xuất phải ghi vào ô góc trên trái. Tham số: `C8`, `C9`, `C10`, `G8`, `G9`. Bảng phụ `N11:Q40` là vùng tính phân phối: ứng dụng hiển thị lại bảng này dưới dạng "Bảng phân phối nguồn", nhưng **không** cần xuất ra Excel trừ khi được yêu cầu (❓ Q09).

## 7. Xuất Excel
- Mỗi `phien_ban_bieu_mau` có một file mẫu `.xlsx` sạch (đã xóa số liệu thật) trong `mau-xuat-excel/`, kèm `ban_do_o_xuat`.
- Ghi giá trị vào ô theo bản đồ. Giữ công thức hay ghi đè giá trị tùy cấu hình (❓ Q09).
- Kiểm tra sau khi xuất: mở lại file, đọc giá trị các ô tổng, so với `bao_cao_gia_tri` hoặc snapshot.
- Riêng sổ thu chi: xuất theo bố cục 12 sheet tháng giống `2026.xls` (định dạng `.xlsx`). Công thức nhóm `H7`–`L7` được sinh lại từ phân loại của giao dịch.
