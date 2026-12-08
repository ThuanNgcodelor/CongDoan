import type { z } from 'zod';
import { loi } from './loi';

/** Kiểm tra dữ liệu đầu vào bằng Zod; lỗi trả về tiếng Việt theo từng trường. */
export function kiemTra<S extends z.ZodType>(schema: S, duLieu: unknown): z.output<S> {
  const r = schema.safeParse(duLieu);
  if (!r.success) {
    const truong: Record<string, string> = {};
    for (const i of r.error.issues) {
      const k = i.path.join('.') || '_';
      if (!truong[k]) truong[k] = i.message;
    }
    throw loi.duLieu(Object.values(truong)[0] ?? 'Dữ liệu không hợp lệ', { truong });
  }
  return r.data;
}

export function idTuThamSo(v: unknown): number {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n <= 0) throw loi.khongTimThay();
  return n;
}
