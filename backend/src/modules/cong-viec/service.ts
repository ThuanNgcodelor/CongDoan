/**
 * Nghiệp vụ công việc (giao việc → xử lý → trình → duyệt/trả lại). Dùng chung cho công văn đến.
 * Mọi chuyển trạng thái dùng UPDATE có điều kiện trạng thái hiện tại ⇒ an toàn khi thao tác đồng thời.
 */
import {
  QUYEN,
  homNayVN,
  laQuaHan,
  type CongViec,
  type TrangThaiCongViec,
  type TrangThaiCvd,
} from '@cfc/shared';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { Db } from '../../database/client';
import { congVanDen, congViec, congViecPhoiHop, nguoiDung, nguoiDungVaiTro, vaiTroQuyen } from '../../database/schema';
import { loi } from '../../core/loi';
import { docCauHinh, layTomTat, ngayGio } from '../../core/nguoi-dung';

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type CongViecRow = typeof congViec.$inferSelect;

export const TRANG_THAI_DANG_MO: TrangThaiCongViec[] = ['moi_giao', 'dang_xu_ly', 'tra_lai', 'cho_duyet'];

export async function layPhoiHop(db: Db | Tx, ids: number[]) {
  const m = new Map<number, number[]>();
  if (!ids.length) return m;
  const rows = await db.select().from(congViecPhoiHop).where(inArray(congViecPhoiHop.cong_viec_id, ids));
  for (const r of rows) m.set(r.cong_viec_id, [...(m.get(r.cong_viec_id) ?? []), r.nguoi_dung_id]);
  return m;
}

export async function dinhDangCongViec(db: Db, rows: CongViecRow[]): Promise<CongViec[]> {
  const ph = await layPhoiHop(db, rows.map((r) => r.id));
  const cvdIds = rows.map((r) => r.cong_van_den_id).filter((x): x is number => !!x);
  const cvds = cvdIds.length
    ? await db.select({ id: congVanDen.id, so_ky_hieu: congVanDen.so_ky_hieu }).from(congVanDen).where(inArray(congVanDen.id, cvdIds))
    : [];
  const m = await layTomTat(db, [
    ...rows.flatMap((r) => [r.nguoi_giao_id, r.nguoi_phu_trach_id, r.nguoi_duyet_id]),
    ...[...ph.values()].flat(),
  ]);
  const homNay = homNayVN();
  return rows.map((r) => ({
    id: r.id,
    tieu_de: r.tieu_de,
    mo_ta: r.mo_ta,
    trang_thai: r.trang_thai,
    tien_do: r.tien_do,
    do_uu_tien: r.do_uu_tien,
    han_hoan_thanh: r.han_hoan_thanh,
    qua_han: laQuaHan(r.han_hoan_thanh, r.trang_thai, homNay),
    ket_qua: r.ket_qua,
    cong_van_den_id: r.cong_van_den_id,
    cong_van_den_so: cvds.find((c) => c.id === r.cong_van_den_id)?.so_ky_hieu ?? null,
    nguoi_giao: m.get(r.nguoi_giao_id) ?? null,
    nguoi_phu_trach: m.get(r.nguoi_phu_trach_id) ?? null,
    nguoi_phoi_hop: (ph.get(r.id) ?? []).map((id) => m.get(id)).filter((x) => !!x),
    nguoi_duyet: r.nguoi_duyet_id ? (m.get(r.nguoi_duyet_id) ?? null) : null,
    tao_luc: ngayGio(r.tao_luc)!,
    cap_nhat_luc: ngayGio(r.cap_nhat_luc)!,
  }));
}

export interface QuyenCongViec {
  xem: boolean;
  laPhuTrach: boolean;
  laPhoiHop: boolean;
  laNguoiGiao: boolean;
  duyet: boolean; // có quyền duyệt VÀ không phải người phụ trách (không tự duyệt)
  quanLy: boolean; // người giao hoặc người theo dõi tất cả có quyền giao việc
}

