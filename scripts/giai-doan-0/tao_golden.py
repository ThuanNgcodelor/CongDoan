"""Giai đoạn 0 – Tạo bộ dữ liệu đối chiếu (golden) từ ba file Excel nguồn.

Chỉ ĐỌC file trong tai-lieu-nguon/. Kết quả ghi vào tests/golden/ (thư mục RIÊNG TƯ,
nằm trong .gitignore vì có số liệu giao dịch thật; tạo lại bằng script này khi cần).
Không xuất tên người hay nội dung diễn giải: mỗi dòng sổ chỉ giữ địa chỉ ô, ngày, số phiếu,
số tiền, công thức (nếu ô tiền là công thức) và nhóm phân loại suy ra từ công thức H7:L7.

Chạy:  python3 scripts/giai-doan-0/tao_golden.py
"""
import hashlib, json, re, struct, sys
from pathlib import Path

import openpyxl
import xlrd
from xlrd import compdoc, formula

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'tai-lieu-nguon'
OUT = ROOT / 'tests' / 'golden'
F_SO = SRC / '2026.xls'
F_QT = SRC / 'Phuong Loan QT PB Cần Thơ 2025 - R.xlsx'
F_DT = SRC / 'PBCT - Mẫu B14 CĐCS 2026 có công thức- Du toan 2026.xlsx'

NHOM = {'H': 'tham_hoi', 'I': 'phong_trao_ctv', 'J': 'khac_van_nghe', 'K': 'chi_ho_cap_tren', 'L': 'luong'}
REF = re.compile(r"(?<![!A-Z$])\$?G\$?(\d+)(?::\$?G\$?(\d+))?")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def num(x):
    """Giữ nguyên giá trị: số nguyên trả int, số lẻ giữ float (không làm tròn)."""
    if isinstance(x, float) and x.is_integer():
        return int(x)
    return x


def xls_formulas(path):
    bk = xlrd.open_workbook(str(path), formatting_info=True)
    mem, _, _ = compdoc.CompDoc(path.read_bytes()).locate_named_stream('Workbook')
    out = {}
    for si, name in enumerate(bk.sheet_names()):
        pos, res = bk._sh_abs_posn[si], {}
        while pos < len(mem):
            code, length = struct.unpack('<HH', mem[pos:pos + 4])
            rec = mem[pos + 4:pos + 4 + length]
            pos += 4 + length
            if code == 0x000A:
                break
            if code == 0x0006:
                r, c = struct.unpack('<HH', rec[:4])
                flen = struct.unpack('<H', rec[20:22])[0]
                res[f'{xlrd.colname(c)}{r + 1}'] = formula.decompile_formula(
                    bk, rec[22:22 + flen], flen, formula.FMLA_TYPE_CELL, r, c)
        out[name] = res
    return bk, out


def g_rows(f):
    """Các dòng cột G được tham chiếu trong công thức (hỗ trợ G7 và G7:G10)."""
    rows = []
    for a, b in REF.findall(f):
        rows.extend(range(int(a), int(b or a) + 1))
    return rows


