import { congVanDiSchema, type CongVanDi, type LoaiBaoCao } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { loiTruong, useThaoTac } from '../../components/hooks';
import { Modal } from '../../components/phan-hoi';
import { Button, Field, Input, Select, Textarea } from '../../components/ui';
import { api } from '../../services/api';

export function useLoaiBaoCao() {
  return useQuery({
    queryKey: ['loai-bao-cao'],
    queryFn: () => api<{ du_lieu: LoaiBaoCao[] }>('/cong-van-di/loai-bao-cao').then((r) => r.du_lieu),
    staleTime: 60_000,
  });
}

export function CongVanDiForm({ cu, loaiMacDinh, dong, xong }: { cu?: CongVanDi; loaiMacDinh?: number; dong: () => void; xong: (id: number) => void }) {
  const loai = useLoaiBaoCao();
  const [f, setF] = useState({
    loai_bao_cao_id: String(cu?.loai_bao_cao.id ?? loaiMacDinh ?? ''),
    nam: String(cu?.nam ?? new Date().getFullYear()),
    ky: cu?.ky ?? '',
    trich_yeu: cu?.trich_yeu ?? '',
    noi_nhan: cu?.noi_nhan ?? '',
    noi_dung: cu?.noi_dung ?? '',
    han_gui: cu?.han_gui ?? '',
  });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac(
    (body: unknown) => (cu ? api(`/cong-van-di/${cu.id}`, { method: 'PUT', body }).then(() => ({ id: cu.id })) : api<{ id: number }>('/cong-van-di', { method: 'POST', body })),
    { thanhCong: cu ? 'Đã lưu' : 'Đã tạo hồ sơ nháp', lamMoi: [['cong-van-di']], sau: (r) => xong(r.id) },
  );
  const gui = () => {
    const kq = congVanDiSchema.safeParse({
      ...f,
      loai_bao_cao_id: f.loai_bao_cao_id || undefined,
      cong_van_den_id: cu?.cong_van_den_id ?? null,
      cong_viec_id: cu?.cong_viec_id ?? null,
    });
    if (!kq.success) return setLoi(loiTruong(kq.error));
    setLoi({});
    luu.mutate(kq.data);
  };
  const o = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  return (
    <Modal mo rong tieuDe={cu ? 'Sửa hồ sơ' : 'Lập hồ sơ / báo cáo mới'} dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={gui}>Lưu nháp</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field nhan="Loại báo cáo" batBuoc loi={loi.loai_bao_cao_id ? 'Vui lòng chọn loại báo cáo' : undefined}>
          {(id, a) => (
            <Select id={id} {...a} {...o('loai_bao_cao_id')}>
              <option value="">— Chọn loại —</option>
              {(loai.data ?? []).filter((l) => l.dang_dung || String(l.id) === f.loai_bao_cao_id).map((l) => <option key={l.id} value={l.id}>{l.ten}</option>)}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field nhan="Năm" batBuoc loi={loi.nam}>{(id, a) => <Input id={id} {...a} type="number" inputMode="numeric" {...o('nam')} />}</Field>
          <Field nhan="Kỳ" loi={loi.ky}>{(id, a) => <Input id={id} {...a} {...o('ky')} placeholder="VD: Quý IV" maxLength={100} />}</Field>
        </div>
        <div className="sm:col-span-2">
          <Field nhan="Trích yếu" batBuoc loi={loi.trich_yeu}>{(id, a) => <Textarea id={id} {...a} rows={2} {...o('trich_yeu')} maxLength={1000} autoFocus />}</Field>
        </div>
        <Field nhan="Nơi nhận" batBuoc loi={loi.noi_nhan}>{(id, a) => <Input id={id} {...a} {...o('noi_nhan')} maxLength={500} />}</Field>
        <Field nhan="Hạn gửi" loi={loi.han_gui}>{(id, a) => <Input id={id} {...a} type="date" {...o('han_gui')} />}</Field>
        <div className="sm:col-span-2">
          <Field nhan="Nội dung / ghi chú" loi={loi.noi_dung} goiY="Đính kèm file báo cáo (Word/Excel/PDF) ở trang chi tiết">
            {(id, a) => <Textarea id={id} {...a} rows={6} {...o('noi_dung')} />}
          </Field>
        </div>
      </div>
    </Modal>
  );
}
