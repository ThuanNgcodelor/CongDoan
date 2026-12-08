import { NHAN_DO_UU_TIEN, type CongViec, type LichSu, type NguoiDungTomTat, type TepDinhKem } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useThaoTac } from '../../components/hooks';
import { DanhSachTep, DongThongTin, LichSuXuLy, NhanCongViec, NhanQuaHan, tenNguoi } from '../../components/nghiep-vu';
import { Modal, usePhanHoi } from '../../components/phan-hoi';
import { Button, Card, DangTai, Field, Input, LoiKhung, Textarea, TieuDeTrang, ngayGioVN, ngayVN } from '../../components/ui';
import { api } from '../../services/api';

interface ChiTiet {
  cong_viec: CongViec;
  quyen: Record<'bat_dau' | 'cap_nhat_tien_do' | 'trinh' | 'duyet' | 'doi_han' | 'huy' | 'binh_luan' | 'dinh_kem', boolean>;
  tep: TepDinhKem[];
  lich_su: LichSu[];
  binh_luan: Array<{ id: number; noi_dung: string; tao_luc: string; nguoi: NguoiDungTomTat | null }>;
}

export default function CongViecChiTiet() {
  const id = Number(useParams().id);
  const khoa = ['cong-viec', 'ct', id];
  const q = useQuery({ queryKey: khoa, queryFn: () => api<ChiTiet>(`/cong-viec/${id}`) });
  const { xacNhan } = usePhanHoi();
  const [hop, setHop] = useState<null | 'tien_do' | 'trinh' | 'doi_han'>(null);
  const [binhLuan, setBinhLuan] = useState('');

  const tt = useThaoTac(
    ({ ten, body }: { ten: string; body?: unknown }) => api(`/cong-viec/${id}/${ten}`, { method: 'POST', body }),
    { thanhCong: 'Đã cập nhật', lamMoi: [['cong-viec'], ['cong-van-den']], sau: () => setHop(null) },
  );
  const gui = useThaoTac((noi_dung: string) => api(`/cong-viec/${id}/binh-luan`, { method: 'POST', body: { noi_dung } }), {
    lamMoi: [khoa],
    sau: () => setBinhLuan(''),
  });

  if (q.isLoading) return <DangTai />;
  if (q.isError || !q.data) return <LoiKhung loi={q.error} thuLai={() => q.refetch()} />;
  const { cong_viec: c, quyen } = q.data;

  const duyet = async () => {
    const r = await xacNhan({ tieuDe: 'Duyệt kết quả công việc?', noiDung: c.tieu_de, nutDongY: 'Duyệt', canLyDo: false });
    if (r.dongY) tt.mutate({ ten: 'duyet', body: {} });
  };
  const traLai = async () => {
    const r = await xacNhan({ tieuDe: 'Trả lại công việc', noiDung: 'Người phụ trách sẽ nhận được lý do để bổ sung.', nutDongY: 'Trả lại', nguyHiem: true, canLyDo: true, nhanLyDo: 'Lý do trả lại' });
    if (r.dongY) tt.mutate({ ten: 'tra-lai', body: { ly_do: r.lyDo } });
  };
  const huy = async () => {
    const r = await xacNhan({ tieuDe: 'Hủy công việc?', noiDung: 'Công việc bị hủy sẽ không thể mở lại.', nutDongY: 'Hủy công việc', nguyHiem: true, canLyDo: true, nhanLyDo: 'Lý do hủy' });
    if (r.dongY) tt.mutate({ ten: 'huy', body: { ly_do: r.lyDo } });
  };

  return (
    <div>
      <TieuDeTrang
        quayLai={<Link to="/cong-viec" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="size-4" /> Công việc</Link>}
        tieuDe={c.tieu_de}
        moTa={<span className="flex flex-wrap items-center gap-2"><NhanCongViec tt={c.trang_thai} />{c.qua_han && <NhanQuaHan />}</span>}
        hanhDong={
          <>
            {quyen.bat_dau && <Button dangXuLy={tt.isPending} onClick={() => tt.mutate({ ten: 'bat-dau' })}>Bắt đầu xử lý</Button>}
            {quyen.cap_nhat_tien_do && <Button bienThe="phu" onClick={() => setHop('tien_do')}>Cập nhật tiến độ</Button>}
            {quyen.trinh && <Button onClick={() => setHop('trinh')}>Trình duyệt</Button>}
            {quyen.duyet && <Button onClick={duyet}>Duyệt</Button>}
            {quyen.duyet && <Button bienThe="nguy_hiem" onClick={traLai}>Trả lại</Button>}
            {quyen.doi_han && <Button bienThe="phu" onClick={() => setHop('doi_han')}>Đổi hạn</Button>}
            {quyen.huy && <Button bienThe="nhat" className="text-red-700" onClick={huy}>Hủy việc</Button>}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card tieuDe="Thông tin">
            <dl>
              <DongThongTin nhan="Người giao">{tenNguoi(c.nguoi_giao)}</DongThongTin>
              <DongThongTin nhan="Phụ trách">{tenNguoi(c.nguoi_phu_trach)}</DongThongTin>
              <DongThongTin nhan="Phối hợp">{c.nguoi_phoi_hop.length ? c.nguoi_phoi_hop.map((n) => n.ho_ten).join(', ') : '—'}</DongThongTin>
              <DongThongTin nhan="Hạn">{ngayVN(c.han_hoan_thanh)}</DongThongTin>
              <DongThongTin nhan="Ưu tiên">{NHAN_DO_UU_TIEN[c.do_uu_tien]}</DongThongTin>
              <DongThongTin nhan="Tiến độ">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-40 rounded-full bg-slate-100" role="progressbar" aria-valuenow={c.tien_do} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ">
                    <div className="h-2 rounded-full bg-brand-600" style={{ width: `${c.tien_do}%` }} />
                  </div>
                  {c.tien_do}%
                </div>
              </DongThongTin>
              {c.cong_van_den_id && <DongThongTin nhan="Công văn đến"><Link className="text-brand-700 hover:underline" to={`/cong-van-den/${c.cong_van_den_id}`}>{c.cong_van_den_so}</Link></DongThongTin>}
              {c.nguoi_duyet && <DongThongTin nhan="Người duyệt">{tenNguoi(c.nguoi_duyet)}</DongThongTin>}
            </dl>
            {c.mo_ta && <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{c.mo_ta}</p>}
            {c.ket_qua && (
              <div className="mt-3">
                <p className="text-sm font-medium text-slate-700">Kết quả xử lý</p>
                <p className="mt-1 whitespace-pre-line rounded-lg bg-emerald-50 p-3 text-sm">{c.ket_qua}</p>
              </div>
            )}
          </Card>
          <Card tieuDe="Trao đổi">
            {q.data.binh_luan.length === 0 && <p className="text-sm text-slate-500">Chưa có trao đổi</p>}
            <ul className="space-y-3">
              {q.data.binh_luan.map((b) => (
                <li key={b.id} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{tenNguoi(b.nguoi)} · {ngayGioVN(b.tao_luc)}</p>
                  <p className="mt-1 whitespace-pre-line text-sm">{b.noi_dung}</p>
                </li>
              ))}
            </ul>
            {quyen.binh_luan && (
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (binhLuan.trim()) gui.mutate(binhLuan.trim()); }}>
                <Input aria-label="Nội dung trao đổi" placeholder="Viết trao đổi…" value={binhLuan} maxLength={2000} onChange={(e) => setBinhLuan(e.target.value)} />
                <Button type="submit" dangXuLy={gui.isPending} disabled={!binhLuan.trim()}>Gửi</Button>
              </form>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card tieuDe="Tệp đính kèm"><DanhSachTep doiTuong="cong_viec" id={c.id} tep={q.data.tep} choPhepSua={quyen.dinh_kem} khoaTaiLai={khoa} /></Card>
          <Card tieuDe="Lịch sử xử lý"><LichSuXuLy ds={q.data.lich_su} /></Card>
        </div>
      </div>

      {hop === 'tien_do' && <TienDoModal hienTai={c.tien_do} dang={tt.isPending} dong={() => setHop(null)} gui={(body) => tt.mutate({ ten: 'tien-do', body })} />}
      {hop === 'trinh' && <TrinhModal dang={tt.isPending} dong={() => setHop(null)} gui={(body) => tt.mutate({ ten: 'trinh', body })} />}
      {hop === 'doi_han' && <DoiHanModal hienTai={c.han_hoan_thanh} dang={tt.isPending} dong={() => setHop(null)} gui={(body) => tt.mutate({ ten: 'doi-han', body })} />}
    </div>
  );
}

function TienDoModal({ hienTai, dang, dong, gui }: { hienTai: number; dang: boolean; dong: () => void; gui: (b: unknown) => void }) {
  const [v, setV] = useState(hienTai);
  const [ghiChu, setGhiChu] = useState('');
  return (
    <Modal mo tieuDe="Cập nhật tiến độ" dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={dang} onClick={() => gui({ tien_do: v, ghi_chu: ghiChu })}>Lưu</Button></>}>
      <div className="space-y-4">
        <Field nhan={`Tiến độ: ${v}%`}>{(id) => <input id={id} type="range" min={0} max={100} step={5} value={v} onChange={(e) => setV(Number(e.target.value))} className="w-full" />}</Field>
        <Field nhan="Ghi chú">{(id) => <Textarea id={id} rows={3} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />}</Field>
      </div>
    </Modal>
  );
}

