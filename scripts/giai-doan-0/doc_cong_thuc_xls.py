"""Extract all FORMULA records from a BIFF8 .xls using xlrd internals (read-only)."""
import sys, struct, json
import xlrd
from xlrd import compdoc, formula

path = sys.argv[1]
bk = xlrd.open_workbook(path, formatting_info=True)
data = open(path, 'rb').read()
cd = compdoc.CompDoc(data)
mem, base, size = cd.locate_named_stream('Workbook')
# sheet offsets from BOUNDSHEET order
offsets = [bk._sh_abs_posn[i] for i in range(bk.nsheets)]
out = {}
for si, off in enumerate(offsets):
    name = bk.sheet_names()[si]
    pos = off
    res = []
    while pos < len(mem):
        code, length = struct.unpack('<HH', mem[pos:pos + 4])
        rec = mem[pos + 4:pos + 4 + length]
        pos += 4 + length
        if code == 0x000A:  # EOF
            break
        if code == 0x0006:  # FORMULA
            r, c, xf = struct.unpack('<HHH', rec[:6])
            flen = struct.unpack('<H', rec[20:22])[0]
            fm = rec[22:22 + flen]
            try:
                txt = formula.decompile_formula(bk, fm, flen, formula.FMLA_TYPE_CELL, r, c)
            except Exception as e:
                txt = f'<decode error {e}>'
            sh = bk.sheet_by_index(si)
            val = sh.cell_value(r, c) if r < sh.nrows and c < sh.ncols else None
            res.append({'cell': f'{xlrd.colname(c)}{r + 1}', 'f': txt, 'v': val})
    out[name] = res
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
