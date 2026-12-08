import { homNayVN, phatHanhSchema, type CongVanDi, type LichSu, type NguoiDungTomTat, type TepDinhKem } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { loiTruong, useThaoTac } from '../../components/hooks';
import { DanhSachTep, DongThongTin, LichSuXuLy, NhanCvdi, tenNguoi } from '../../components/nghiep-vu';
import { Modal, usePhanHoi } from '../../components/phan-hoi';
import { Button, Card, DangTai, Field, Input, LoiKhung, TieuDeTrang, ngayGioVN, ngayVN } from '../../components/ui';
import { api } from '../../services/api';
import { CongVanDiForm } from './CongVanDiForm';

type Q = 'sua' | 'trinh' | 'duyet' | 'dieu_chinh' | 'phat_hanh' | 'huy' | 'dinh_kem';
interface ChiTiet {
  cong_van_di: CongVanDi;
  quyen: Record<Q, boolean>;
  tep: TepDinhKem[];
  phien_ban: Array<{ id: number; phien_ban: number; ly_do: string | null; tao_luc: string; nguoi: NguoiDungTomTat | null }>;
  lich_su: LichSu[];
}

export default function CongVanDiChiTiet() {
  const id = Number(useParams().id);
  const khoa = ['cong-van-di', 'ct', id];
  const q = useQuery({ queryKey: khoa, queryFn: () => api<ChiTiet>(`/cong-van-di/${id}`) });
  const { xacNhan } = usePhanHoi();
  const [hop, setHop] = useState<null | 'sua' | 'phat_hanh' | { pb: number }>(null);
  const tt = useThaoTac(({ ten, body }: { ten: string; body?: unknown }) => api(`/cong-van-di/${id}/${ten}`, { method: 'POST', body }), {
    thanhCong: 'Đã cập nhật',
    lamMoi: [['cong-van-di']],
    sau: () => setHop(null),
  });

  if (q.isLoading) return <DangTai />;
  if (q.isError || !q.data) return <LoiKhung loi={q.error} thuLai={() => q.refetch()} />;
  const { cong_van_di: c, quyen } = q.data;

  const hoi = async (ten: string, o: Parameters<typeof xacNhan>[0], truongLyDo?: 'ly_do' | 'y_kien') => {
    const r = await xacNhan(o);
    if (r.dongY) tt.mutate({ ten, body: truongLyDo ? { [truongLyDo]: r.lyDo } : {} });
  };

  return (
    <div>
      <TieuDeTrang
        quayLai={<Link to="/cong-van-di" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="size-4" /> Công văn đi</Link>}
        tieuDe={c.trich_yeu}
        moTa={<span className="flex flex-wrap items-center gap-2"><NhanCvdi tt={c.trang_thai} /> {c.loai_bao_cao.ten} · Phiên bản {c.phien_ban}</span>}
        hanhDong={
          <>
            {quyen.sua && <Button bienThe="phu" onClick={() => setHop('sua')}>Sửa</Button>}
            {quyen.trinh && <Button onClick={() => hoi('trinh', { tieuDe: 'Trình duyệt hồ sơ?', noiDung: 'Sau khi trình, hồ sơ được khóa sửa cho tới khi được duyệt hoặc trả lại. Một phiên bản sẽ được lưu.', nutDongY: 'Trình duyệt' })}>Trình duyệt</Button>}
            {quyen.duyet && <Button onClick={() => hoi('duyet', { tieuDe: 'Duyệt hồ sơ?', noiDung: `Duyệt phiên bản ${c.phien_ban}.`, nutDongY: 'Duyệt' })}>Duyệt</Button>}
            {quyen.duyet && <Button bienThe="nguy_hiem" onClick={() => hoi('tra-lai', { tieuDe: 'Trả lại hồ sơ', nutDongY: 'Trả lại', nguyHiem: true, canLyDo: true, nhanLyDo: 'Lý do trả lại' }, 'ly_do')}>Trả lại</Button>}
            {quyen.phat_hanh && <Button onClick={() => setHop('phat_hanh')}>Phát hành</Button>}
            {quyen.dieu_chinh && (
              <Button bienThe="phu" onClick={() => hoi('dieu-chinh', { tieuDe: 'Mở điều chỉnh hồ sơ đã duyệt?', noiDung: 'Hồ sơ sẽ quay về nháp và phải trình, duyệt lại. Bản đã duyệt vẫn được lưu trong lịch sử phiên bản.', nutDongY: 'Mở điều chỉnh', canLyDo: true, nhanLyDo: 'Lý do điều chỉnh' }, 'ly_do')}>
                Điều chỉnh
              </Button>
            )}
            {quyen.huy && <Button bienThe="nhat" className="text-red-700" onClick={() => hoi('huy', { tieuDe: 'Hủy hồ sơ?', nutDongY: 'Hủy hồ sơ', nguyHiem: true, canLyDo: true, nhanLyDo: 'Lý do hủy' }, 'ly_do')}>Hủy</Button>}
          </>
        }
      />
      {c.trang_thai === 'tra_lai' && c.ly_do_tra_lai && (
        <div role="alert" className="mb-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          <AlertTriangle className="size-5 shrink-0" /> <div><strong>Bị trả lại:</strong> {c.ly_do_tra_lai}</div>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card tieuDe="Thông tin hồ sơ">
            <dl>
              <DongThongTin nhan="Loại báo cáo">{c.loai_bao_cao.ten}</DongThongTin>
              <DongThongTin nhan="Năm / kỳ">{c.nam}{c.ky ? ` – ${c.ky}` : ''}</DongThongTin>
              <DongThongTin nhan="Nơi nhận">{c.noi_nhan}</DongThongTin>
              <DongThongTin nhan="Hạn gửi">{ngayVN(c.han_gui)}</DongThongTin>
              <DongThongTin nhan="Người lập">{tenNguoi(c.nguoi_lap)}</DongThongTin>
              {c.nguoi_duyet && <DongThongTin nhan="Người duyệt">{tenNguoi(c.nguoi_duyet)} · {ngayGioVN(c.duyet_luc)}</DongThongTin>}
              {c.so_ky_hieu && <DongThongTin nhan="Số, ký hiệu">{c.so_ky_hieu} · ngày {ngayVN(c.ngay_phat_hanh)}</DongThongTin>}
              {c.cong_van_den_id && <DongThongTin nhan="Trả lời CV đến"><Link className="text-brand-700 hover:underline" to={`/cong-van-den/${c.cong_van_den_id}`}>Xem công văn đến</Link></DongThongTin>}
            </dl>
            {c.noi_dung && <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{c.noi_dung}</p>}
          </Card>
          <Card tieuDe="Phiên bản đã trình">
            {q.data.phien_ban.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa trình lần nào</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {q.data.phien_ban.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>Phiên bản {p.phien_ban} · {tenNguoi(p.nguoi)} · {ngayGioVN(p.tao_luc)}{p.ly_do ? ` – ${p.ly_do}` : ''}</span>
                    <Button bienThe="nhat" onClick={() => setHop({ pb: p.phien_ban })}>Xem</Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card tieuDe="Tệp đính kèm"><DanhSachTep doiTuong="cong_van_di" id={c.id} tep={q.data.tep} choPhepSua={quyen.dinh_kem} khoaTaiLai={khoa} /></Card>
          <Card tieuDe="Lịch sử"><LichSuXuLy ds={q.data.lich_su} /></Card>
        </div>
      </div>
      {hop === 'sua' && <CongVanDiForm cu={c} dong={() => setHop(null)} xong={() => setHop(null)} />}
      {hop === 'phat_hanh' && <PhatHanhModal dang={tt.isPending} dong={() => setHop(null)} gui={(body) => tt.mutate({ ten: 'phat-hanh', body })} />}
      {hop && typeof hop === 'object' && <PhienBanModal id={id} pb={hop.pb} dong={() => setHop(null)} />}
    </div>
  );
}

function PhatHanhModal({ dang, dong, gui }: { dang: boolean; dong: () => void; gui: (b: unknown) => void }) {
  const [f, setF] = useState({ so_ky_hieu: '', ngay_phat_hanh: homNayVN() });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const xacNhanGui = () => {
    const kq = phatHanhSchema.safeParse(f);
    if (!kq.success) return setLoi(loiTruong(kq.error));
    gui(kq.data);
  };
  return (
    <Modal mo tieuDe="Phát hành văn bản" dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={dang} onClick={xacNhanGui}>Phát hành</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Nhập số, ký hiệu theo sổ văn bản đi. Hệ thống không tự sinh số; số không được trùng trong cùng năm phát hành.</p>
        <Field nhan="Số, ký hiệu" batBuoc loi={loi.so_ky_hieu}>{(id, a) => <Input id={id} {...a} value={f.so_ky_hieu} maxLength={100} onChange={(e) => setF({ ...f, so_ky_hieu: e.target.value })} autoFocus placeholder="VD: 15/BC-CĐ" />}</Field>
        <Field nhan="Ngày phát hành" batBuoc loi={loi.ngay_phat_hanh}>{(id, a) => <Input id={id} {...a} type="date" value={f.ngay_phat_hanh} onChange={(e) => setF({ ...f, ngay_phat_hanh: e.target.value })} />}</Field>
      </div>
    </Modal>
  );
}

function PhienBanModal({ id, pb, dong }: { id: number; pb: number; dong: () => void }) {
  const q = useQuery({ queryKey: ['cong-van-di', 'pb', id, pb], queryFn: () => api<{ du_lieu: Record<string, unknown>; ly_do: string | null; tao_luc: string }>(`/cong-van-di/${id}/phien-ban/${pb}`) });
  const d = q.data?.du_lieu as { trich_yeu?: string; noi_nhan?: string; noi_dung?: string | null; nam?: number; ky?: string | null; han_gui?: string | null; tep?: Array<{ id: number; ten_goc: string }> } | undefined;
  return (
    <Modal mo rong tieuDe={`Phiên bản ${pb}`} dong={dong}>
      {q.isLoading ? <DangTai /> : q.isError || !d ? <LoiKhung loi={q.error} /> : (
        <dl>
          <DongThongTin nhan="Thời điểm trình">{ngayGioVN(q.data!.tao_luc)}</DongThongTin>
          <DongThongTin nhan="Trích yếu">{d.trich_yeu}</DongThongTin>
          <DongThongTin nhan="Năm / kỳ">{d.nam}{d.ky ? ` – ${d.ky}` : ''}</DongThongTin>
          <DongThongTin nhan="Nơi nhận">{d.noi_nhan}</DongThongTin>
          <DongThongTin nhan="Hạn gửi">{ngayVN(d.han_gui)}</DongThongTin>
          <DongThongTin nhan="Tệp lúc trình">{d.tep?.length ? d.tep.map((t) => t.ten_goc).join(', ') : '—'}</DongThongTin>
          <DongThongTin nhan="Nội dung"><span className="whitespace-pre-line">{d.noi_dung || '—'}</span></DongThongTin>
        </dl>
      )}
    </Modal>
  );
}
