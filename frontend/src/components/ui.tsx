/** Thành phần giao diện dùng chung (Design System). Trang nghiệp vụ không tự tạo nút/ô nhập riêng. */
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { useId } from 'react';

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

type BienThe = 'chinh' | 'phu' | 'nguy_hiem' | 'nhat';
const BIEN_THE: Record<BienThe, string> = {
  chinh: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-700/50',
  phu: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  nguy_hiem: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/50',
  nhat: 'text-slate-700 hover:bg-slate-100 disabled:text-slate-400',
};

export function Button({
  bienThe = 'chinh',
  dangXuLy,
  icon,
  className,
  children,
  disabled,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { bienThe?: BienThe; dangXuLy?: boolean; icon?: ReactNode }) {
  return (
    <button
      type="button"
      {...p}
      disabled={disabled || dangXuLy}
      aria-busy={dangXuLy || undefined}
      className={cx(
        'cham inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed',
        BIEN_THE[bienThe],
        className,
      )}
    >
      {dangXuLy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function Field({ nhan, loi, batBuoc, goiY, children, id }: { nhan: string; loi?: string; batBuoc?: boolean; goiY?: string; children: (id: string, aria: Record<string, string | boolean | undefined>) => ReactNode; id?: string }) {
  const tuSinh = useId();
  const fid = id ?? tuSinh;
  return (
    <div className="space-y-1">
      <label htmlFor={fid} className="block text-sm font-medium text-slate-700">
        {nhan}
        {batBuoc && <span className="text-red-600"> *</span>}
      </label>
      {children(fid, { 'aria-invalid': !!loi || undefined, 'aria-describedby': loi ? `${fid}-loi` : goiY ? `${fid}-goiy` : undefined })}
      {loi ? (
        <p id={`${fid}-loi`} className="text-sm text-red-600">
          {loi}
        </p>
      ) : goiY ? (
        <p id={`${fid}-goiy`} className="text-xs text-slate-500">
          {goiY}
        </p>
      ) : null}
    </div>
  );
}

const oNhap =
  'cham block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100 aria-[invalid=true]:border-red-500 disabled:bg-slate-100';

export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(oNhap, className)} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={4} {...p} className={cx(oNhap, className)} />
);
export const Select = ({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={cx(oNhap, className)}>
    {children}
  </select>
);

export function Card({ children, className, tieuDe, hanhDong }: { children: ReactNode; className?: string; tieuDe?: ReactNode; hanhDong?: ReactNode }) {
  return (
    <section className={cx('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      {(tieuDe || hanhDong) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="text-base font-semibold text-slate-800">{tieuDe}</h2>
          {hanhDong}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export type MauNhan = 'xam' | 'xanh' | 'vang' | 'do' | 'xanh_la' | 'tim';
const MAU: Record<MauNhan, string> = {
  xam: 'bg-slate-100 text-slate-700 ring-slate-200',
  xanh: 'bg-blue-50 text-blue-800 ring-blue-200',
  vang: 'bg-amber-50 text-amber-800 ring-amber-200',
  do: 'bg-red-50 text-red-700 ring-red-200',
  xanh_la: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  tim: 'bg-violet-50 text-violet-800 ring-violet-200',
};
export const Badge = ({ mau = 'xam', children }: { mau?: MauNhan; children: ReactNode }) => (
  <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', MAU[mau])}>{children}</span>
);

export const DangTai = ({ chu = 'Đang tải…' }: { chu?: string }) => (
  <div role="status" className="flex items-center justify-center gap-2 py-10 text-slate-500">
    <Loader2 className="size-5 animate-spin" aria-hidden /> {chu}
  </div>
);

export const Trong = ({ tieuDe, moTa, hanhDong }: { tieuDe: string; moTa?: string; hanhDong?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 py-10 text-center">
    <p className="font-medium text-slate-700">{tieuDe}</p>
    {moTa && <p className="max-w-md text-sm text-slate-500">{moTa}</p>}
    {hanhDong}
  </div>
);

export const LoiKhung = ({ loi, thuLai }: { loi: unknown; thuLai?: () => void }) => (
  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
    <p>{loi instanceof Error ? loi.message : 'Không tải được dữ liệu'}</p>
    {thuLai && (
      <Button bienThe="phu" className="mt-3" onClick={thuLai}>
        Thử lại
      </Button>
    )}
  </div>
);

export function PhanTrang({ trang, soDong, tong, doiTrang }: { trang: number; soDong: number; tong: number; doiTrang: (t: number) => void }) {
  const soTrang = Math.max(1, Math.ceil(tong / soDong));
  if (tong <= soDong) return tong ? <p className="mt-3 text-sm text-slate-500">{tong} bản ghi</p> : null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-2 text-sm" aria-label="Phân trang">
      <span className="text-slate-500">
        Trang {trang}/{soTrang} · {tong} bản ghi
      </span>
      <div className="flex gap-2">
        <Button bienThe="phu" disabled={trang <= 1} onClick={() => doiTrang(trang - 1)}>
          Trước
        </Button>
        <Button bienThe="phu" disabled={trang >= soTrang} onClick={() => doiTrang(trang + 1)}>
          Sau
        </Button>
      </div>
    </nav>
  );
}

export function TieuDeTrang({ tieuDe, moTa, hanhDong, quayLai }: { tieuDe: ReactNode; moTa?: ReactNode; hanhDong?: ReactNode; quayLai?: ReactNode }) {
  return (
    <div className="mb-4 space-y-2">
      {quayLai}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{tieuDe}</h1>
          {moTa && <p className="mt-1 text-sm text-slate-500">{moTa}</p>}
        </div>
        {hanhDong && <div className="flex flex-wrap gap-2">{hanhDong}</div>}
      </div>
    </div>
  );
}

export const ngayVN = (d: string | null | undefined) => {
  if (!d) return '—';
  const [y, m, n] = d.slice(0, 10).split('-');
  return `${n}/${m}/${y}`;
};
export const ngayGioVN = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(d)) : '—';
