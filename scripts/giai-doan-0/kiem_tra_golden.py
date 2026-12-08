"""Giai đoạn 0 – Kiểm tra tầng "tái hiện" của bộ golden.

1. Nếu có tai-lieu-nguon/: tạo lại golden trong bộ nhớ và so khớp TUYỆT ĐỐI với tests/golden/
   (phát hiện golden bị sửa hoặc file nguồn đã đổi).
2. Tính lại mọi công thức B07/B14 từ ô đầu vào bằng Fraction (không float), so với giá trị lưu.
3. Sổ thu chi: tính lại các công thức nhóm H7:L7 từ số tiền từng dòng, kiểm tra mỗi dòng chi
   thuộc đúng 1 nhóm, chuỗi số dư, tổng tháng, tổng nhóm tháng (I29:I32) và tổng năm (K29:K32).
   Chỉ chấp nhận đúng các sai lệch nguồn ĐÃ BIẾT ở SAI_LECH_DA_BIET; mọi sai lệch khác => LỆCH.

Không phải engine tài chính của ứng dụng. Thoát mã 1 nếu có bất kỳ điểm LỆCH nào.
Chạy:  python3 scripts/giai-doan-0/kiem_tra_golden.py
"""
import json, re, sys
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
G = ROOT / 'tests' / 'golden'
TOKEN = re.compile(r"SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)|([A-Z]+)(\d+)|(\d+(?:\.\d+)?)(%?)|([-+*/()])")
# Sai lệch của chính file nguồn đã được ghi nhận (PHAN_TICH_FILE_NGUON.md §1.6 S1, Q07)
SAI_LECH_DA_BIET = {'luong': 15_000_000}  # 12-26 !K32 bỏ sót 10-26!I32


def col2n(c):
    n = 0
    for ch in c:
        n = n * 26 + ord(ch) - 64
    return n


def n2col(n):
    s = ''
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def evaluate(expr, get):
    out, pos = [], 0
    expr = expr.lstrip('=').replace(' ', '').replace('++', '+')
    while pos < len(expr):
        m = TOKEN.match(expr, pos)
        if not m:
            raise ValueError(f'không phân tích được {expr[pos:]!r} trong {expr!r}')
        pos = m.end()
        if m.group(1):
            c1, r1, c2, r2 = col2n(m.group(1)), int(m.group(2)), col2n(m.group(3)), int(m.group(4))
            v = sum((get(f'{n2col(c)}{r}') for c in range(c1, c2 + 1) for r in range(r1, r2 + 1)), Fraction(0))
        elif m.group(5):
            v = get(m.group(5) + m.group(6))
        elif m.group(7):
            v = Fraction(m.group(7)) / (100 if m.group(8) else 1)
        else:
            out.append(m.group(9))
            continue
        out.append(f'Fraction({v.numerator},{v.denominator})')
    return eval(''.join(out), {'Fraction': Fraction, '__builtins__': {}})


def check_sheet(sheet):
    cells, cache = sheet['o'], {}

    def get(ref):
        if ref not in cache:
            c = cells.get(ref)
            if c is None:
                cache[ref] = Fraction(0)
            elif c['cong_thuc']:
                cache[ref] = evaluate(c['cong_thuc'], get)
            else:
                cache[ref] = Fraction(c['gia_tri_luu'] or 0)
        return cache[ref]

    sai, n = [], 0
    for ref, c in cells.items():
        if not c['cong_thuc'] or not isinstance(c['gia_tri_luu'], (int, float)):
            continue
        n += 1
        v = get(ref)
        if v != Fraction(c['gia_tri_luu']):
            sai.append(f"{ref}: tính {float(v):,} ≠ Excel {c['gia_tri_luu']:,}")
    return n, sai


