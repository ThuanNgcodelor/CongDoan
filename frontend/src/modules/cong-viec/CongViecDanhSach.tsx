import { DO_UU_TIEN, NHAN_DO_UU_TIEN, NHAN_TRANG_THAI_CONG_VIEC, QUYEN, TRANG_THAI_CONG_VIEC, congViecTaoSchema, type CongViec, type DanhSach } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/auth';
import { loiTruong, useLocUrl, useThaoTac } from '../../components/hooks';
import { ChonNguoi, ChonNhieuNguoi, NhanCongViec, NhanQuaHan, NhanUuTien, tenNguoi } from '../../components/nghiep-vu';
import { Modal } from '../../components/phan-hoi';
import { Button, Card, DangTai, Field, Input, LoiKhung, PhanTrang, Select, Textarea, TieuDeTrang, Trong, cx, ngayVN } from '../../components/ui';
import { api } from '../../services/api';

const TAB = [
  { v: 'cua_toi', ten: 'Việc của tôi' },
  { v: 'toi_giao', ten: 'Tôi đã giao' },
  { v: 'cho_duyet', ten: 'Chờ duyệt', quyen: QUYEN.CV_DUYET },
  { v: 'tat_ca', ten: 'Tất cả', quyen: QUYEN.CV_XEM_TAT_CA },
] as const;

