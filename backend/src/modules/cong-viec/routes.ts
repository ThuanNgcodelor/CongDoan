import {
  QUYEN,
  TRANG_THAI_CONG_VIEC,
  binhLuanSchema,
  capNhatTienDoSchema,
  congViecTaoSchema,
  doiHanSchema,
  homNayVN,
  lyDoSchema,
  phanTrangSchema,
  trinhDuyetSchema,
  yKienSchema,
} from '@cfc/shared';
import { and, asc, count, desc, eq, exists, gte, inArray, like, lt, lte, ne, or, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { ghiLichSu, ghiNhatKy, guiThongBao } from '../../core/ghi-nhan';
import { idTuThamSo, kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import { kiemTraNguoiDungHoatDong, layTomTat, ngayGio } from '../../core/nguoi-dung';
import { binhLuan, congViec, congViecPhoiHop, lichSuXuLy } from '../../database/schema';
import { canDangNhap, canQuyen } from '../../plugins/xac-thuc';
import {
  TRANG_THAI_DANG_MO,
  chuyenTrangThai,
  dinhDangCongViec,
  dongBoCongVanDen,
  layCongViec,
  nguoiNhanTrinhDuyet,
  quyenTrenCongViec,
} from './service';
import { danhSachTep } from '../tep/service';

const locSchema = phanTrangSchema.extend({
  pham_vi: z.enum(['cua_toi', 'toi_giao', 'cho_duyet', 'tat_ca']).default('cua_toi'),
  trang_thai: z.enum(TRANG_THAI_CONG_VIEC).optional(),
  han: z.enum(['qua_han', 'sap_han']).optional(),
});

const cong = (d: string, n: number) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const escLike = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
const lienKet = (id: number) => `/cong-viec/${id}`;

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get('/', { preHandler: canDangNhap }, async (req) => {
    const q = kiemTra(locSchema, req.query);
    const me = req.nguoiDung!;
    const dk: SQL[] = [];
    const laPhoiHop = exists(
      db.select().from(congViecPhoiHop).where(and(eq(congViecPhoiHop.cong_viec_id, congViec.id), eq(congViecPhoiHop.nguoi_dung_id, me.id))),
    );
    if (q.pham_vi === 'cua_toi') dk.push(or(eq(congViec.nguoi_phu_trach_id, me.id), laPhoiHop)!);
    else if (q.pham_vi === 'toi_giao') dk.push(eq(congViec.nguoi_giao_id, me.id));
    else if (q.pham_vi === 'cho_duyet') {
      if (!me.quyen.has(QUYEN.CV_DUYET)) throw loi.khongCoQuyen();
      dk.push(eq(congViec.trang_thai, 'cho_duyet'));
    } else if (!me.quyen.has(QUYEN.CV_XEM_TAT_CA)) throw loi.khongCoQuyen();
    if (q.trang_thai) dk.push(eq(congViec.trang_thai, q.trang_thai));
    const homNay = homNayVN();
    if (q.han === 'qua_han') dk.push(lt(congViec.han_hoan_thanh, homNay), inArray(congViec.trang_thai, TRANG_THAI_DANG_MO));
    if (q.han === 'sap_han') {
      dk.push(gte(congViec.han_hoan_thanh, homNay), lte(congViec.han_hoan_thanh, cong(homNay, 3)), inArray(congViec.trang_thai, TRANG_THAI_DANG_MO));
    }
    if (q.tu_khoa) dk.push(like(congViec.tieu_de, escLike(q.tu_khoa)));
    const where = dk.length ? and(...dk) : undefined;
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(congViec).where(where);
    const rows = await db
      .select()
      .from(congViec)
      .where(where)
      .orderBy(asc(congViec.han_hoan_thanh), desc(congViec.id))
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    return { du_lieu: await dinhDangCongViec(db, rows), tong, trang: q.trang, so_dong: q.so_dong };
  });

  /** Số liệu đếm cho trang chủ / tab (chỉ dữ liệu thật). */
  app.get('/thong-ke', { preHandler: canDangNhap }, async (req) => {
    const me = req.nguoiDung!;
    const homNay = homNayVN();
    const cuaToi = and(
      or(
        eq(congViec.nguoi_phu_trach_id, me.id),
        exists(db.select().from(congViecPhoiHop).where(and(eq(congViecPhoiHop.cong_viec_id, congViec.id), eq(congViecPhoiHop.nguoi_dung_id, me.id)))),
      ),
      inArray(congViec.trang_thai, TRANG_THAI_DANG_MO),
    );
    const dem = async (w: SQL | undefined) => (await db.select({ n: count() }).from(congViec).where(w))[0]?.n ?? 0;
    return {
      dang_mo: await dem(cuaToi),
      qua_han: await dem(and(cuaToi, lt(congViec.han_hoan_thanh, homNay))),
      sap_han: await dem(and(cuaToi, gte(congViec.han_hoan_thanh, homNay), lte(congViec.han_hoan_thanh, cong(homNay, 3)))),
      cho_duyet: me.quyen.has(QUYEN.CV_DUYET)
        ? await dem(and(eq(congViec.trang_thai, 'cho_duyet'), ne(congViec.nguoi_phu_trach_id, me.id)))
        : 0,
    };
  });

  app.post('/', { preHandler: canQuyen(QUYEN.CV_GIAO_VIEC) }, async (req, rep) => {
    const d = kiemTra(congViecTaoSchema, req.body);
    const phoiHop = [...new Set(d.nguoi_phoi_hop_ids)].filter((x) => x !== d.nguoi_phu_trach_id);
    if (!(await kiemTraNguoiDungHoatDong(db, [d.nguoi_phu_trach_id, ...phoiHop]))) {
      throw loi.duLieu('Người được giao không tồn tại hoặc đã bị khóa');
    }
    const me = req.nguoiDung!;
    const id = await db.transaction(async (tx) => {
      const [r] = await tx
        .insert(congViec)
        .values({ tieu_de: d.tieu_de, mo_ta: d.mo_ta, nguoi_giao_id: me.id, nguoi_phu_trach_id: d.nguoi_phu_trach_id, han_hoan_thanh: d.han_hoan_thanh, do_uu_tien: d.do_uu_tien })
        .$returningId();
      const id = r!.id;
      if (phoiHop.length) await tx.insert(congViecPhoiHop).values(phoiHop.map((u) => ({ cong_viec_id: id, nguoi_dung_id: u })));
      await ghiLichSu(tx, me.id, 'cong_viec', id, 'giao_viec', null, 'moi_giao', d.mo_ta);
      await ghiNhatKy(tx, req, 'giao_viec', { loai: 'cong_viec', id });
      await guiThongBao(tx, [d.nguoi_phu_trach_id], me.id, { tieuDe: `Bạn được giao việc: ${d.tieu_de}`, lienKet: lienKet(id), khoa: `giao:cv${id}` });
      await guiThongBao(tx, phoiHop, me.id, { tieuDe: `Bạn được mời phối hợp: ${d.tieu_de}`, lienKet: lienKet(id), khoa: `phoi_hop:cv${id}` });
      return id;
    });
    return rep.status(201).send({ id });
  });

  app.get('/:id', { preHandler: canDangNhap }, async (req) => {
    const cv = await layCongViec(db, idTuThamSo((req.params as { id: string }).id));
    const q = await quyenTrenCongViec(db, req, cv);
    if (!q.xem) throw loi.khongTimThay('Không tìm thấy công việc');
    const [dd] = await dinhDangCongViec(db, [cv]);
    const ls = await db
      .select()
      .from(lichSuXuLy)
      .where(and(eq(lichSuXuLy.doi_tuong, 'cong_viec'), eq(lichSuXuLy.doi_tuong_id, cv.id)))
      .orderBy(desc(lichSuXuLy.id));
    const bl = await db.select().from(binhLuan).where(eq(binhLuan.cong_viec_id, cv.id)).orderBy(asc(binhLuan.id));
    const m = await layTomTat(db, [...ls.map((l) => l.nguoi_dung_id), ...bl.map((b) => b.nguoi_dung_id)]);
    return {
      cong_viec: dd,
      quyen: {
        bat_dau: q.laPhuTrach && ['moi_giao', 'tra_lai'].includes(cv.trang_thai),
        cap_nhat_tien_do: q.laPhuTrach && ['dang_xu_ly', 'tra_lai'].includes(cv.trang_thai),
        trinh: q.laPhuTrach && ['moi_giao', 'dang_xu_ly', 'tra_lai'].includes(cv.trang_thai),
        duyet: q.duyet && cv.trang_thai === 'cho_duyet',
        doi_han: q.quanLy && TRANG_THAI_DANG_MO.includes(cv.trang_thai),
        huy: q.quanLy && TRANG_THAI_DANG_MO.includes(cv.trang_thai),
        binh_luan: q.xem && cv.trang_thai !== 'huy',
        dinh_kem: (q.laPhuTrach || q.laPhoiHop || q.laNguoiGiao) && TRANG_THAI_DANG_MO.includes(cv.trang_thai),
      },
      tep: await danhSachTep(db, 'cong_viec', cv.id),
      lich_su: ls.map((l) => ({
        id: l.id, hanh_dong: l.hanh_dong, tu_trang_thai: l.tu_trang_thai, den_trang_thai: l.den_trang_thai, ghi_chu: l.ghi_chu,
        tao_luc: ngayGio(l.tao_luc), nguoi: l.nguoi_dung_id ? (m.get(l.nguoi_dung_id) ?? null) : null,
      })),
      binh_luan: bl.map((b) => ({ id: b.id, noi_dung: b.noi_dung, tao_luc: ngayGio(b.tao_luc), nguoi: m.get(b.nguoi_dung_id) ?? null })),
    };
  });

  /** Khung chung cho thao tác chuyển trạng thái. */
  const thaoTac = (
    ten: string,
    xuLy: (ctx: {
      req: FastifyRequest;
      cv: Awaited<ReturnType<typeof layCongViec>>;
      q: Awaited<ReturnType<typeof quyenTrenCongViec>>;
    }) => Promise<void>,
  ) =>
    app.post(`/:id/${ten}`, { preHandler: canDangNhap }, async (req) => {
      const cv = await layCongViec(db, idTuThamSo((req.params as { id: string }).id));
      const q = await quyenTrenCongViec(db, req, cv);
      if (!q.xem) throw loi.khongTimThay('Không tìm thấy công việc');
      await xuLy({ req, cv, q });
      return { ok: true };
    });

  thaoTac('bat-dau', async ({ req, cv, q }) => {
    if (!q.laPhuTrach) throw loi.khongCoQuyen('Chỉ người phụ trách được bắt đầu xử lý');
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, ['moi_giao', 'tra_lai'], { trang_thai: 'dang_xu_ly' });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'bat_dau', cv.trang_thai, 'dang_xu_ly');
      await dongBoCongVanDen(tx, cv.cong_van_den_id);
    });
  });

  thaoTac('tien-do', async ({ req, cv, q }) => {
    if (!q.laPhuTrach) throw loi.khongCoQuyen('Chỉ người phụ trách được cập nhật tiến độ');
    const d = kiemTra(capNhatTienDoSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, ['dang_xu_ly', 'tra_lai'], { tien_do: d.tien_do });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'cap_nhat_tien_do', null, null, `Tiến độ ${d.tien_do}%${d.ghi_chu ? ': ' + d.ghi_chu : ''}`);
    });
  });

  thaoTac('trinh', async ({ req, cv, q }) => {
    if (!q.laPhuTrach) throw loi.khongCoQuyen('Chỉ người phụ trách được trình duyệt');
    const d = kiemTra(trinhDuyetSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, ['moi_giao', 'dang_xu_ly', 'tra_lai'], { trang_thai: 'cho_duyet', ket_qua: d.ket_qua, tien_do: 100 });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'trinh_duyet', cv.trang_thai, 'cho_duyet', d.ket_qua);
      await dongBoCongVanDen(tx, cv.cong_van_den_id);
      const nhan = await nguoiNhanTrinhDuyet(tx, QUYEN.CV_DUYET);
      await guiThongBao(tx, nhan, req.nguoiDung!.id, {
        tieuDe: `Trình duyệt: ${cv.tieu_de}`,
        noiDung: `${req.nguoiDung!.ho_ten} trình kết quả xử lý`,
        lienKet: lienKet(cv.id),
        khoa: `trinh:cv${cv.id}:${Date.now()}`,
      });
    });
  });

  thaoTac('duyet', async ({ req, cv, q }) => {
    if (!q.duyet) throw loi.khongCoQuyen(q.laPhuTrach ? 'Không được tự duyệt công việc của mình' : undefined);
    const d = kiemTra(yKienSchema, req.body ?? {});
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, ['cho_duyet'], { trang_thai: 'hoan_thanh', nguoi_duyet_id: req.nguoiDung!.id, duyet_luc: new Date() });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'duyet', 'cho_duyet', 'hoan_thanh', d.y_kien);
      await ghiNhatKy(tx, req, 'duyet_cong_viec', { loai: 'cong_viec', id: cv.id });
      await dongBoCongVanDen(tx, cv.cong_van_den_id);
      await guiThongBao(tx, [cv.nguoi_phu_trach_id, cv.nguoi_giao_id], req.nguoiDung!.id, {
        tieuDe: `Đã duyệt: ${cv.tieu_de}`, noiDung: d.y_kien, lienKet: lienKet(cv.id), khoa: `duyet:cv${cv.id}:${Date.now()}`,
      });
    });
  });

  thaoTac('tra-lai', async ({ req, cv, q }) => {
    if (!q.duyet) throw loi.khongCoQuyen();
    const d = kiemTra(lyDoSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, ['cho_duyet'], { trang_thai: 'tra_lai' });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'tra_lai', 'cho_duyet', 'tra_lai', d.ly_do);
      await ghiNhatKy(tx, req, 'tra_lai_cong_viec', { loai: 'cong_viec', id: cv.id, lyDo: d.ly_do });
      await dongBoCongVanDen(tx, cv.cong_van_den_id);
      await guiThongBao(tx, [cv.nguoi_phu_trach_id], req.nguoiDung!.id, {
        tieuDe: `Bị trả lại: ${cv.tieu_de}`, noiDung: d.ly_do, lienKet: lienKet(cv.id), khoa: `tra_lai:cv${cv.id}:${Date.now()}`,
      });
    });
  });

  thaoTac('doi-han', async ({ req, cv, q }) => {
    if (!q.quanLy) throw loi.khongCoQuyen('Chỉ người giao việc được đổi hạn');
    const d = kiemTra(doiHanSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, TRANG_THAI_DANG_MO, { han_hoan_thanh: d.han_hoan_thanh });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'doi_han', null, null, `${cv.han_hoan_thanh ?? 'không hạn'} → ${d.han_hoan_thanh ?? 'không hạn'}: ${d.ly_do}`);
      await guiThongBao(tx, [cv.nguoi_phu_trach_id], req.nguoiDung!.id, {
        tieuDe: `Đổi hạn: ${cv.tieu_de}`, noiDung: d.ly_do, lienKet: lienKet(cv.id), khoa: `doi_han:cv${cv.id}:${d.han_hoan_thanh}`,
      });
    });
  });

  thaoTac('huy', async ({ req, cv, q }) => {
    if (!q.quanLy) throw loi.khongCoQuyen('Chỉ người giao việc được hủy');
    const d = kiemTra(lyDoSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyenTrangThai(tx, cv.id, TRANG_THAI_DANG_MO, { trang_thai: 'huy' });
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_viec', cv.id, 'huy', cv.trang_thai, 'huy', d.ly_do);
      await ghiNhatKy(tx, req, 'huy_cong_viec', { loai: 'cong_viec', id: cv.id, lyDo: d.ly_do });
      await dongBoCongVanDen(tx, cv.cong_van_den_id);
      await guiThongBao(tx, [cv.nguoi_phu_trach_id], req.nguoiDung!.id, { tieuDe: `Đã hủy việc: ${cv.tieu_de}`, noiDung: d.ly_do, lienKet: lienKet(cv.id), khoa: `huy:cv${cv.id}` });
    });
  });

  thaoTac('binh-luan', async ({ req, cv }) => {
    if (cv.trang_thai === 'huy') throw loi.trangThai('Công việc đã hủy');
    const d = kiemTra(binhLuanSchema, req.body);
    await db.insert(binhLuan).values({ cong_viec_id: cv.id, nguoi_dung_id: req.nguoiDung!.id, noi_dung: d.noi_dung });
    const ph = await db.select().from(congViecPhoiHop).where(eq(congViecPhoiHop.cong_viec_id, cv.id));
    await guiThongBao(db, [cv.nguoi_phu_trach_id, cv.nguoi_giao_id, ...ph.map((p) => p.nguoi_dung_id)], req.nguoiDung!.id, {
      tieuDe: `Trao đổi mới: ${cv.tieu_de}`, noiDung: d.noi_dung.slice(0, 200), lienKet: lienKet(cv.id),
    });
  });
};

export default routes;