export async function quyenTrenCongViec(db: Db, req: FastifyRequest, cv: CongViecRow): Promise<QuyenCongViec> {
  const me = req.nguoiDung!;
  const ph = (await layPhoiHop(db, [cv.id])).get(cv.id) ?? [];
  const laPhuTrach = cv.nguoi_phu_trach_id === me.id;
  const laPhoiHop = ph.includes(me.id);
  const laNguoiGiao = cv.nguoi_giao_id === me.id;
  const xemTatCa = me.quyen.has(QUYEN.CV_XEM_TAT_CA);
  return {
    xem: xemTatCa || laPhuTrach || laPhoiHop || laNguoiGiao || (me.quyen.has(QUYEN.CV_DUYET) && cv.trang_thai === 'cho_duyet'),
    laPhuTrach,
    laPhoiHop,
    laNguoiGiao,
    duyet: me.quyen.has(QUYEN.CV_DUYET) && !laPhuTrach,
    quanLy: laNguoiGiao || (xemTatCa && me.quyen.has(QUYEN.CV_GIAO_VIEC)),
  };
}

export async function layCongViec(db: Db | Tx, id: number) {
  const [cv] = await db.select().from(congViec).where(eq(congViec.id, id)).limit(1);
  if (!cv) throw loi.khongTimThay('Không tìm thấy công việc');
  return cv;
}

/** Chuyển trạng thái có điều kiện; ném lỗi nếu trạng thái đã bị người khác thay đổi. */
export async function chuyenTrangThai(
  tx: Tx,
  id: number,
  tu: TrangThaiCongViec[],
  set: Partial<typeof congViec.$inferInsert>,
) {
  const [kq] = await tx.update(congViec).set(set).where(and(eq(congViec.id, id), inArray(congViec.trang_thai, tu)));
  if (!kq || kq.affectedRows !== 1) {
    throw loi.trangThai('Công việc đã thay đổi trạng thái hoặc không cho phép thao tác này. Vui lòng tải lại');
  }
}

/** Đồng bộ trạng thái công văn đến theo công việc xử lý gần nhất (không bị hủy). */
export async function dongBoCongVanDen(tx: Tx, cvdId: number | null) {
  if (!cvdId) return;
  const [cvd] = await tx.select({ trang_thai: congVanDen.trang_thai }).from(congVanDen).where(eq(congVanDen.id, cvdId)).limit(1);
  if (!cvd || cvd.trang_thai === 'luu_tham_khao') return;
  const [cv] = await tx
    .select({ trang_thai: congViec.trang_thai })
    .from(congViec)
    .where(and(eq(congViec.cong_van_den_id, cvdId), ne(congViec.trang_thai, 'huy')))
    .orderBy(desc(congViec.id))
    .limit(1);
  const moi: TrangThaiCvd = !cv
    ? 'tiep_nhan'
    : cv.trang_thai === 'cho_duyet'
      ? 'cho_duyet'
      : cv.trang_thai === 'hoan_thanh'
        ? 'hoan_thanh'
        : 'dang_xu_ly';
  if (moi !== cvd.trang_thai) await tx.update(congVanDen).set({ trang_thai: moi }).where(eq(congVanDen.id, cvdId));
}

/** Người dùng đang hoạt động có quyền `quyen`. */
export async function nguoiCoQuyen(db: Db | Tx, quyen: string): Promise<number[]> {
  const rows = await db
    .selectDistinct({ id: nguoiDung.id })
    .from(nguoiDung)
    .innerJoin(nguoiDungVaiTro, eq(nguoiDungVaiTro.nguoi_dung_id, nguoiDung.id))
    .innerJoin(vaiTroQuyen, eq(vaiTroQuyen.vai_tro_id, nguoiDungVaiTro.vai_tro_id))
    .where(and(eq(vaiTroQuyen.quyen, quyen), eq(nguoiDung.trang_thai, 'hoat_dong')));
  return rows.map((r) => r.id);
}

/**
 * Người nhận thông báo trình duyệt: người duyệt mặc định (cấu hình) nếu người đó có đúng quyền duyệt này;
 * nếu chưa cấu hình → mọi người có quyền duyệt.
 */
export async function nguoiNhanTrinhDuyet(db: Db | Tx, quyen: string): Promise<number[]> {
  const ds = await nguoiCoQuyen(db, quyen);
  const macDinh = await docCauHinh<number>(db as Db, 'nguoi_duyet_mac_dinh_id');
  return macDinh && ds.includes(macDinh) ? [macDinh] : ds;
}
