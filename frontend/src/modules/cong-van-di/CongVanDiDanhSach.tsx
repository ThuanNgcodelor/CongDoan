import { NHAN_TRANG_THAI_CVDI, QUYEN, TRANG_THAI_CVDI, type CongVanDi, type DanhSach } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/auth';
import { useLocUrl } from '../../components/hooks';
import { NhanCvdi, tenNguoi } from '../../components/nghiep-vu';
import { Button, Card, DangTai, Input, LoiKhung, PhanTrang, Select, TieuDeTrang, Trong, cx, ngayVN } from '../../components/ui';
import { api } from '../../services/api';
import { CongVanDiForm, useLoaiBaoCao } from './CongVanDiForm';

export default function CongVanDiDanhSach() {
  const { co } = useAuth();
  const nav = useNavigate();
  const [loc, datLoc] = useLocUrl({ loai_bao_cao_id: '', nam: '', trang_thai: '', cua_toi: '', tu_khoa: '', trang: '1' });
  const [tuKhoa, setTuKhoa] = useState(loc.tu_khoa);
  const [moForm, setMoForm] = useState(false);
  const loai = useLoaiBaoCao();
  const trang = Number(loc.trang) || 1;
  const q = useQuery({
    queryKey: ['cong-van-di', 'ds', loc],
    queryFn: () => api<DanhSach<CongVanDi>>('/cong-van-di', { query: { ...loc, trang, so_dong: 20 } }),
  });
  const namHienTai = new Date().getFullYear();

  return (
    <div>
      <TieuDeTrang
        tieuDe="Công văn đi – Báo cáo chuyên đề"
        moTa="Lập, trình duyệt và phát hành hồ sơ, báo cáo"
        hanhDong={co(QUYEN.CVDI_LAP) && <Button icon={<Plus className="size-4" />} onClick={() => setMoForm(true)}>Lập hồ sơ</Button>}
      />
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Lọc theo loại báo cáo">
        <button className={cx('cham whitespace-nowrap rounded-full border px-3 py-1.5 text-sm', !loc.loai_bao_cao_id ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600')} onClick={() => datLoc({ loai_bao_cao_id: '' })}>
          Tất cả loại
        </button>
        {(loai.data ?? []).filter((l) => l.dang_dung).map((l) => (
          <button
            key={l.id}
            className={cx('cham whitespace-nowrap rounded-full border px-3 py-1.5 text-sm', loc.loai_bao_cao_id === String(l.id) ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600')}
            onClick={() => datLoc({ loai_bao_cao_id: String(l.id) })}
          >
            {l.ten} <span className="text-slate-400">({l.so_ho_so ?? 0})</span>
          </button>
        ))}
      </div>
      <form className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]" onSubmit={(e) => { e.preventDefault(); datLoc({ tu_khoa: tuKhoa.trim() }); }}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input aria-label="Tìm hồ sơ" placeholder="Trích yếu, số ký hiệu, nơi nhận…" value={tuKhoa} onChange={(e) => setTuKhoa(e.target.value)} className="pl-9" />
        </div>
        <Select aria-label="Trạng thái" value={loc.trang_thai} onChange={(e) => datLoc({ trang_thai: e.target.value })}>
          <option value="">Mọi trạng thái</option>
          {TRANG_THAI_CVDI.map((t) => <option key={t} value={t}>{NHAN_TRANG_THAI_CVDI[t]}</option>)}
        </Select>
        <Select aria-label="Năm" value={loc.nam} onChange={(e) => datLoc({ nam: e.target.value })}>
          <option value="">Mọi năm</option>
          {[namHienTai + 1, namHienTai, namHienTai - 1, namHienTai - 2].map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
        <label className="cham flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={loc.cua_toi === '1'} onChange={(e) => datLoc({ cua_toi: e.target.checked ? '1' : '' })} /> Do tôi lập
        </label>
      </form>
      <Card>
        {q.isLoading ? (
          <DangTai />
        ) : q.isError ? (
          <LoiKhung loi={q.error} thuLai={() => q.refetch()} />
        ) : !q.data?.du_lieu.length ? (
          <Trong tieuDe="Chưa có hồ sơ phù hợp" />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {q.data.du_lieu.map((c) => (
                <li key={c.id}>
                  <Link to={`/cong-van-di/${c.id}`} className="flex flex-col gap-1 px-1 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{c.trich_yeu}</p>
                      <p className="text-sm text-slate-500">
                        {c.loai_bao_cao.ten} · {c.nam}{c.ky ? ` · ${c.ky}` : ''} · Lập: {tenNguoi(c.nguoi_lap)}
                        {c.so_ky_hieu && <> · Số {c.so_ky_hieu} ngày {ngayVN(c.ngay_phat_hanh)}</>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <NhanCvdi tt={c.trang_thai} />
                      {c.han_gui && <span className="tabular-nums text-slate-600">Hạn gửi {ngayVN(c.han_gui)}</span>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <PhanTrang trang={trang} soDong={20} tong={q.data.tong} doiTrang={(t) => datLoc({ trang: String(t) })} />
          </>
        )}
      </Card>
      {moForm && (
        <CongVanDiForm
          loaiMacDinh={loc.loai_bao_cao_id ? Number(loc.loai_bao_cao_id) : undefined}
          dong={() => setMoForm(false)}
          xong={(id) => { setMoForm(false); nav(`/cong-van-di/${id}`); }}
        />
      )}
    </div>
  );
}