def so_thu_chi():
    bk, F = xls_formulas(F_SO)
    thang, canh_bao = [], []
    for name in sorted(bk.sheet_names(), key=lambda n: int(n.strip().split('-')[0])):
        sh, fm = bk.sheet_by_name(name), F[name]
        q = f"'{name}'" if name != name.strip() else name
        v = lambda r, c: sh.cell_value(r - 1, c)
        # Nhóm chỉ lấy từ H7:L7 (quy tắc R-NHAP-03)
        cong_thuc_nhom = {f'{col}7': fm[f'{col}7'] for col in NHOM if f'{col}7' in fm}
        nhom_dong = {}
        for cell, f in cong_thuc_nhom.items():
            for r in g_rows(f):
                nhom_dong.setdefault(r, []).append(NHOM[cell[0]])
        dong = []
        for r in range(7, 29):
            a, b, c, f_, g = v(r, 0), v(r, 1), v(r, 2), v(r, 5), v(r, 6)
            if all(x in ('', None) for x in (a, b, c, f_, g, v(r, 4))):
                continue
            for x, col in ((f_, 'F'), (g, 'G')):
                if isinstance(x, float) and not x.is_integer():
                    canh_bao.append(f'{q}!{col}{r} có phần lẻ {x}')
            dong.append({
                'o': f'{q}!A{r}:G{r}', 'dong': r,
                'ngay': xlrd.xldate_as_datetime(a, bk.datemode).date().isoformat() if isinstance(a, float) else None,
                'so_phieu_thu': num(b) if b != '' else None, 'so_phieu_chi': num(c) if c != '' else None,
                'thu': num(f_) if f_ != '' else None, 'chi': num(g) if g != '' else None,
                'cong_thuc_tien': fm.get(f'F{r}') or fm.get(f'G{r}'),
                'nhom': nhom_dong.get(r, []),
            })
        thang.append({
            'sheet': name, 'thang': int(name.strip().split('-')[0]),
            'ton_dau_F4': num(v(4, 5)), 'tong_thu_F29': num(v(29, 5)), 'tong_chi_G29': num(v(29, 6)),
            'ton_cuoi_F30': num(v(30, 5)),
            'tong_nhom_I29_I32': {'tham_hoi': num(v(29, 8)), 'phong_trao_ctv': num(v(30, 8)),
                                  'chi_ho_cap_tren': num(v(31, 8)), 'luong': num(v(32, 8))},
            'cong_thuc_nhom_H7_L7': cong_thuc_nhom,
            'cong_thuc_tong': {k: fm[k] for k in ('F4', 'F29', 'G29', 'F30', 'I29', 'I30', 'I31', 'I32',
                                                   'I10', 'K10', 'L10') if k in fm},
            'dong': dong,
        })
    s12, f12 = bk.sheet_by_name('12-26 '), F['12-26 ']
    tong_nam = {k: {'gia_tri': num(s12.cell_value(r - 1, 10)), 'cong_thuc': f12.get(f'K{r}')}
                for k, r in (('tham_hoi', 29), ('phong_trao_ctv', 30), ('chi_ho_cap_tren', 31), ('luong', 32))}
    return {'nguon_sha256': sha(F_SO), 'vai_tro': 'so_thu_chi_2026',
            'ghi_chu': 'RIÊNG TƯ. Không chứa tên người/diễn giải. Nhóm suy ra từ công thức H7:L7.',
            'canh_bao': canh_bao, 'thang': thang, 'tong_nam_excel_12_26_K29_K32': tong_nam}


def ma_str(val):
    if isinstance(val, float) and not val.is_integer():
        return f'{val:.2f}'
    if isinstance(val, float):
        return str(int(val))
    return str(val).strip()


def xlsx_sheet(path, title, cols, dong_bat_dau_bang):
    wf = openpyxl.load_workbook(path)[title]
    wv = openpyxl.load_workbook(path, data_only=True)[title]
    cells, tham_so, ma = {}, {}, {}
    for row in wf.iter_rows():
        for c in row:
            col = getattr(c, 'column_letter', None)
            if c.value is None or col is None:
                continue
            f = c.value if isinstance(c.value, str) and c.value.startswith('=') else None
            val = wv[c.coordinate].value
            if col == 'C' and f is None:
                if c.row < dong_bat_dau_bang:  # phần A: tham số (số hoặc văn bản như "267 người")
                    tham_so[c.coordinate] = num(val) if isinstance(val, (int, float)) else str(val).strip()
                elif re.fullmatch(r'\d+(\.\d+)?', ma_str(val)) and float(ma_str(val)) < 1000:  # mã chỉ tiêu
                    ma[ma_str(val)] = c.row
                elif isinstance(val, (int, float)):  # số tiền ở cột C (phụ biểu 46)
                    cells[c.coordinate] = {'cong_thuc': None, 'gia_tri_luu': num(val)}
                continue
            if col not in cols:
                continue
            if f is None and not isinstance(val, (int, float)):
                continue
            cells[c.coordinate] = {'cong_thuc': f, 'gia_tri_luu': num(val) if isinstance(val, (int, float)) else val}
    return {'sheet': title, 'tham_so_cot_C': tham_so, 'o': cells, 'ma_chi_tieu_theo_dong': ma}


def build():
    return {
        'so_thu_chi_2026.json': so_thu_chi(),
        'quyet_toan_b07_2025.json': {
            'nguon_sha256': sha(F_QT), 'vai_tro': 'quyet_toan_2025',
            'phien_ban': [xlsx_sheet(F_QT, 'B07-2025', 'CDEF', 11), xlsx_sheet(F_QT, 'C Loan sửa', 'CDEF', 11),
                          xlsx_sheet(F_QT, 'DT 2025', 'CDFG', 14)]},
        'du_toan_b14_2026.json': {
            'nguon_sha256': sha(F_DT), 'vai_tro': 'du_toan_2026',
            'phien_ban': [xlsx_sheet(F_DT, 'DT Mẫu 2025 có công thức', 'CDFGOPQ', 15)]},
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for fn, d in build().items():
        (OUT / fn).write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')
        print('ghi', OUT / fn)
    return 0


if __name__ == '__main__':
    sys.exit(main())
