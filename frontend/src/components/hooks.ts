import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { thongDiepLoi } from '../services/api';
import { usePhanHoi } from './phan-hoi';

/** Thao tác thay đổi dữ liệu: báo kết quả bằng toast, làm mới các truy vấn liên quan. */
export function useThaoTac<TVao = void, TRa = unknown>(fn: (v: TVao) => Promise<TRa>, opts: { thanhCong?: string | ((r: TRa) => string); lamMoi?: unknown[][]; sau?: (r: TRa) => void } = {}) {
  const qc = useQueryClient();
  const { bao } = usePhanHoi();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      if (opts.thanhCong) bao(typeof opts.thanhCong === 'function' ? opts.thanhCong(r) : opts.thanhCong);
      for (const k of opts.lamMoi ?? []) qc.invalidateQueries({ queryKey: k });
      qc.invalidateQueries({ queryKey: ['trang-chu'] });
      qc.invalidateQueries({ queryKey: ['thong-bao', 'chua-doc'] });
      opts.sau?.(r);
    },
    onError: (e) => bao(thongDiepLoi(e), 'loi'),
  });
}

/** Bộ lọc lưu trên URL (chia sẻ/quay lại được). */
export function useLocUrl<T extends Record<string, string>>(macDinh: T) {
  const [sp, setSp] = useSearchParams();
  const gt = Object.fromEntries(Object.keys(macDinh).map((k) => [k, sp.get(k) ?? macDinh[k]])) as T;
  const dat = (thayDoi: Partial<T>) => {
    const moi = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(thayDoi)) {
      if (v === undefined || v === '' || v === macDinh[k]) moi.delete(k);
      else moi.set(k, String(v));
    }
    if (!('trang' in thayDoi)) moi.delete('trang');
    setSp(moi, { replace: true });
  };
  return [gt, dat] as const;
}

/** Lỗi theo trường từ zod safeParse. */
export function loiTruong(e: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  const r: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? '_');
    r[k] ??= i.message;
  }
  return r;
}
