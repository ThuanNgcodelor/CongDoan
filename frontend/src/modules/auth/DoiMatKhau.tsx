import { doiMatKhauSchema, type PhienDangNhap } from '@cfc/shared';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../app/auth';
import { usePhanHoi } from '../../components/phan-hoi';
import { Button, Card, Field, Input, TieuDeTrang } from '../../components/ui';
import { LoiApi, api } from '../../services/api';

export default function DoiMatKhau() {
  const { nguoiDung, datNguoiDung, dangXuat } = useAuth();
  const { bao } = usePhanHoi();
  const nav = useNavigate();
  const [f, setF] = useState({ cu: '', moi: '', lai: '' });
  const [loi, setLoi] = useState<Record<string, string | undefined>>({});
  const [dang, setDang] = useState(false);
  const batBuoc = nguoiDung?.phai_doi_mat_khau;

  const gui = async (e: FormEvent) => {
    e.preventDefault();
    const kq = doiMatKhauSchema.safeParse({ mat_khau_cu: f.cu, mat_khau_moi: f.moi });
    const l: Record<string, string | undefined> = {};
    if (!kq.success) {
      const fe = kq.error.flatten().fieldErrors;
      l.cu = fe.mat_khau_cu?.[0];
      l.moi = fe.mat_khau_moi?.[0];
    }
    if (f.moi !== f.lai) l.lai = 'Mật khẩu nhập lại không khớp';
    if (Object.values(l).some(Boolean) || !kq.success) return setLoi(l);
    setDang(true);
    setLoi({});
    try {
      const r = await api<{ nguoi_dung: PhienDangNhap }>('/auth/doi-mat-khau', { method: 'POST', body: kq.data });
      datNguoiDung(r.nguoi_dung);
      bao('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất');
      nav('/', { replace: true });
    } catch (err) {
      if (err instanceof LoiApi && err.truong?.mat_khau_cu) setLoi({ cu: err.truong.mat_khau_cu });
      else setLoi({ chung: err instanceof Error ? err.message : 'Không đổi được mật khẩu' });
    } finally {
      setDang(false);
    }
  };

  const noiDung = (
    <form onSubmit={gui} noValidate className="space-y-4">
      {batBuoc && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Bạn đang dùng mật khẩu tạm. Vui lòng đặt mật khẩu mới trước khi sử dụng hệ thống.</p>}
      {loi.chung && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{loi.chung}</p>}
      <Field nhan="Mật khẩu hiện tại" loi={loi.cu} batBuoc>
        {(id, aria) => <Input id={id} {...aria} type="password" autoComplete="current-password" value={f.cu} onChange={(e) => setF({ ...f, cu: e.target.value })} />}
      </Field>
      <Field nhan="Mật khẩu mới" loi={loi.moi} batBuoc goiY="Tối thiểu 10 ký tự, có cả chữ và số">
        {(id, aria) => <Input id={id} {...aria} type="password" autoComplete="new-password" value={f.moi} onChange={(e) => setF({ ...f, moi: e.target.value })} />}
      </Field>
      <Field nhan="Nhập lại mật khẩu mới" loi={loi.lai} batBuoc>
        {(id, aria) => <Input id={id} {...aria} type="password" autoComplete="new-password" value={f.lai} onChange={(e) => setF({ ...f, lai: e.target.value })} />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" dangXuLy={dang}>Đổi mật khẩu</Button>
        {batBuoc ? (
          <Button bienThe="phu" onClick={async () => { await dangXuat(); nav('/dang-nhap', { replace: true }); }}>Đăng xuất</Button>
        ) : (
          <Button bienThe="phu" onClick={() => nav(-1)}>Hủy</Button>
        )}
      </div>
    </form>
  );

  return batBuoc ? (
    <div className="grid min-h-dvh place-items-center bg-slate-50 px-4">
      <div className="w-full max-w-md">
        <h1 className="mb-4 text-xl font-semibold">Đặt mật khẩu mới</h1>
        <Card>{noiDung}</Card>
      </div>
    </div>
  ) : (
    <div className="max-w-md">
      <TieuDeTrang tieuDe="Đổi mật khẩu" />
      <Card>{noiDung}</Card>
    </div>
  );
}
