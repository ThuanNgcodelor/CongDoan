/**
 * Khởi tạo DANH MỤC (không phải dữ liệu nghiệp vụ, không tạo người dùng/mật khẩu):
 * - Vai trò đề xuất (PLAN §12) – chỉ tạo khi chưa có vai trò cùng mã; không ghi đè chỉnh sửa của quản trị.
 * - Loại báo cáo mặc định (PLAN §11).
 */
import { LOAI_BAO_CAO_MAC_DINH, VAI_TRO_MAC_DINH } from '@cfc/shared';
import { eq } from 'drizzle-orm';
import type { Db } from './client';
import { loaiBaoCao, vaiTro, vaiTroQuyen } from './schema';

export async function khoiTaoDanhMuc(db: Db) {
  await db.transaction(async (tx) => {
    for (const vt of VAI_TRO_MAC_DINH) {
      const co = await tx.select({ id: vaiTro.id }).from(vaiTro).where(eq(vaiTro.ma, vt.ma)).limit(1);
      if (co.length) continue;
      const [kq] = await tx.insert(vaiTro).values({ ma: vt.ma, ten: vt.ten, mo_ta: vt.mo_ta }).$returningId();
      if (vt.quyen.length && kq) {
        await tx.insert(vaiTroQuyen).values(vt.quyen.map((q) => ({ vai_tro_id: kq.id, quyen: q })));
      }
    }
    for (const lbc of LOAI_BAO_CAO_MAC_DINH) {
      const co = await tx.select({ id: loaiBaoCao.id }).from(loaiBaoCao).where(eq(loaiBaoCao.ma, lbc.ma)).limit(1);
      if (!co.length) await tx.insert(loaiBaoCao).values({ ma: lbc.ma, ten: lbc.ten, thu_tu: lbc.thu_tu });
    }
  });
}
