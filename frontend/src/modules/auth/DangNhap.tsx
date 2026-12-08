import { dangNhapSchema, type PhienDangNhap } from '@cfc/shared';
import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../app/auth';
import { Button, Field, Input } from '../../components/ui';
import { LoiApi, api } from '../../services/api';

export default function DangNhap() {
  const { nguoiDung, datNguoiDung } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [ten, setTen] = useState('');
  const [mk, setMk] = useState('');
  const [hienMk, setHienMk] = useState(false);
  const [loi, setLoi] = useState<{ chung?: string; ten?: string; mk?: string }>({});
  const [dang, setDang] = useState(false);

  if (nguoiDung) return <Navigate to={nguoiDung.phai_doi_mat_khau ? '/doi-mat-khau' : '/'} replace />;

  const gui = async (e: FormEvent) => {
    e.preventDefault();
    const kq = dangNhapSchema.safeParse({ ten_dang_nhap: ten, mat_khau: mk });
    if (!kq.success) {
      const f = kq.error.flatten().fieldErrors;
      return setLoi({ ten: f.ten_dang_nhap?.[0], mk: f.mat_khau?.[0] });
    }
    setDang(true);
    setLoi({});
    try {
      const r = await api<{ nguoi_dung: PhienDangNhap }>('/auth/dang-nhap', { method: 'POST', body: kq.data });
      datNguoiDung(r.nguoi_dung);
      const den = (loc.state as { tu?: string } | null)?.tu;
      nav(r.nguoi_dung.phai_doi_mat_khau ? '/doi-mat-khau' : den && den.startsWith('/') ? den : '/', { replace: true });
    } catch (err) {
      setLoi({ chung: err instanceof LoiApi ? err.message : 'Không đăng nhập được' });
      setMk('');
    } finally {
      setDang(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand-50 to-white px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/icons/logo.png" alt="Logo Công đoàn" className="size-20" />
          <h1 className="mt-3 text-xl font-semibold text-slate-900">Công đoàn Công ty CFC</h1>
          <p className="text-sm text-slate-500">Đăng nhập để tiếp tục</p>
        </div>
        <form onSubmit={gui} noValidate className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {loi.chung && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {loi.chung}
            </p>
          )}
          <Field nhan="Tên đăng nhập" loi={loi.ten}>
            {(id, aria) => <Input id={id} {...aria} autoComplete="username" autoCapitalize="none" spellCheck={false} value={ten} onChange={(e) => setTen(e.target.value)} autoFocus />}
          </Field>
          <Field nhan="Mật khẩu" loi={loi.mk}>
            {(id, aria) => (
              <div className="relative">
                <Input id={id} {...aria} type={hienMk ? 'text' : 'password'} autoComplete="current-password" value={mk} onChange={(e) => setMk(e.target.value)} className="pr-11" />
                <button type="button" className="cham absolute inset-y-0 right-0 px-3 text-slate-500" aria-label={hienMk ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setHienMk((v) => !v)}>
                  {hienMk ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            )}
          </Field>
          <Button type="submit" className="w-full" dangXuLy={dang}>
            Đăng nhập
          </Button>
          <p className="text-center text-xs text-slate-500">Quên mật khẩu? Liên hệ quản trị hệ thống để được cấp lại.</p>
        </form>
      </div>
    </div>
  );
}
