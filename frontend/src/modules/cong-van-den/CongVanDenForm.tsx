import { DO_KHAN, LOAI_VAN_BAN, NHAN_DO_KHAN, NHAN_LOAI_VAN_BAN, congVanDenSchema, homNayVN, type CongVanDen } from '@cfc/shared';
import { useState } from 'react';
import { loiTruong, useThaoTac } from '../../components/hooks';
import { Modal } from '../../components/phan-hoi';
import { Button, Field, Input, Select, Textarea } from '../../components/ui';
import { api } from '../../services/api';

/** Tiếp nhận mới hoặc sửa thông tin công văn đến. */
export function CongVanDenForm({ cu, dong, xong }: { cu?: CongVanDen; dong: () => void; xong: (id: number) => void }) {
  const [f, setF] = useState({
    so_ky_hieu: cu?.so_ky_hieu ?? '',
    loai_van_ban: cu?.loai_van_ban ?? 'cong_van',
    ngay_van_ban: cu?.ngay_van_ban ?? '',
    ngay_nhan: cu?.ngay_nhan ?? homNayVN(),
    co_quan_ban_hanh: cu?.co_quan_ban_hanh ?? '',
    trich_yeu: cu?.trich_yeu ?? '',
    do_khan: cu?.do_khan ?? 'thuong',
    han_xu_ly: cu?.han_xu_ly ?? '',
    ghi_chu: cu?.ghi_chu ?? '',
  });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac(
    (body: unknown) =>
      cu ? api(`/cong-van-den/${cu.id}`, { method: 'PUT', body }).then(() => ({ id: cu.id, so_den: cu.so_den })) : api<{ id: number; so_den: number }>('/cong-van-den', { method: 'POST', body }),
    {
      thanhCong: (r) => (cu ? 'Đã lưu thay đổi' : `Đã tiếp nhận – số đến ${r.so_den}`),
      lamMoi: [['cong-van-den']],
      sau: (r) => xong(r.id),
    },
  );
  const gui = () => {
    const kq = congVanDenSchema.safeParse(f);
    if (!kq.success) return setLoi(loiTruong(kq.error));
    setLoi({});
    luu.mutate(kq.data);
  };
  const o = (k: keyof typeof f) => ({ value: f[k] ?? '', onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  return (
    <Modal
      mo
      rong
      tieuDe={cu ? `Sửa công văn đến số ${cu.so_den}/${cu.nam}` : 'Tiếp nhận công văn đến'}
      dong={dong}
      chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={gui}>{cu ? 'Lưu' : 'Tiếp nhận'}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field nhan="Số, ký hiệu" batBuoc loi={loi.so_ky_hieu}>{(id, a) => <Input id={id} {...a} {...o('so_ky_hieu')} maxLength={100} autoFocus placeholder="VD: 123/CĐ-TC" />}</Field>
        <Field nhan="Loại văn bản">
          {(id) => <Select id={id} {...o('loai_van_ban')}>{LOAI_VAN_BAN.map((l) => <option key={l} value={l}>{NHAN_LOAI_VAN_BAN[l]}</option>)}</Select>}
        </Field>
        <Field nhan="Cơ quan ban hành" batBuoc loi={loi.co_quan_ban_hanh}>{(id, a) => <Input id={id} {...a} {...o('co_quan_ban_hanh')} maxLength={255} />}</Field>
        <Field nhan="Ngày văn bản" loi={loi.ngay_van_ban}>{(id, a) => <Input id={id} {...a} type="date" {...o('ngay_van_ban')} />}</Field>
        <Field nhan="Ngày nhận" batBuoc loi={loi.ngay_nhan} goiY={cu ? 'Không đổi được năm (số đến cấp theo năm)' : 'Số đến tự cấp theo năm của ngày nhận'}>
          {(id, a) => <Input id={id} {...a} type="date" {...o('ngay_nhan')} />}
        </Field>
        <Field nhan="Hạn xử lý" loi={loi.han_xu_ly}>{(id, a) => <Input id={id} {...a} type="date" {...o('han_xu_ly')} />}</Field>
        <Field nhan="Độ khẩn">
          {(id) => <Select id={id} {...o('do_khan')}>{DO_KHAN.map((d) => <option key={d} value={d}>{NHAN_DO_KHAN[d]}</option>)}</Select>}
        </Field>
        <div className="sm:col-span-2">
          <Field nhan="Trích yếu" batBuoc loi={loi.trich_yeu}>{(id, a) => <Textarea id={id} {...a} rows={3} {...o('trich_yeu')} maxLength={1000} />}</Field>
        </div>
        <div className="sm:col-span-2">
          <Field nhan="Ghi chú" loi={loi.ghi_chu}>{(id, a) => <Textarea id={id} {...a} rows={2} {...o('ghi_chu')} />}</Field>
        </div>
      </div>
      {!cu && <p className="mt-3 text-xs text-slate-500">Sau khi tiếp nhận, đính kèm bản scan công văn ở trang chi tiết.</p>}
    </Modal>
  );
}