function TrinhModal({ dang, dong, gui }: { dang: boolean; dong: () => void; gui: (b: unknown) => void }) {
  const [kq, setKq] = useState('');
  const [loi, setLoi] = useState<string>();
  return (
    <Modal
      mo
      tieuDe="Trình duyệt kết quả"
      dong={dong}
      chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={dang} onClick={() => (kq.trim() ? gui({ ket_qua: kq.trim() }) : setLoi('Vui lòng nhập kết quả xử lý'))}>Trình</Button></>}
    >
      <Field nhan="Kết quả xử lý" batBuoc loi={loi} goiY="Mô tả việc đã làm; đính kèm tệp ở mục Tệp đính kèm nếu có">
        {(id, a) => <Textarea id={id} {...a} rows={6} value={kq} onChange={(e) => setKq(e.target.value)} autoFocus />}
      </Field>
    </Modal>
  );
}

function DoiHanModal({ hienTai, dang, dong, gui }: { hienTai: string | null; dang: boolean; dong: () => void; gui: (b: unknown) => void }) {
  const [han, setHan] = useState(hienTai ?? '');
  const [lyDo, setLyDo] = useState('');
  const [loi, setLoi] = useState<string>();
  return (
    <Modal
      mo
      tieuDe="Đổi hạn hoàn thành"
      dong={dong}
      chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={dang} onClick={() => (lyDo.trim() ? gui({ han_hoan_thanh: han || null, ly_do: lyDo.trim() }) : setLoi('Vui lòng nhập lý do'))}>Lưu</Button></>}
    >
      <div className="space-y-4">
        <Field nhan="Hạn mới" goiY="Để trống nếu không đặt hạn">{(id) => <Input id={id} type="date" value={han} onChange={(e) => setHan(e.target.value)} />}</Field>
        <Field nhan="Lý do" batBuoc loi={loi}>{(id, a) => <Textarea id={id} {...a} rows={3} value={lyDo} onChange={(e) => setLyDo(e.target.value)} />}</Field>
      </div>
    </Modal>
  );
}
