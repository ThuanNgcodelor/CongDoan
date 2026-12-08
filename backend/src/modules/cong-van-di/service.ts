import { QUYEN } from '@cfc/shared';
import { eq } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { Db } from '../../database/client';
import { congVanDi } from '../../database/schema';
import { loi } from '../../core/loi';

export type CvdiRow = typeof congVanDi.$inferSelect;

export async function layCvdi(db: Db, id: number) {
  const [r] = await db.select().from(congVanDi).where(eq(congVanDi.id, id)).limit(1);
  if (!r) throw loi.khongTimThay('Không tìm thấy hồ sơ công văn đi');
  return r;
}

/**
 * Phạm vi xem: người xem tất cả; người lập; người duyệt (hồ sơ đã trình trở đi);
 * người phát hành (hồ sơ đã duyệt/đã phát hành). Bản nháp của người khác không lộ.
 */
export function coTheXemCvdi(req: FastifyRequest, r: CvdiRow): boolean {
  const me = req.nguoiDung!;
  if (me.quyen.has(QUYEN.CVDI_XEM_TAT_CA) || r.nguoi_lap_id === me.id) return true;
  if (me.quyen.has(QUYEN.CVDI_DUYET) && r.trang_thai !== 'nhap') return true;
  if (me.quyen.has(QUYEN.CVDI_PHAT_HANH) && ['da_duyet', 'da_phat_hanh'].includes(r.trang_thai)) return true;
  return false;
}