def check_so(so):
    loi = []
    truoc = None
    nam = {'tham_hoi': 0, 'phong_trao_ctv': 0, 'chi_ho_cap_tren': 0, 'luong': 0}
    tong_thu = tong_chi = 0
    col_nhom = {'H': 'tham_hoi', 'I': 'phong_trao_ctv', 'J': 'khac_van_nghe', 'K': 'chi_ho_cap_tren', 'L': 'luong'}
    for t in so['thang']:
        dong = {x['dong']: x for x in t['dong']}
        thu = sum(x['thu'] or 0 for x in t['dong'])
        chi = sum(x['chi'] or 0 for x in t['dong'])
        # tính lại công thức nhóm từ số tiền cột G
        get = lambda ref: Fraction((dong.get(int(ref[1:])) or {}).get('chi') or 0) if ref[0] == 'G' else Fraction(0)
        nhom_tinh = {}
        for cell, f in t['cong_thuc_nhom_H7_L7'].items():
            k = col_nhom[cell[0]]
            nhom_tinh[k] = nhom_tinh.get(k, 0) + int(evaluate(f, get))
        nhom_dong = {}
        for x in t['dong']:
            if x['chi']:
                if len(x['nhom']) != 1:
                    loi.append(f"T{t['thang']} dòng {x['dong']}: nhóm {x['nhom']}")
                    continue
                nhom_dong[x['nhom'][0]] = nhom_dong.get(x['nhom'][0], 0) + x['chi']
        for k in nam:
            if nhom_tinh.get(k, 0) != nhom_dong.get(k, 0):
                loi.append(f"T{t['thang']} nhóm {k}: công thức {nhom_tinh.get(k, 0):,} ≠ theo dòng {nhom_dong.get(k, 0):,}")
            if nhom_tinh.get(k, 0) != t['tong_nhom_I29_I32'][k]:
                loi.append(f"T{t['thang']} nhóm {k}: tính {nhom_tinh.get(k, 0):,} ≠ I29:I32 {t['tong_nhom_I29_I32'][k]:,}")
            nam[k] += nhom_tinh.get(k, 0)
        if nhom_tinh.get('khac_van_nghe'):
            loi.append(f"T{t['thang']}: nhóm khác (J) có giá trị, chưa có ô tổng tương ứng")
        ok = (thu == t['tong_thu_F29'] and chi == t['tong_chi_G29']
              and t['ton_dau_F4'] + thu - chi == t['ton_cuoi_F30']
              and (truoc is None or truoc == t['ton_dau_F4']))
        if not ok:
            loi.append(f"T{t['thang']}: số dư/tổng tháng không khớp")
        print(f"[{'ĐẠT' if ok else 'LỆCH'}] Sổ T{t['thang']:>2}: đầu {t['ton_dau_F4']:>14,} thu {thu:>13,} "
              f"chi {chi:>13,} cuối {t['ton_cuoi_F30']:>14,}")
        truoc = t['ton_cuoi_F30']
        tong_thu += thu
        tong_chi += chi
    dau = so['thang'][0]['ton_dau_F4']
    print(f'Tổng năm: đầu {dau:,} + thu {tong_thu:,} − chi {tong_chi:,} = {dau + tong_thu - tong_chi:,}')
    for k, x in so['tong_nam_excel_12_26_K29_K32'].items():
        lech = nam[k] - x['gia_tri']
        if lech == SAI_LECH_DA_BIET.get(k, 0):
            print(f"   K năm {k}: Excel {x['gia_tri']:,}, tính {nam[k]:,}"
                  + (f' (sai lệch nguồn ĐÃ BIẾT {lech:+,})' if lech else ' – khớp'))
        else:
            loi.append(f"K năm {k}: Excel {x['gia_tri']:,}, tính {nam[k]:,}, lệch {lech:+,} KHÔNG nằm trong danh sách đã biết")
    return loi


def main():
    loi = []
    if (ROOT / 'tai-lieu-nguon').exists():
        sys.path.insert(0, str(HERE))
        import tao_golden
        moi = tao_golden.build()
        for fn, d in moi.items():
            cu = json.loads((G / fn).read_text(encoding='utf-8'))
            if json.loads(json.dumps(d, ensure_ascii=False)) != cu:
                loi.append(f'{fn}: KHÁC với dữ liệu tạo lại từ tai-lieu-nguon/ (golden bị sửa hoặc nguồn đổi)')
        print(f"[{'ĐẠT' if not loi else 'LỆCH'}] Golden khớp tuyệt đối với file nguồn hiện tại")
    else:
        print('[BỎ QUA] Không có tai-lieu-nguon/, không so golden với nguồn')

    for fn in ('quyet_toan_b07_2025.json', 'du_toan_b14_2026.json'):
        d = json.loads((G / fn).read_text(encoding='utf-8'))
        for sh in d['phien_ban']:
            n, sai = check_sheet(sh)
            print(f"[{'ĐẠT' if not sai else 'LỆCH'}] {fn} / {sh['sheet']}: {n} công thức tính lại")
            loi += [f"{sh['sheet']} {s}" for s in sai]

    so = json.loads((G / 'so_thu_chi_2026.json').read_text(encoding='utf-8'))
    loi += check_so(so)
    if so.get('canh_bao'):
        print('Cảnh báo số lẻ:', so['canh_bao'])
    for x in loi:
        print('  LỆCH:', x)
    print('\nKết luận:', 'tầng tái hiện ĐẠT' if not loi else f'{len(loi)} điểm LỆCH')
    return 1 if loi else 0


if __name__ == '__main__':
    sys.exit(main())
