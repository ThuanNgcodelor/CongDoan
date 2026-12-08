import type { NguoiDungTomTat } from '@cfc/shared';
import { eq, inArray } from 'drizzle-orm';
import type { Db } from '../database/client';
import { cauHinh, nguoiDung } from '../database/schema';

export async function layTomTat(db: Db, ids: Array<number | null | undefined>): Promise<Map<number, NguoiDungTomTat>> {
  const ds = [...new Set(ids.filter((x): x is number => !!x))];
  const m = new Map<number, NguoiDungTomTat>();
  if (!ds.length) return m;
  const rows = await db
    .select({ id: nguoiDung.id, ho_ten: nguoiDung.ho_ten, chuc_vu: nguoiDung.chuc_vu })
    .from(nguoiDung)
    .where(inArray(nguoiDung.id, ds));
  for (const r of rows) m.set(r.id, r);
  return m;
}

export async function kiemTraNguoiDungHoatDong(db: Db, ids: number[]): Promise<boolean> {
  const ds = [...new Set(ids)];
  if (!ds.length) return true;
  const rows = await db
    .select({ id: nguoiDung.id, trang_thai: nguoiDung.trang_thai })
    .from(nguoiDung)
    .where(inArray(nguoiDung.id, ds));
  return rows.length === ds.length && rows.every((r) => r.trang_thai === 'hoat_dong');
}

export async function docCauHinh<T>(db: Db, khoa: string): Promise<T | null> {
  const [r] = await db.select().from(cauHinh).where(eq(cauHinh.khoa, khoa)).limit(1);
  return (r?.gia_tri as T) ?? null;
}

export const ngayGio = (d: Date | null | undefined) => (d ? d.toISOString() : null);
