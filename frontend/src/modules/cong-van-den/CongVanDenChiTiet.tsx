import { DO_UU_TIEN, NHAN_DO_KHAN, NHAN_DO_UU_TIEN, NHAN_LOAI_VAN_BAN, phanCongSchema, type CongVanDen, type LichSu, type TepDinhKem } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { loiTruong, useThaoTac } from '../../components/hooks';
import { ChonNguoi, ChonNhieuNguoi, DanhSachTep, DongThongTin, LichSuXuLy, NhanCongViec, NhanCvd, NhanDoKhan, NhanQuaHan, tenNguoi } from '../../components/nghiep-vu';
import { Modal, usePhanHoi } from '../../components/phan-hoi';
import { Button, Card, DangTai, Field, Input, LoiKhung, Select, Textarea, TieuDeTrang, ngayGioVN, ngayVN } from '../../components/ui';
import { api } from '../../services/api';
import { CongVanDenForm } from './CongVanDenForm';

interface ChiTiet {
  cong_van_den: CongVanDen;
  quyen: { sua: boolean; phan_cong: boolean; luu_tham_khao: boolean; dinh_kem: boolean };
  tep: TepDinhKem[];
  lich_su: LichSu[];
}

export default function CongVanDenChiTiet() {
  const id = Number(useParams().id);
  const khoa = ['cong-van-den', 'ct', id];
  const q = useQuery({ queryKey: khoa, queryFn: () => api<ChiTiet>(`/cong-van-den/${id}`) });
  const { xacNhan } = usePhanHoi();
  const [hop, setHop] = useState<null | 'sua' | 'phan_cong'>(null);
  const luuTk = useThaoTac((y_kien?: string) => api(`/cong-van-den/${id}/luu-tham-khao`, { method: 'POST', body: { y_kien } }), {
    thanhCong: 'Đã lưu tham khảo',
    lamMoi: [['cong-van-den']],
  });

  if (q.isLoading) return <DangTai />;
  if (q.isError || !q.data) return <LoiKhung loi={q.error} thuLai={() => q.refetch()} />;
  const { cong_van_den: c, quyen } = q.data;

  return (
    <div>
      <TieuDeTrang
        quayLai={<Link to="/cong-van-den" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="size-4" /> Công văn đến</Link>}
        tieuDe={`${c.so_ky_hieu}`}
        moTa={<span className="flex flex-wrap items-center gap-2">Số đến {c.so_den}/{c.nam} <NhanCvd tt={c.trang_thai} /><NhanDoKhan v={c.do_khan} />{c.qua_han && <NhanQuaHan />}</span>}
        hanhDong={
          <>
            {quyen.phan_cong && <Button onClick={() => setHop('phan_cong')}>{c.cong_viec ? 'Phân công lại' : 'Phân công xử lý'}</Button>}
            {quyen.sua && <Button bienThe="phu" onClick={() => setHop('sua')}>Sửa thông tin</Button>}
            {quyen.luu_tham_khao && (
              <Button
                bienThe="phu"
                dangXuLy={luuTk.isPending}
                onClick={async () => {
                  const r = await xacNhan({ tieuDe: 'Lưu tham khảo?', noiDung: 'Công văn không cần xử lý sẽ được lưu để tham khảo. Sau khi lưu không phân công được nữa.', nutDongY: 'Lưu tham khảo' });
                  if (r.dongY) luuTk.mutate(undefined);
                }}
              >
                Lưu tham khảo
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card tieuDe="Thông tin công văn">
            <dl>
              <DongThongTin nhan="Trích yếu">{c.trich_yeu}</DongThongTin>
              <DongThongTin nhan="Cơ quan ban hành">{c.co_quan_ban_hanh}</DongThongTin>
              <DongThongTin nhan="Loại văn bản">{NHAN_LOAI_VAN_BAN[c.loai_van_ban]}</DongThongTin>
              <DongThongTin nhan="Ngày văn bản">{ngayVN(c.ngay_van_ban)}</DongThongTin>
              <DongThongTin nhan="Ngày nhận">{ngayVN(c.ngay_nhan)}</DongThongTin>
              <DongThongTin nhan="Hạn xử lý">{ngayVN(c.han_xu_ly)}</DongThongTin>
              <DongThongTin nhan="Độ khẩn">{NHAN_DO_KHAN[c.do_khan]}</DongThongTin>
              <DongThongTin nhan="Người tiếp nhận">{tenNguoi(c.nguoi_tiep_nhan)} · {ngayGioVN(c.tao_luc)}</DongThongTin>
              {c.ghi_chu && <DongThongTin nhan="Ghi chú"><span className="whitespace-pre-line">{c.ghi_chu}</span></DongThongTin>}
            </dl>
          </Card>
          <Card tieuDe="Xử lý">
            {c.cong_viec ? (
              <Link to={`/cong-viec/${c.cong_viec.id}`} className="block rounded-lg border border-slate-200 p-3 hover:border-brand-600">
                <div className="flex flex-wrap items-center gap-2"><NhanCongViec tt={c.cong_viec.trang_thai} />{c.cong_viec.qua_han && <NhanQuaHan />}<span className="text-sm text-slate-500">Hạn {ngayVN(c.cong_viec.han_hoan_thanh)} · {c.cong_viec.tien_do}%</span></div>
                <p className="mt-2 text-sm">Phụ trách: <strong>{tenNguoi(c.cong_viec.nguoi_phu_trach)}</strong>{c.cong_viec.nguoi_phoi_hop.length > 0 && <> · Phối hợp: {c.cong_viec.nguoi_phoi_hop.map((n) => n.ho_ten).join(', ')}</>}</p>
                <p className="mt-1 text-sm text-brand-700">Xem công việc →</p>
              </Link>
            ) : (
              <p className="text-sm text-slate-500">{c.trang_thai === 'luu_tham_khao' ? 'Công văn lưu tham khảo, không cần xử lý.' : 'Chưa phân công xử lý.'}</p>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card tieuDe="Tệp đính kèm"><DanhSachTep doiTuong="cong_van_den" id={c.id} tep={q.data.tep} choPhepSua={quyen.dinh_kem} khoaTaiLai={khoa} /></Card>
          <Card tieuDe="Lịch sử"><LichSuXuLy ds={q.data.lich_su} /></Card>
        </div>
      </div>
      {hop === 'sua' && <CongVanDenForm cu={c} dong={() => setHop(null)} xong={() => setHop(null)} />}
      {hop === 'phan_cong' && <PhanCongModal cvd={c} dong={() => setHop(null)} />}
    </div>
  );
}

function PhanCongModal({ cvd, dong }: { cvd: CongVanDen; dong: () => void }) {
  const [f, setF] = useState({ nguoi_phu_trach_id: '' as number | '', nguoi_phoi_hop_ids: [] as number[], han_hoan_thanh: cvd.han_xu_ly ?? '', do_uu_tien: cvd.do_khan === 'thuong' ? 'trung_binh' : 'cao', y_kien_chi_dao: '' });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const pc = useThaoTac((body: unknown) => api(`/cong-van-den/${cvd.id}/phan-cong`, { method: 'POST', body }), {
    thanhCong: 'Đã phân công xử lý',
    lamMoi: [['cong-van-den'], ['cong-viec']],
    sau: dong,
  });
  const gui = () => {
    const kq = phanCongSchema.safeParse({ ...f, nguoi_phu_trach_id: f.nguoi_phu_trach_id || undefined });
    if (!kq.success) return setLoi(loiTruong(kq.error));
    setLoi({});
    pc.mutate(kq.data);
  };
  return (
    <Modal mo tieuDe="Phân công xử lý" dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={pc.isPending} onClick={gui}>Phân công</Button></>}>
      <div className="space-y-4">
        <p className="rounded-lg bg-slate-50 p-3 text-sm">{cvd.so_ky_hieu}: {cvd.trich_yeu}</p>
        <Field nhan="Người phụ trách" batBuoc loi={loi.nguoi_phu_trach_id ? 'Vui lòng chọn người phụ trách' : undefined}>
          {(id, a) => <ChonNguoi id={id} aria={a} value={f.nguoi_phu_trach_id} onChange={(v) => setF({ ...f, nguoi_phu_trach_id: v, nguoi_phoi_hop_ids: f.nguoi_phoi_hop_ids.filter((x) => x !== v) })} />}
        </Field>
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700">Người phối hợp</p>
          <ChonNhieuNguoi value={f.nguoi_phoi_hop_ids} onChange={(v) => setF({ ...f, nguoi_phoi_hop_ids: v })} boQua={f.nguoi_phu_trach_id ? [f.nguoi_phu_trach_id] : []} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field nhan="Hạn hoàn thành" loi={loi.han_hoan_thanh}>{(id, a) => <Input id={id} {...a} type="date" value={f.han_hoan_thanh} onChange={(e) => setF({ ...f, han_hoan_thanh: e.target.value })} />}</Field>
          <Field nhan="Độ ưu tiên">{(id) => <Select id={id} value={f.do_uu_tien} onChange={(e) => setF({ ...f, do_uu_tien: e.target.value })}>{DO_UU_TIEN.map((d) => <option key={d} value={d}>{NHAN_DO_UU_TIEN[d]}</option>)}</Select>}</Field>
        </div>
        <Field nhan="Ý kiến chỉ đạo" loi={loi.y_kien_chi_dao}>{(id, a) => <Textarea id={id} {...a} rows={3} value={f.y_kien_chi_dao} onChange={(e) => setF({ ...f, y_kien_chi_dao: e.target.value })} />}</Field>
      </div>
    </Modal>
  );
}
