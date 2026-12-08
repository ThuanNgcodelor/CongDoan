/** Thành phần nghiệp vụ dùng chung: nhãn trạng thái, chọn người, tệp đính kèm, lịch sử xử lý. */
import {
  NHAN_DO_KHAN,
  NHAN_DO_UU_TIEN,
  NHAN_TRANG_THAI_CONG_VIEC,
  NHAN_TRANG_THAI_CVD,
  NHAN_TRANG_THAI_CVDI,
  type DoKhan,
  type DoUuTien,
  type LichSu,
  type LoaiDoiTuongTep,
  type NguoiDungTomTat,
  type TepDinhKem,
  type TrangThaiCongViec,
  type TrangThaiCvd,
  type TrangThaiCvdi,
} from '@cfc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, Paperclip, Trash2, Upload } from 'lucide-react';
import { useRef } from 'react';
import { api, taoUrl, thongDiepLoi } from '../services/api';
import { usePhanHoi } from './phan-hoi';
import { Badge, Button, Select, ngayGioVN, type MauNhan } from './ui';

const MAU_CV: Record<TrangThaiCongViec, MauNhan> = { moi_giao: 'xanh', dang_xu_ly: 'tim', cho_duyet: 'vang', tra_lai: 'do', hoan_thanh: 'xanh_la', huy: 'xam' };
const MAU_CVD: Record<TrangThaiCvd, MauNhan> = { tiep_nhan: 'xanh', dang_xu_ly: 'tim', cho_duyet: 'vang', hoan_thanh: 'xanh_la', luu_tham_khao: 'xam' };
const MAU_CVDI: Record<TrangThaiCvdi, MauNhan> = { nhap: 'xam', cho_duyet: 'vang', tra_lai: 'do', da_duyet: 'xanh', da_phat_hanh: 'xanh_la', huy: 'xam' };

export const NhanCongViec = ({ tt }: { tt: TrangThaiCongViec }) => <Badge mau={MAU_CV[tt]}>{NHAN_TRANG_THAI_CONG_VIEC[tt]}</Badge>;
export const NhanCvd = ({ tt }: { tt: TrangThaiCvd }) => <Badge mau={MAU_CVD[tt]}>{NHAN_TRANG_THAI_CVD[tt]}</Badge>;
export const NhanCvdi = ({ tt }: { tt: TrangThaiCvdi }) => <Badge mau={MAU_CVDI[tt]}>{NHAN_TRANG_THAI_CVDI[tt]}</Badge>;
export const NhanQuaHan = () => <Badge mau="do">Quá hạn</Badge>;
export const NhanDoKhan = ({ v }: { v: DoKhan }) => (v === 'thuong' ? null : <Badge mau={v === 'hoa_toc' ? 'do' : 'vang'}>{NHAN_DO_KHAN[v]}</Badge>);
export const NhanUuTien = ({ v }: { v: DoUuTien }) => (v === 'cao' ? <Badge mau="vang">Ưu tiên {NHAN_DO_UU_TIEN[v].toLowerCase()}</Badge> : null);

export const tenNguoi = (n: NguoiDungTomTat | null | undefined) => (n ? n.ho_ten : '—');

export function useDanhBa() {
  return useQuery({
    queryKey: ['danh-ba'],
    queryFn: () => api<{ du_lieu: NguoiDungTomTat[] }>('/quan-tri/danh-ba').then((r) => r.du_lieu),
    staleTime: 5 * 60 * 1000,
  });
}

export function ChonNguoi({ id, value, onChange, boQua, aria, chuaChon = '— Chọn người —' }: { id?: string; value: number | ''; onChange: (v: number | '') => void; boQua?: number[]; aria?: Record<string, unknown>; chuaChon?: string }) {
  const { data = [], isLoading } = useDanhBa();
  return (
    <Select id={id} {...aria} value={value} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')} disabled={isLoading}>
      <option value="">{isLoading ? 'Đang tải…' : chuaChon}</option>
      {data
        .filter((n) => !boQua?.includes(n.id))
        .map((n) => (
          <option key={n.id} value={n.id}>
            {n.ho_ten}
            {n.chuc_vu ? ` – ${n.chuc_vu}` : ''}
          </option>
        ))}
    </Select>
  );
}

export function ChonNhieuNguoi({ value, onChange, boQua }: { value: number[]; onChange: (v: number[]) => void; boQua?: number[] }) {
  const { data = [] } = useDanhBa();
  const ds = data.filter((n) => !boQua?.includes(n.id));
  if (!ds.length) return <p className="text-sm text-slate-500">Chưa có người dùng khác</p>;
  return (
    <fieldset className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
      <legend className="sr-only">Người phối hợp</legend>
      {ds.map((n) => (
        <label key={n.id} className="cham flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50">
          <input
            type="checkbox"
            className="size-4"
            checked={value.includes(n.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, n.id] : value.filter((x) => x !== n.id))}
          />
          {n.ho_ten}
          {n.chuc_vu && <span className="text-slate-500">– {n.chuc_vu}</span>}
        </label>
      ))}
    </fieldset>
  );
}

