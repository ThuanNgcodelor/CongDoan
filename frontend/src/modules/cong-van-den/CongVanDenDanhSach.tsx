import { NHAN_TRANG_THAI_CVD, QUYEN, TRANG_THAI_CVD, type CongVanDen, type DanhSach } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/auth';
import { useLocUrl } from '../../components/hooks';
import { NhanCvd, NhanDoKhan, NhanQuaHan, tenNguoi } from '../../components/nghiep-vu';
import { Button, Card, DangTai, Input, LoiKhung, PhanTrang, Select, TieuDeTrang, Trong, ngayVN } from '../../components/ui';
import { api } from '../../services/api';
import { CongVanDenForm } from './CongVanDenForm';

export default function CongVanDenDanhSach() {
  const { co } = useAuth();
  const nav = useNavigate();
  const [loc, datLoc] = useLocUrl({ trang_thai: '', qua_han: '', nam: '', tu_khoa: '', trang: '1' });
  const [tuKhoa, setTuKhoa] = useState(loc.tu_khoa);
  const [moForm, setMoForm] = useState(false);
  const trang = Number(loc.trang) || 1;
  const q = useQuery({
    queryKey: ['cong-van-den', 'ds', loc],
    queryFn: () => api<DanhSach<CongVanDen>>('/cong-van-den', { query: { ...loc, trang, so_dong: 20 } }),
  });
  const namHienTai = new Date().getFullYear();

  return (
    <div>
      <TieuDeTrang
        tieuDe="Công văn đến"
        moTa={co(QUYEN.CVD_XEM_TAT_CA, QUYEN.CVD_TIEP_NHAN, QUYEN.CVD_PHAN_CONG) ? 'Sổ công văn đến của Công đoàn' : 'Công văn liên quan đến việc bạn được giao'}
        hanhDong={co(QUYEN.CVD_TIEP_NHAN) && <Button icon={<Plus className="size-4" />} onClick={() => setMoForm(true)}>Tiếp nhận</Button>}
      />
      <form className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); datLoc({ tu_khoa: tuKhoa.trim() }); }}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input aria-label="Tìm công văn" placeholder="Số ký hiệu, trích yếu, cơ quan ban hành…" value={tuKhoa} onChange={(e) => setTuKhoa(e.target.value)} className="pl-9" />
        </div>
        <Select aria-label="Trạng thái" value={loc.qua_han ? 'qua_han' : loc.trang_thai} onChange={(e) => (e.target.value === 'qua_han' ? datLoc({ qua_han: '1', trang_thai: '' }) : datLoc({ trang_thai: e.target.value, qua_han: '' }))}>
          <option value="">Mọi trạng thái</option>
          {TRANG_THAI_CVD.map((t) => <option key={t} value={t}>{NHAN_TRANG_THAI_CVD[t]}</option>)}
          <option value="qua_han">Quá hạn xử lý</option>
        </Select>
        <Select aria-label="Năm" value={loc.nam} onChange={(e) => datLoc({ nam: e.target.value })}>
          <option value="">Mọi năm</option>
          {[namHienTai + 1, namHienTai, namHienTai - 1, namHienTai - 2].map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </form>
      <Card>
        {q.isLoading ? (
          <DangTai />
        ) : q.isError ? (
          <LoiKhung loi={q.error} thuLai={() => q.refetch()} />
        ) : !q.data?.du_lieu.length ? (
          <Trong tieuDe="Chưa có công văn đến" moTa={co(QUYEN.CVD_TIEP_NHAN) ? 'Bấm “Tiếp nhận” để vào sổ công văn mới.' : undefined} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="py-2 pr-3 font-medium">Số đến</th>
                    <th className="py-2 pr-3 font-medium">Số, ký hiệu</th>
                    <th className="py-2 pr-3 font-medium">Trích yếu</th>
                    <th className="py-2 pr-3 font-medium">Ngày nhận</th>
                    <th className="py-2 pr-3 font-medium">Hạn</th>
                    <th className="py-2 pr-3 font-medium">Phụ trách</th>
                    <th className="py-2 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {q.data.du_lieu.map((c) => (
                    <tr key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(`/cong-van-den/${c.id}`)}>
                      <td className="py-2 pr-3 tabular-nums">{c.so_den}/{c.nam}</td>
                      <td className="py-2 pr-3"><Link to={`/cong-van-den/${c.id}`} className="font-medium text-brand-700 hover:underline" onClick={(e) => e.stopPropagation()}>{c.so_ky_hieu}</Link></td>
                      <td className="max-w-md py-2 pr-3"><span className="line-clamp-2">{c.trich_yeu}</span><span className="text-xs text-slate-500">{c.co_quan_ban_hanh}</span></td>
                      <td className="py-2 pr-3 tabular-nums">{ngayVN(c.ngay_nhan)}</td>
                      <td className="py-2 pr-3 tabular-nums">{ngayVN(c.han_xu_ly)}</td>
                      <td className="py-2 pr-3">{tenNguoi(c.cong_viec?.nguoi_phu_trach)}</td>
                      <td className="py-2"><div className="flex flex-wrap gap-1"><NhanCvd tt={c.trang_thai} /><NhanDoKhan v={c.do_khan} />{c.qua_han && <NhanQuaHan />}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden">
              {q.data.du_lieu.map((c) => (
                <li key={c.id}>
                  <Link to={`/cong-van-den/${c.id}`} className="block py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">{c.so_ky_hieu}</span>
                      <span className="text-xs tabular-nums text-slate-500">Số đến {c.so_den}/{c.nam}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-700">{c.trich_yeu}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                      <NhanCvd tt={c.trang_thai} /><NhanDoKhan v={c.do_khan} />{c.qua_han && <NhanQuaHan />}
                      <span>Hạn {ngayVN(c.han_xu_ly)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <PhanTrang trang={trang} soDong={20} tong={q.data.tong} doiTrang={(t) => datLoc({ trang: String(t) })} />
          </>
        )}
      </Card>
      {moForm && <CongVanDenForm dong={() => setMoForm(false)} xong={(id) => { setMoForm(false); nav(`/cong-van-den/${id}`); }} />}
    </div>
  );
}
