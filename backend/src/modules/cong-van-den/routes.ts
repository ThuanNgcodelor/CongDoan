/**
 * Công văn đến: tiếp nhận (số đến tự tăng theo năm) → phân công (tạo công việc liên kết) → xử lý qua
 * luồng công việc → hoàn thành; hoặc lưu tham khảo. Trạng thái công văn được đồng bộ theo công việc.
 */
import {
  QUYEN,
  TRANG_THAI_CVD,
  congVanDenSchema,
  homNayVN,
  phanCongSchema,
  phanTrangSchema,
  yKienSchema,
  type CongVanDen,
} from '@cfc/shared';
import { and, count, desc, eq, exists, inArray, like, lt, ne, notInArray, or, sql, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { ghiLichSu, ghiNhatKy, guiThongBao } from '../../core/ghi-nhan';
import { idTuThamSo, kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import { kiemTraNguoiDungHoatDong, layTomTat, ngayGio } from '../../core/nguoi-dung';
import type { Db } from '../../database/client';
import { congVanDen, congViec, congViecPhoiHop, lichSuXuLy } from '../../database/schema';
import { canDangNhap, canQuyen } from '../../plugins/xac-thuc';
import { dinhDangCongViec, dongBoCongVanDen } from '../cong-viec/service';
import { danhSachTep } from '../tep/service';

type CvdRow = typeof congVanDen.$inferSelect;

const locSchema = phanTrangSchema.extend({
  trang_thai: z.enum(TRANG_THAI_CVD).optional(),
  nam: z.coerce.number().int().min(2000).max(2100).optional(),
  qua_han: z.enum(['1']).optional(),
});

const escLike = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;

/** Người được xem toàn bộ sổ công văn đến. */
const xemTatCa = (req: FastifyRequest) => {
  const q = req.nguoiDung!.quyen;
  return q.has(QUYEN.CVD_XEM_TAT_CA) || q.has(QUYEN.CVD_TIEP_NHAN) || q.has(QUYEN.CVD_PHAN_CONG);
};

/** Điều kiện: công văn có công việc mà người dùng phụ trách/phối hợp/được giao. */
const lienQuanDen = (db: Db, uid: number) =>
  exists(
    db
      .select({ x: sql`1` })
      .from(congViec)
      .where(
        and(
          eq(congViec.cong_van_den_id, congVanDen.id),
          or(
            eq(congViec.nguoi_phu_trach_id, uid),
            eq(congViec.nguoi_giao_id, uid),
            exists(
              db
                .select({ x: sql`1` })
                .from(congViecPhoiHop)
                .where(and(eq(congViecPhoiHop.cong_viec_id, congViec.id), eq(congViecPhoiHop.nguoi_dung_id, uid))),
            ),
          ),
        ),
      ),
  );

export async function coTheXemCvd(db: Db, req: FastifyRequest, id: number): Promise<boolean> {
  if (xemTatCa(req)) return true;
  const [r] = await db
    .select({ id: congVanDen.id })
    .from(congVanDen)
    .where(and(eq(congVanDen.id, id), lienQuanDen(db, req.nguoiDung!.id)))
    .limit(1);
  return !!r;
}

async function layCvd(db: Db, id: number) {
  const [r] = await db.select().from(congVanDen).where(eq(congVanDen.id, id)).limit(1);
  if (!r) throw loi.khongTimThay('Không tìm thấy công văn đến');
  return r;
}

async function dinhDang(db: Db, rows: CvdRow[]): Promise<CongVanDen[]> {
  const ids = rows.map((r) => r.id);
  const cvs = ids.length
    ? await db
        .select()
        .from(congViec)
        .where(and(inArray(congViec.cong_van_den_id, ids), ne(congViec.trang_thai, 'huy')))
        .orderBy(desc(congViec.id))
    : [];
  const cvDd = await dinhDangCongViec(db, cvs);
  const m = await layTomTat(db, rows.map((r) => r.nguoi_tiep_nhan_id));
  const homNay = homNayVN();
  return rows.map((r) => ({
    id: r.id,
    so_den: r.so_den,
    nam: r.nam,
    so_ky_hieu: r.so_ky_hieu,
    loai_van_ban: r.loai_van_ban,
    ngay_van_ban: r.ngay_van_ban,
    ngay_nhan: r.ngay_nhan,
    co_quan_ban_hanh: r.co_quan_ban_hanh,
    trich_yeu: r.trich_yeu,
    do_khan: r.do_khan,
    han_xu_ly: r.han_xu_ly,
    ghi_chu: r.ghi_chu,
    trang_thai: r.trang_thai,
    qua_han: !!r.han_xu_ly && r.han_xu_ly < homNay && !['hoan_thanh', 'luu_tham_khao'].includes(r.trang_thai),
    nguoi_tiep_nhan: r.nguoi_tiep_nhan_id ? (m.get(r.nguoi_tiep_nhan_id) ?? null) : null,
    cong_viec: cvDd.find((c) => c.cong_van_den_id === r.id) ?? null, // công việc mới nhất chưa hủy
    tao_luc: ngayGio(r.tao_luc)!,
  }));
}

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get('/', { preHandler: canDangNhap }, async (req) => {
    const q = kiemTra(locSchema, req.query);
    const dk: SQL[] = [];
    if (!xemTatCa(req)) dk.push(lienQuanDen(db, req.nguoiDung!.id));
    if (q.trang_thai) dk.push(eq(congVanDen.trang_thai, q.trang_thai));
    if (q.nam) dk.push(eq(congVanDen.nam, q.nam));
    if (q.qua_han) {
      dk.push(lt(congVanDen.han_xu_ly, homNayVN()), notInArray(congVanDen.trang_thai, ['hoan_thanh', 'luu_tham_khao']));
    }
    if (q.tu_khoa) {
      const k = escLike(q.tu_khoa);
      dk.push(or(like(congVanDen.trich_yeu, k), like(congVanDen.so_ky_hieu, k), like(congVanDen.co_quan_ban_hanh, k))!);
    }
    const where = dk.length ? and(...dk) : undefined;
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(congVanDen).where(where);
    const rows = await db
      .select()
      .from(congVanDen)
      .where(where)
      .orderBy(desc(congVanDen.nam), desc(congVanDen.so_den))
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    return { du_lieu: await dinhDang(db, rows), tong, trang: q.trang, so_dong: q.so_dong };
  });

  app.get('/thong-ke', { preHandler: canDangNhap }, async (req) => {
    if (!xemTatCa(req)) return { tiep_nhan: 0, dang_xu_ly: 0, qua_han: 0 };
    const dem = async (w: SQL | undefined) => (await db.select({ n: count() }).from(congVanDen).where(w))[0]?.n ?? 0;
    return {
      tiep_nhan: await dem(eq(congVanDen.trang_thai, 'tiep_nhan')),
      dang_xu_ly: await dem(inArray(congVanDen.trang_thai, ['dang_xu_ly', 'cho_duyet'])),
      qua_han: await dem(and(lt(congVanDen.han_xu_ly, homNayVN()), notInArray(congVanDen.trang_thai, ['hoan_thanh', 'luu_tham_khao']))),
    };
  });

  app.post('/', { preHandler: canQuyen(QUYEN.CVD_TIEP_NHAN) }, async (req, rep) => {
    const d = kiemTra(congVanDenSchema, req.body);
    const nam = Number(d.ngay_nhan.slice(0, 4));
    const me = req.nguoiDung!;
    // Số đến tự tăng theo năm; khóa dòng để tránh cấp trùng khi tiếp nhận đồng thời (UNIQUE là lớp chặn cuối)
    const kq = await db.transaction(async (tx) => {
      const [mx] = await tx
        .select({ so: sql<number | null>`MAX(${congVanDen.so_den})` })
        .from(congVanDen)
        .where(eq(congVanDen.nam, nam))
        .for('update');
      const soDen = Number(mx?.so ?? 0) + 1;
      const [r] = await tx
        .insert(congVanDen)
        .values({ ...d, nam, so_den: soDen, nguoi_tiep_nhan_id: me.id })
        .$returningId();
      await ghiLichSu(tx, me.id, 'cong_van_den', r!.id, 'tiep_nhan', null, 'tiep_nhan');
      await ghiNhatKy(tx, req, 'tiep_nhan_cong_van_den', { loai: 'cong_van_den', id: r!.id });
      return { id: r!.id, so_den: soDen, nam };
    });
    return rep.status(201).send(kq);
  });

  app.get('/:id', { preHandler: canDangNhap }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const cvd = await layCvd(db, id);
    if (!(await coTheXemCvd(db, req, id))) throw loi.khongTimThay('Không tìm thấy công văn đến');
    const [dd] = await dinhDang(db, [cvd]);
    const ls = await db
      .select()
      .from(lichSuXuLy)
      .where(and(eq(lichSuXuLy.doi_tuong, 'cong_van_den'), eq(lichSuXuLy.doi_tuong_id, id)))
      .orderBy(desc(lichSuXuLy.id));
    const m = await layTomTat(db, ls.map((l) => l.nguoi_dung_id));
    const q = req.nguoiDung!.quyen;
    const coViecMo = dd!.cong_viec && !['hoan_thanh', 'huy'].includes(dd!.cong_viec.trang_thai);
    const ketThuc = ['hoan_thanh', 'luu_tham_khao'].includes(cvd.trang_thai);
    return {
      cong_van_den: dd,
      quyen: {
        sua: q.has(QUYEN.CVD_TIEP_NHAN) && !ketThuc,
        phan_cong: q.has(QUYEN.CVD_PHAN_CONG) && !ketThuc && !coViecMo,
        luu_tham_khao: (q.has(QUYEN.CVD_PHAN_CONG) || q.has(QUYEN.CVD_TIEP_NHAN)) && cvd.trang_thai === 'tiep_nhan',
        dinh_kem: q.has(QUYEN.CVD_TIEP_NHAN) && !ketThuc,
      },
      tep: await danhSachTep(db, 'cong_van_den', id),
      lich_su: ls.map((l) => ({
        id: l.id, hanh_dong: l.hanh_dong, tu_trang_thai: l.tu_trang_thai, den_trang_thai: l.den_trang_thai,
        ghi_chu: l.ghi_chu, tao_luc: ngayGio(l.tao_luc), nguoi: l.nguoi_dung_id ? (m.get(l.nguoi_dung_id) ?? null) : null,
      })),
    };
  });

  app.put('/:id', { preHandler: canQuyen(QUYEN.CVD_TIEP_NHAN) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(congVanDenSchema, req.body);
    const cu = await layCvd(db, id);
    if (Number(d.ngay_nhan.slice(0, 4)) !== cu.nam) {
      throw loi.duLieu('Không được đổi năm của ngày nhận (số đến đã cấp theo năm). Hãy lưu tham khảo và tiếp nhận lại');
    }
    await db.transaction(async (tx) => {
      const [kq] = await tx
        .update(congVanDen)
        .set(d)
        .where(and(eq(congVanDen.id, id), notInArray(congVanDen.trang_thai, ['hoan_thanh', 'luu_tham_khao'])));
      if (kq.affectedRows !== 1) throw loi.trangThai('Công văn đã kết thúc, không thể sửa');
      const thayDoi = Object.fromEntries(
        Object.entries(d).filter(([k, v]) => (cu as Record<string, unknown>)[k] !== v).map(([k, v]) => [k, { cu: (cu as Record<string, unknown>)[k], moi: v }]),
      );
      await ghiNhatKy(tx, req, 'sua_cong_van_den', { loai: 'cong_van_den', id, thayDoi });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_van_den', id, 'cap_nhat', null, null, `Sửa: ${Object.keys(thayDoi).join(', ') || 'không đổi'}`);
    });
    return { ok: true };
  });

  /** Phân công xử lý: tạo công việc liên kết. Chỉ khi chưa có công việc đang mở. */
  app.post('/:id/phan-cong', { preHandler: canQuyen(QUYEN.CVD_PHAN_CONG) }, async (req, rep) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(phanCongSchema, req.body);
    const cvd = await layCvd(db, id);
    if (['hoan_thanh', 'luu_tham_khao'].includes(cvd.trang_thai)) throw loi.trangThai('Công văn đã kết thúc');
    const phoiHop = [...new Set(d.nguoi_phoi_hop_ids)].filter((x) => x !== d.nguoi_phu_trach_id);
    if (!(await kiemTraNguoiDungHoatDong(db, [d.nguoi_phu_trach_id, ...phoiHop]))) {
      throw loi.duLieu('Người được phân công không tồn tại hoặc đã bị khóa');
    }
    const me = req.nguoiDung!;
    const tieuDe = `Xử lý CV đến số ${cvd.so_den}/${cvd.nam} (${cvd.so_ky_hieu}): ${cvd.trich_yeu}`.slice(0, 300);
    const cvId = await db.transaction(async (tx) => {
      // khóa công văn để hai người phân công cùng lúc không tạo hai việc
      await tx.select({ id: congVanDen.id }).from(congVanDen).where(eq(congVanDen.id, id)).for('update');
      const mo = await tx
        .select({ id: congViec.id })
        .from(congViec)
        .where(and(eq(congViec.cong_van_den_id, id), notInArray(congViec.trang_thai, ['hoan_thanh', 'huy'])))
        .limit(1);
      if (mo.length) throw loi.trangThai('Công văn đã được phân công và đang xử lý');
      const [r] = await tx
        .insert(congViec)
        .values({
          tieu_de: tieuDe,
          mo_ta: d.y_kien_chi_dao,
          cong_van_den_id: id,
          nguoi_giao_id: me.id,
          nguoi_phu_trach_id: d.nguoi_phu_trach_id,
          han_hoan_thanh: d.han_hoan_thanh ?? cvd.han_xu_ly,
          do_uu_tien: d.do_uu_tien,
        })
        .$returningId();
      const cvId = r!.id;
      if (phoiHop.length) await tx.insert(congViecPhoiHop).values(phoiHop.map((u) => ({ cong_viec_id: cvId, nguoi_dung_id: u })));
      await ghiLichSu(tx, me.id, 'cong_viec', cvId, 'giao_viec', null, 'moi_giao', d.y_kien_chi_dao);
      await ghiLichSu(tx, me.id, 'cong_van_den', id, 'phan_cong', cvd.trang_thai, 'dang_xu_ly', d.y_kien_chi_dao);
      await ghiNhatKy(tx, req, 'phan_cong_cong_van_den', { loai: 'cong_van_den', id });
      await dongBoCongVanDen(tx, id);
      await guiThongBao(tx, [d.nguoi_phu_trach_id], me.id, {
        tieuDe: `Bạn được phân công xử lý công văn ${cvd.so_ky_hieu}`, noiDung: cvd.trich_yeu, lienKet: `/cong-viec/${cvId}`, khoa: `giao:cv${cvId}`,
      });
      await guiThongBao(tx, phoiHop, me.id, {
        tieuDe: `Bạn được mời phối hợp xử lý công văn ${cvd.so_ky_hieu}`, noiDung: cvd.trich_yeu, lienKet: `/cong-viec/${cvId}`, khoa: `phoi_hop:cv${cvId}`,
      });
      return cvId;
    });
    return rep.status(201).send({ cong_viec_id: cvId });
  });

  app.post('/:id/luu-tham-khao', { preHandler: canQuyen(QUYEN.CVD_PHAN_CONG, QUYEN.CVD_TIEP_NHAN) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(yKienSchema, req.body ?? {});
    await db.transaction(async (tx) => {
      const [kq] = await tx
        .update(congVanDen)
        .set({ trang_thai: 'luu_tham_khao' })
        .where(and(eq(congVanDen.id, id), eq(congVanDen.trang_thai, 'tiep_nhan')));
      if (kq.affectedRows !== 1) throw loi.trangThai('Chỉ lưu tham khảo được công văn mới tiếp nhận, chưa phân công');
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_van_den', id, 'luu_tham_khao', 'tiep_nhan', 'luu_tham_khao', d.y_kien);
      await ghiNhatKy(tx, req, 'luu_tham_khao_cong_van_den', { loai: 'cong_van_den', id });
    });
    return { ok: true };
  });
};

export default routes;