const kichThuoc = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export function DanhSachTep({ doiTuong, id, tep, choPhepSua, khoaTaiLai }: { doiTuong: LoaiDoiTuongTep; id: number; tep: TepDinhKem[]; choPhepSua: boolean; khoaTaiLai: unknown[] }) {
  const qc = useQueryClient();
  const { bao, xacNhan } = usePhanHoi();
  const input = useRef<HTMLInputElement>(null);
  const taiLen = useMutation({
    mutationFn: (f: File) => {
      const fd = new FormData();
      fd.append('file', f);
      return api(`/tep`, { method: 'POST', body: fd, query: { doi_tuong: doiTuong, doi_tuong_id: id } });
    },
    onSuccess: () => {
      bao('Đã tải tệp lên');
      qc.invalidateQueries({ queryKey: khoaTaiLai });
    },
    onError: (e) => bao(thongDiepLoi(e), 'loi'),
  });
  const xoa = useMutation({
    mutationFn: (tid: number) => api(`/tep/${tid}`, { method: 'DELETE' }),
    onSuccess: () => {
      bao('Đã xóa tệp');
      qc.invalidateQueries({ queryKey: khoaTaiLai });
    },
    onError: (e) => bao(thongDiepLoi(e), 'loi'),
  });
  return (
    <div className="space-y-2">
      {tep.length === 0 && <p className="text-sm text-slate-500">Chưa có tệp đính kèm</p>}
      <ul className="divide-y divide-slate-100">
        {tep.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-2">
            <FileText className="size-5 shrink-0 text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <a className="block truncate text-sm font-medium text-brand-700 hover:underline" href={taoUrl(`/tep/${t.id}/tai-ve`, { xem: 1 })} target="_blank" rel="noopener">
                {t.ten_goc}
              </a>
              <p className="text-xs text-slate-500">
                {kichThuoc(t.kich_thuoc)} · {tenNguoi(t.nguoi_tai_len)} · {ngayGioVN(t.tao_luc)}
              </p>
            </div>
            <a className="cham inline-flex items-center rounded p-2 text-slate-600 hover:bg-slate-100" href={taoUrl(`/tep/${t.id}/tai-ve`)} aria-label={`Tải về ${t.ten_goc}`}>
              <Download className="size-4" />
            </a>
            {choPhepSua && (
              <button
                className="cham rounded p-2 text-red-600 hover:bg-red-50"
                aria-label={`Xóa ${t.ten_goc}`}
                onClick={async () => {
                  const r = await xacNhan({ tieuDe: 'Xóa tệp đính kèm?', noiDung: t.ten_goc, nutDongY: 'Xóa', nguyHiem: true });
                  if (r.dongY) xoa.mutate(t.id);
                }}
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {choPhepSua && (
        <>
          <input
            ref={input}
            type="file"
            className="hidden"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) taiLen.mutate(f);
              e.target.value = '';
            }}
          />
          <Button bienThe="phu" icon={taiLen.isPending ? undefined : <Upload className="size-4" />} dangXuLy={taiLen.isPending} onClick={() => input.current?.click()}>
            Đính kèm tệp
          </Button>
          <p className="text-xs text-slate-500">
            <Paperclip className="mr-1 inline size-3" />
            PDF, Word, Excel, JPG, PNG; tối đa 20 MB
          </p>
        </>
      )}
    </div>
  );
}

const TEN_HANH_DONG: Record<string, string> = {
  tiep_nhan: 'Tiếp nhận',
  cap_nhat: 'Cập nhật',
  phan_cong: 'Phân công',
  luu_tham_khao: 'Lưu tham khảo',
  giao_viec: 'Giao việc',
  bat_dau: 'Bắt đầu xử lý',
  cap_nhat_tien_do: 'Cập nhật tiến độ',
  trinh_duyet: 'Trình duyệt',
  duyet: 'Duyệt',
  tra_lai: 'Trả lại',
  doi_han: 'Đổi hạn',
  huy: 'Hủy',
  tao: 'Tạo hồ sơ',
  dieu_chinh: 'Mở điều chỉnh',
  phat_hanh: 'Phát hành',
};

export function LichSuXuLy({ ds }: { ds: LichSu[] }) {
  if (!ds.length) return <p className="text-sm text-slate-500">Chưa có lịch sử</p>;
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-5">
      {ds.map((l) => (
        <li key={l.id}>
          <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-white bg-brand-600" aria-hidden />
          <p className="text-sm">
            <span className="font-medium">{TEN_HANH_DONG[l.hanh_dong] ?? l.hanh_dong}</span>
            <span className="text-slate-500"> · {tenNguoi(l.nguoi)} · {ngayGioVN(l.tao_luc)}</span>
          </p>
          {l.ghi_chu && <p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{l.ghi_chu}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Hiển thị cặp nhãn – giá trị trong trang chi tiết. */
export const DongThongTin = ({ nhan, children }: { nhan: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-3 gap-2 py-1.5 text-sm sm:grid-cols-4">
    <dt className="text-slate-500">{nhan}</dt>
    <dd className="col-span-2 break-words text-slate-900 sm:col-span-3">{children}</dd>
  </div>
);