export default function CongViecDanhSach() {
  const { co } = useAuth();
  const [loc, datLoc] = useLocUrl({ pham_vi: 'cua_toi', trang_thai: '', han: '', tu_khoa: '', trang: '1' });
  const [tuKhoa, setTuKhoa] = useState(loc.tu_khoa);
  const [moGiao, setMoGiao] = useState(false);
  const trang = Number(loc.trang) || 1;
  const q = useQuery({
    queryKey: ['cong-viec', 'ds', loc],
    queryFn: () => api<DanhSach<CongViec>>('/cong-viec', { query: { ...loc, trang, so_dong: 20 } }),
  });

  return (
    <div>
      <TieuDeTrang
        tieuDe="Công việc"
        moTa="Theo dõi việc được giao, phối hợp và chờ duyệt"
        hanhDong={co(QUYEN.CV_GIAO_VIEC) && <Button icon={<Plus className="size-4" />} onClick={() => setMoGiao(true)}>Giao việc</Button>}
      />
      <div className="mb-3 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {TAB.filter((t) => !('quyen' in t) || co(t.quyen)).map((t) => (
          <button
            key={t.v}
            role="tab"
            aria-selected={loc.pham_vi === t.v}
            className={cx('cham whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium', loc.pham_vi === t.v ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:text-slate-800')}
            onClick={() => datLoc({ pham_vi: t.v })}
          >
            {t.ten}
          </button>
        ))}
      </div>
      <form
        className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          datLoc({ tu_khoa: tuKhoa.trim() });
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input aria-label="Tìm theo tiêu đề" placeholder="Tìm theo tiêu đề…" value={tuKhoa} onChange={(e) => setTuKhoa(e.target.value)} className="pl-9" />
        </div>
        <Select aria-label="Lọc trạng thái" value={loc.trang_thai} onChange={(e) => datLoc({ trang_thai: e.target.value })}>
          <option value="">Mọi trạng thái</option>
          {TRANG_THAI_CONG_VIEC.map((t) => <option key={t} value={t}>{NHAN_TRANG_THAI_CONG_VIEC[t]}</option>)}
        </Select>
        <Select aria-label="Lọc hạn" value={loc.han} onChange={(e) => datLoc({ han: e.target.value })}>
          <option value="">Mọi hạn</option>
          <option value="qua_han">Quá hạn</option>
          <option value="sap_han">Sắp đến hạn (3 ngày)</option>
        </Select>
      </form>
      <Card>
        {q.isLoading ? (
          <DangTai />
        ) : q.isError ? (
          <LoiKhung loi={q.error} thuLai={() => q.refetch()} />
        ) : !q.data?.du_lieu.length ? (
          <Trong tieuDe="Không có công việc phù hợp" moTa={loc.pham_vi === 'cua_toi' ? 'Bạn chưa có việc nào được giao.' : undefined} />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {q.data.du_lieu.map((c) => (
                <li key={c.id}>
                  <Link to={`/cong-viec/${c.id}`} className="flex flex-col gap-1 px-1 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{c.tieu_de}</p>
                      <p className="text-sm text-slate-500">
                        Phụ trách: {tenNguoi(c.nguoi_phu_trach)} · Giao: {tenNguoi(c.nguoi_giao)}
                        {c.cong_van_den_so && <> · CV đến {c.cong_van_den_so}</>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <NhanUuTien v={c.do_uu_tien} />
                      {c.qua_han && <NhanQuaHan />}
                      <NhanCongViec tt={c.trang_thai} />
                      <span className={cx('inline-flex items-center gap-1 tabular-nums', c.qua_han ? 'text-red-700' : 'text-slate-600')}>
                        <CalendarClock className="size-4" aria-hidden />
                        <span className="sr-only">Hạn:</span>
                        {ngayVN(c.han_hoan_thanh)}
                      </span>
                      <span className="w-12 text-right tabular-nums text-slate-500" aria-label={`Tiến độ ${c.tien_do}%`}>{c.tien_do}%</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <PhanTrang trang={trang} soDong={20} tong={q.data.tong} doiTrang={(t) => datLoc({ trang: String(t) })} />
          </>
        )}
      </Card>
      {moGiao && <GiaoViecModal dong={() => setMoGiao(false)} />}
    </div>
  );
}

function GiaoViecModal({ dong }: { dong: () => void }) {
  const nav = useNavigate();
  const [f, setF] = useState({ tieu_de: '', mo_ta: '', nguoi_phu_trach_id: '' as number | '', nguoi_phoi_hop_ids: [] as number[], han_hoan_thanh: '', do_uu_tien: 'trung_binh' });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const tao = useThaoTac((body: unknown) => api<{ id: number }>('/cong-viec', { method: 'POST', body }), {
    thanhCong: 'Đã giao việc',
    lamMoi: [['cong-viec']],
    sau: (r) => {
      dong();
      nav(`/cong-viec/${r.id}`);
    },
  });
  const gui = () => {
    const kq = congViecTaoSchema.safeParse({ ...f, nguoi_phu_trach_id: f.nguoi_phu_trach_id || undefined });
    if (!kq.success) return setLoi(loiTruong(kq.error));
    setLoi({});
    tao.mutate(kq.data);
  };
  return (
    <Modal mo tieuDe="Giao việc" dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={tao.isPending} onClick={gui}>Giao việc</Button></>}>
      <div className="space-y-4">
        <Field nhan="Tiêu đề" batBuoc loi={loi.tieu_de}>{(id, a) => <Input id={id} {...a} value={f.tieu_de} maxLength={300} onChange={(e) => setF({ ...f, tieu_de: e.target.value })} autoFocus />}</Field>
        <Field nhan="Mô tả / yêu cầu" loi={loi.mo_ta}>{(id, a) => <Textarea id={id} {...a} value={f.mo_ta} onChange={(e) => setF({ ...f, mo_ta: e.target.value })} />}</Field>
        <Field nhan="Người phụ trách" batBuoc loi={loi.nguoi_phu_trach_id ? 'Vui lòng chọn người phụ trách' : undefined}>
          {(id, a) => <ChonNguoi id={id} aria={a} value={f.nguoi_phu_trach_id} onChange={(v) => setF({ ...f, nguoi_phu_trach_id: v, nguoi_phoi_hop_ids: f.nguoi_phoi_hop_ids.filter((x) => x !== v) })} />}
        </Field>
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700">Người phối hợp</p>
          <ChonNhieuNguoi value={f.nguoi_phoi_hop_ids} onChange={(v) => setF({ ...f, nguoi_phoi_hop_ids: v })} boQua={f.nguoi_phu_trach_id ? [f.nguoi_phu_trach_id] : []} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field nhan="Hạn hoàn thành" loi={loi.han_hoan_thanh}>{(id, a) => <Input id={id} {...a} type="date" value={f.han_hoan_thanh} onChange={(e) => setF({ ...f, han_hoan_thanh: e.target.value })} />}</Field>
          <Field nhan="Độ ưu tiên">
            {(id) => (
              <Select id={id} value={f.do_uu_tien} onChange={(e) => setF({ ...f, do_uu_tien: e.target.value })}>
                {DO_UU_TIEN.map((d) => <option key={d} value={d}>{NHAN_DO_UU_TIEN[d]}</option>)}
              </Select>
            )}
          </Field>
        </div>
      </div>
    </Modal>
  );
}
