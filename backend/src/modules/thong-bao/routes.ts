import { phanTrangSchema, type ThongBao } from '@cfc/shared';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { kiemTra } from '../../core/kiem-tra';
import { ngayGio } from '../../core/nguoi-dung';
import { thongBao } from '../../database/schema';
import { canDangNhap } from '../../plugins/xac-thuc';

const locSchema = phanTrangSchema.extend({ chua_doc: z.enum(['1']).optional() });
const danhDauSchema = z.object({ ids: z.array(z.coerce.number().int().positive()).max(200).optional(), tat_ca: z.boolean().optional() });

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get('/', { preHandler: canDangNhap }, async (req) => {
    const q = kiemTra(locSchema, req.query);
    const uid = req.nguoiDung!.id;
    const where = and(eq(thongBao.nguoi_nhan_id, uid), q.chua_doc ? eq(thongBao.da_doc, false) : undefined);
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(thongBao).where(where);
    const rows = await db
      .select()
      .from(thongBao)
      .where(where)
      .orderBy(desc(thongBao.id))
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    const du_lieu: ThongBao[] = rows.map((r) => ({
      id: r.id, tieu_de: r.tieu_de, noi_dung: r.noi_dung, lien_ket: r.lien_ket, da_doc: r.da_doc, tao_luc: ngayGio(r.tao_luc)!,
    }));
    return { du_lieu, tong, trang: q.trang, so_dong: q.so_dong };
  });

  app.get('/chua-doc', { preHandler: canDangNhap }, async (req) => {
    const [r] = await db
      .select({ n: count() })
      .from(thongBao)
      .where(and(eq(thongBao.nguoi_nhan_id, req.nguoiDung!.id), eq(thongBao.da_doc, false)));
    return { so_luong: r?.n ?? 0 };
  });

  /** Đánh dấu đã đọc – chỉ trên thông báo của chính mình. */
  app.post('/da-doc', { preHandler: canDangNhap }, async (req) => {
    const d = kiemTra(danhDauSchema, req.body ?? {});
    const uid = req.nguoiDung!.id;
    if (d.tat_ca) {
      await db.update(thongBao).set({ da_doc: true }).where(and(eq(thongBao.nguoi_nhan_id, uid), eq(thongBao.da_doc, false)));
    } else if (d.ids?.length) {
      await db.update(thongBao).set({ da_doc: true }).where(and(eq(thongBao.nguoi_nhan_id, uid), inArray(thongBao.id, d.ids)));
    }
    return { ok: true };
  });
};

export default routes;
