/**
 * Công văn đi – báo cáo chuyên đề.
 * Luồng: nhap → cho_duyet → (tra_lai → nhap lại) → da_duyet → da_phat_hanh; huy.
 * - Mỗi lần trình lưu một phiên bản (snapshot) ⇒ không sửa âm thầm sau khi duyệt.
 * - Sau khi duyệt muốn sửa phải "điều chỉnh" (có lý do) → về nháp, phải trình/duyệt lại.
 * - Số, ký hiệu do người phát hành nhập khi phát hành (không tự sinh), duy nhất theo năm phát hành.
 */
import {
  QUYEN,
  TRANG_THAI_CVDI,
  congVanDiSchema,
  loaiBaoCaoSchema,
  lyDoSchema,
  phanTrangSchema,
  phatHanhSchema,
  yKienSchema,
  type CongVanDi,
  type TrangThaiCvdi,
} from '@cfc/shared';
import { and, asc, count, desc, eq, inArray, like, ne, or, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { ghiLichSu, ghiNhatKy, guiThongBao } from '../../core/ghi-nhan';
import { idTuThamSo, kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import { layTomTat, ngayGio } from '../../core/nguoi-dung';
import type { Db } from '../../database/client';
import { congVanDen, congVanDi, congVanDiPhienBan, congViec, lichSuXuLy, loaiBaoCao } from '../../database/schema';
import { canDangNhap, canQuyen } from '../../plugins/xac-thuc';
import { nguoiCoQuyen, nguoiNhanTrinhDuyet, type Tx } from '../cong-viec/service';
import { danhSachTep } from '../tep/service';
import { coTheXemCvdi, layCvdi, type CvdiRow } from './service';

const locSchema = phanTrangSchema.extend({
  loai_bao_cao_id: z.coerce.number().int().positive().optional(),
  nam: z.coerce.number().int().min(2000).max(2100).optional(),
  trang_thai: z.enum(TRANG_THAI_CVDI).optional(),
  cua_toi: z.enum(['1']).optional(),
});
const escLike = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
const lienKet = (id: number) => `/cong-van-di/${id}`;
const TRUONG_NOI_DUNG = ['loai_bao_cao_id', 'nam', 'ky', 'trich_yeu', 'noi_nhan', 'noi_dung', 'han_gui', 'cong_van_den_id', 'cong_viec_id'] as const;

async function dinhDang(db: Db, rows: CvdiRow[]): Promise<CongVanDi[]> {
  const loaiIds = [...new Set(rows.map((r) => r.loai_bao_cao_id))];
  const loai = loaiIds.length
    ? await db.select({ id: loaiBaoCao.id, ten: loaiBaoCao.ten }).from(loaiBaoCao).where(inArray(loaiBaoCao.id, loaiIds))
    : [];
  const m = await layTomTat(db, rows.flatMap((r) => [r.nguoi_lap_id, r.nguoi_duyet_id]));
  return rows.map((r) => ({
    id: r.id,
    loai_bao_cao: loai.find((l) => l.id === r.loai_bao_cao_id) ?? { id: r.loai_bao_cao_id, ten: '' },
    nam: r.nam,
    ky: r.ky,
    trich_yeu: r.trich_yeu,
    noi_nhan: r.noi_nhan,
    noi_dung: r.noi_dung,
    han_gui: r.han_gui,
    trang_thai: r.trang_thai,
    phien_ban: r.phien_ban,
    so_ky_hieu: r.so_ky_hieu,
    ngay_phat_hanh: r.ngay_phat_hanh,
    ly_do_tra_lai: r.ly_do_tra_lai,
    cong_van_den_id: r.cong_van_den_id,
    cong_viec_id: r.cong_viec_id,
    nguoi_lap: m.get(r.nguoi_lap_id) ?? null,
    nguoi_duyet: r.nguoi_duyet_id ? (m.get(r.nguoi_duyet_id) ?? null) : null,
    duyet_luc: ngayGio(r.duyet_luc),
    tao_luc: ngayGio(r.tao_luc)!,
    cap_nhat_luc: ngayGio(r.cap_nhat_luc)!,
  }));
}

/** UPDATE có điều kiện trạng thái (an toàn đồng thời). */
async function chuyen(tx: Tx, id: number, tu: TrangThaiCvdi[], set: Partial<typeof congVanDi.$inferInsert>) {
  const [kq] = await tx.update(congVanDi).set(set).where(and(eq(congVanDi.id, id), inArray(congVanDi.trang_thai, tu)));
  if (kq.affectedRows !== 1) throw loi.trangThai('Hồ sơ đã thay đổi trạng thái hoặc không cho phép thao tác này. Vui lòng tải lại');
}

async function kiemTraLienKet(db: Db, d: { loai_bao_cao_id: number; cong_van_den_id: number | null; cong_viec_id: number | null }) {
  const [l] = await db.select().from(loaiBaoCao).where(eq(loaiBaoCao.id, d.loai_bao_cao_id)).limit(1);
  if (!l || !l.dang_dung) throw loi.duLieu('Loại báo cáo không tồn tại hoặc đã ngừng sử dụng', { truong: { loai_bao_cao_id: 'Loại báo cáo không hợp lệ' } });
  if (d.cong_van_den_id) {
    const [c] = await db.select({ id: congVanDen.id }).from(congVanDen).where(eq(congVanDen.id, d.cong_van_den_id)).limit(1);
    if (!c) throw loi.duLieu('Công văn đến liên kết không tồn tại');
  }
  if (d.cong_viec_id) {
    const [c] = await db.select({ id: congViec.id }).from(congViec).where(eq(congViec.id, d.cong_viec_id)).limit(1);
    if (!c) throw loi.duLieu('Công việc liên kết không tồn tại');
  }
}

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;

  // ───────── Danh mục loại báo cáo ─────────
  app.get('/loai-bao-cao', { preHandler: canDangNhap }, async (req) => {
    const rows = await db.select().from(loaiBaoCao).orderBy(asc(loaiBaoCao.thu_tu), asc(loaiBaoCao.id));
    const dem = await db
      .select({ id: congVanDi.loai_bao_cao_id, n: count() })
      .from(congVanDi)
      .where(ne(congVanDi.trang_thai, 'huy'))
      .groupBy(congVanDi.loai_bao_cao_id);
    const ql = req.nguoiDung!.quyen.has(QUYEN.CVDI_QL_LOAI);
    return {
      du_lieu: rows
        .filter((r) => r.dang_dung || ql)
        .map((r) => ({ id: r.id, ma: r.ma, ten: r.ten, mo_ta: r.mo_ta, thu_tu: r.thu_tu, dang_dung: r.dang_dung, so_ho_so: dem.find((d) => d.id === r.id)?.n ?? 0 })),
    };
  });

  app.post('/loai-bao-cao', { preHandler: canQuyen(QUYEN.CVDI_QL_LOAI) }, async (req, rep) => {
    const d = kiemTra(loaiBaoCaoSchema, req.body);
    const ma = `tuy_chinh_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const id = await db.transaction(async (tx) => {
      const [r] = await tx.insert(loaiBaoCao).values({ ...d, ma }).$returningId();
      await ghiNhatKy(tx, req, 'tao_loai_bao_cao', { loai: 'loai_bao_cao', id: r!.id, thayDoi: d });
      return r!.id;
    });
    return rep.status(201).send({ id });
  });

  app.put('/loai-bao-cao/:id', { preHandler: canQuyen(QUYEN.CVDI_QL_LOAI) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(loaiBaoCaoSchema, req.body);
    await db.transaction(async (tx) => {
      const [kq] = await tx.update(loaiBaoCao).set(d).where(eq(loaiBaoCao.id, id));
      if (kq.affectedRows !== 1) throw loi.khongTimThay('Không tìm thấy loại báo cáo');
      await ghiNhatKy(tx, req, 'sua_loai_bao_cao', { loai: 'loai_bao_cao', id, thayDoi: d });
    });
    return { ok: true };
  });

  // ───────── Hồ sơ công văn đi ─────────
  app.get('/', { preHandler: canDangNhap }, async (req) => {
    const q = kiemTra(locSchema, req.query);
    const me = req.nguoiDung!;
    const dk: SQL[] = [];
    if (!me.quyen.has(QUYEN.CVDI_XEM_TAT_CA)) {
      const pv: SQL[] = [eq(congVanDi.nguoi_lap_id, me.id)];
      if (me.quyen.has(QUYEN.CVDI_DUYET)) pv.push(ne(congVanDi.trang_thai, 'nhap'));
      if (me.quyen.has(QUYEN.CVDI_PHAT_HANH)) pv.push(inArray(congVanDi.trang_thai, ['da_duyet', 'da_phat_hanh']));
      dk.push(or(...pv)!);
    }
    if (q.cua_toi) dk.push(eq(congVanDi.nguoi_lap_id, me.id));
    if (q.loai_bao_cao_id) dk.push(eq(congVanDi.loai_bao_cao_id, q.loai_bao_cao_id));
    if (q.nam) dk.push(eq(congVanDi.nam, q.nam));
    if (q.trang_thai) dk.push(eq(congVanDi.trang_thai, q.trang_thai));
    if (q.tu_khoa) {
      const k = escLike(q.tu_khoa);
      dk.push(or(like(congVanDi.trich_yeu, k), like(congVanDi.so_ky_hieu, k), like(congVanDi.noi_nhan, k))!);
    }
    const where = dk.length ? and(...dk) : undefined;
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(congVanDi).where(where);
    const rows = await db
      .select()
      .from(congVanDi)
      .where(where)
      .orderBy(desc(congVanDi.cap_nhat_luc), desc(congVanDi.id))
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    return { du_lieu: await dinhDang(db, rows), tong, trang: q.trang, so_dong: q.so_dong };
  });

  app.get('/thong-ke', { preHandler: canDangNhap }, async (req) => {
    const me = req.nguoiDung!;
    const dem = async (w: SQL | undefined) => (await db.select({ n: count() }).from(congVanDi).where(w))[0]?.n ?? 0;
    return {
      cua_toi_dang_soan: await dem(and(eq(congVanDi.nguoi_lap_id, me.id), inArray(congVanDi.trang_thai, ['nhap', 'tra_lai']))),
      cho_duyet: me.quyen.has(QUYEN.CVDI_DUYET) ? await dem(and(eq(congVanDi.trang_thai, 'cho_duyet'), ne(congVanDi.nguoi_lap_id, me.id))) : 0,
      cho_phat_hanh: me.quyen.has(QUYEN.CVDI_PHAT_HANH) ? await dem(eq(congVanDi.trang_thai, 'da_duyet')) : 0,
    };
  });

  app.post('/', { preHandler: canQuyen(QUYEN.CVDI_LAP) }, async (req, rep) => {
    const d = kiemTra(congVanDiSchema, req.body);
    await kiemTraLienKet(db, d);
    const id = await db.transaction(async (tx) => {
      const [r] = await tx.insert(congVanDi).values({ ...d, nguoi_lap_id: req.nguoiDung!.id }).$returningId();
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_van_di', r!.id, 'tao', null, 'nhap');
      await ghiNhatKy(tx, req, 'tao_cong_van_di', { loai: 'cong_van_di', id: r!.id });
      return r!.id;
    });
    return rep.status(201).send({ id });
  });

  const layVaKiemTraXem = async (req: FastifyRequest) => {
    const r = await layCvdi(db, idTuThamSo((req.params as { id: string }).id));
    if (!coTheXemCvdi(req, r)) throw loi.khongTimThay('Không tìm thấy hồ sơ công văn đi');
    return r;
  };

  app.get('/:id', { preHandler: canDangNhap }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const me = req.nguoiDung!;
    const [dd] = await dinhDang(db, [r]);
    const ls = await db
      .select()
      .from(lichSuXuLy)
      .where(and(eq(lichSuXuLy.doi_tuong, 'cong_van_di'), eq(lichSuXuLy.doi_tuong_id, r.id)))
      .orderBy(desc(lichSuXuLy.id));
    const pb = await db
      .select({ id: congVanDiPhienBan.id, phien_ban: congVanDiPhienBan.phien_ban, ly_do: congVanDiPhienBan.ly_do, nguoi_dung_id: congVanDiPhienBan.nguoi_dung_id, tao_luc: congVanDiPhienBan.tao_luc })
      .from(congVanDiPhienBan)
      .where(eq(congVanDiPhienBan.cong_van_di_id, r.id))
      .orderBy(desc(congVanDiPhienBan.phien_ban));
    const m = await layTomTat(db, [...ls.map((l) => l.nguoi_dung_id), ...pb.map((p) => p.nguoi_dung_id)]);
    const laLap = r.nguoi_lap_id === me.id;
    const duyet = me.quyen.has(QUYEN.CVDI_DUYET) && !laLap;
    return {
      cong_van_di: dd,
      quyen: {
        sua: laLap && ['nhap', 'tra_lai'].includes(r.trang_thai),
        trinh: laLap && ['nhap', 'tra_lai'].includes(r.trang_thai),
        duyet: duyet && r.trang_thai === 'cho_duyet',
        dieu_chinh: (laLap || duyet) && r.trang_thai === 'da_duyet',
        phat_hanh: me.quyen.has(QUYEN.CVDI_PHAT_HANH) && r.trang_thai === 'da_duyet',
        huy: (laLap && ['nhap', 'tra_lai'].includes(r.trang_thai)) || (duyet && ['cho_duyet', 'da_duyet'].includes(r.trang_thai)),
        dinh_kem: laLap && ['nhap', 'tra_lai'].includes(r.trang_thai),
      },
      tep: await danhSachTep(db, 'cong_van_di', r.id),
      phien_ban: pb.map((p) => ({ id: p.id, phien_ban: p.phien_ban, ly_do: p.ly_do, tao_luc: ngayGio(p.tao_luc), nguoi: p.nguoi_dung_id ? (m.get(p.nguoi_dung_id) ?? null) : null })),
      lich_su: ls.map((l) => ({
        id: l.id, hanh_dong: l.hanh_dong, tu_trang_thai: l.tu_trang_thai, den_trang_thai: l.den_trang_thai,
        ghi_chu: l.ghi_chu, tao_luc: ngayGio(l.tao_luc), nguoi: l.nguoi_dung_id ? (m.get(l.nguoi_dung_id) ?? null) : null,
      })),
    };
  });

  app.get('/:id/phien-ban/:pb', { preHandler: canDangNhap }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const so = idTuThamSo((req.params as { pb: string }).pb);
    const [p] = await db
      .select()
      .from(congVanDiPhienBan)
      .where(and(eq(congVanDiPhienBan.cong_van_di_id, r.id), eq(congVanDiPhienBan.phien_ban, so)))
      .limit(1);
    if (!p) throw loi.khongTimThay('Không tìm thấy phiên bản');
    return { phien_ban: p.phien_ban, du_lieu: p.du_lieu, ly_do: p.ly_do, tao_luc: ngayGio(p.tao_luc) };
  });

  app.put('/:id', { preHandler: canQuyen(QUYEN.CVDI_LAP) }, async (req) => {
    const r = await layVaKiemTraXem(req);
    if (r.nguoi_lap_id !== req.nguoiDung!.id) throw loi.khongCoQuyen('Chỉ người lập được sửa hồ sơ');
    const d = kiemTra(congVanDiSchema, req.body);
    await kiemTraLienKet(db, d);
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, ['nhap', 'tra_lai'], d);
      await ghiLichSu(tx, req.nguoiDung!.id, 'cong_van_di', r.id, 'cap_nhat', null, null);
    });
    return { ok: true };
  });

  app.post('/:id/trinh', { preHandler: canQuyen(QUYEN.CVDI_LAP) }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const me = req.nguoiDung!;
    if (r.nguoi_lap_id !== me.id) throw loi.khongCoQuyen('Chỉ người lập được trình hồ sơ');
    const d = kiemTra(yKienSchema, req.body ?? {});
    await db.transaction(async (tx) => {
      // khóa dòng để tính số phiên bản an toàn
      const [hien] = await tx.select().from(congVanDi).where(eq(congVanDi.id, r.id)).for('update');
      if (!hien || !['nhap', 'tra_lai'].includes(hien.trang_thai)) throw loi.trangThai('Hồ sơ không ở trạng thái được trình');
      const [mx] = await tx
        .select({ so: congVanDiPhienBan.phien_ban })
        .from(congVanDiPhienBan)
        .where(eq(congVanDiPhienBan.cong_van_di_id, r.id))
        .orderBy(desc(congVanDiPhienBan.phien_ban))
        .limit(1);
      const pb = (mx?.so ?? 0) + 1;
      const snapshot = Object.fromEntries(TRUONG_NOI_DUNG.map((k) => [k, hien[k]]));
      const tep = await danhSachTep(db, 'cong_van_di', r.id);
      await tx.insert(congVanDiPhienBan).values({
        cong_van_di_id: r.id,
        phien_ban: pb,
        du_lieu: { ...snapshot, tep: tep.map((t) => ({ id: t.id, ten_goc: t.ten_goc })) },
        ly_do: d.y_kien,
        nguoi_dung_id: me.id,
      });
      await chuyen(tx, r.id, ['nhap', 'tra_lai'], { trang_thai: 'cho_duyet', phien_ban: pb, nguoi_trinh_id: me.id, ly_do_tra_lai: null });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'trinh_duyet', hien.trang_thai, 'cho_duyet', `Phiên bản ${pb}${d.y_kien ? ': ' + d.y_kien : ''}`);
      const nhan = await nguoiNhanTrinhDuyet(tx, QUYEN.CVDI_DUYET);
      await guiThongBao(tx, nhan, me.id, { tieuDe: `Trình duyệt hồ sơ: ${hien.trich_yeu}`, lienKet: lienKet(r.id), khoa: `trinh:cvdi${r.id}:pb${pb}` });
    });
    return { ok: true };
  });

  const canDuyet = async (req: FastifyRequest) => {
    const r = await layVaKiemTraXem(req);
    if (r.nguoi_lap_id === req.nguoiDung!.id) throw loi.khongCoQuyen('Không được tự duyệt hồ sơ do mình lập');
    return r;
  };

  app.post('/:id/duyet', { preHandler: canQuyen(QUYEN.CVDI_DUYET) }, async (req) => {
    const r = await canDuyet(req);
    const d = kiemTra(yKienSchema, req.body ?? {});
    const me = req.nguoiDung!;
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, ['cho_duyet'], { trang_thai: 'da_duyet', nguoi_duyet_id: me.id, duyet_luc: new Date() });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'duyet', 'cho_duyet', 'da_duyet', `Duyệt phiên bản ${r.phien_ban}${d.y_kien ? ': ' + d.y_kien : ''}`);
      await ghiNhatKy(tx, req, 'duyet_cong_van_di', { loai: 'cong_van_di', id: r.id, lyDo: `phiên bản ${r.phien_ban}` });
      await guiThongBao(tx, [r.nguoi_lap_id], me.id, { tieuDe: `Đã duyệt: ${r.trich_yeu}`, noiDung: d.y_kien, lienKet: lienKet(r.id), khoa: `duyet:cvdi${r.id}:pb${r.phien_ban}` });
      await guiThongBao(tx, await nguoiCoQuyen(tx, QUYEN.CVDI_PHAT_HANH), me.id, {
        tieuDe: `Chờ phát hành: ${r.trich_yeu}`, lienKet: lienKet(r.id), khoa: `cho_ph:cvdi${r.id}:pb${r.phien_ban}`,
      });
    });
    return { ok: true };
  });

  app.post('/:id/tra-lai', { preHandler: canQuyen(QUYEN.CVDI_DUYET) }, async (req) => {
    const r = await canDuyet(req);
    const d = kiemTra(lyDoSchema, req.body);
    const me = req.nguoiDung!;
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, ['cho_duyet'], { trang_thai: 'tra_lai', ly_do_tra_lai: d.ly_do });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'tra_lai', 'cho_duyet', 'tra_lai', d.ly_do);
      await ghiNhatKy(tx, req, 'tra_lai_cong_van_di', { loai: 'cong_van_di', id: r.id, lyDo: d.ly_do });
      await guiThongBao(tx, [r.nguoi_lap_id], me.id, { tieuDe: `Bị trả lại: ${r.trich_yeu}`, noiDung: d.ly_do, lienKet: lienKet(r.id), khoa: `tra_lai:cvdi${r.id}:pb${r.phien_ban}` });
    });
    return { ok: true };
  });

  /** Điều chỉnh sau khi đã duyệt (chưa phát hành): bắt buộc lý do, về nháp, phải duyệt lại. */
  app.post('/:id/dieu-chinh', { preHandler: canDangNhap }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const me = req.nguoiDung!;
    const laLap = r.nguoi_lap_id === me.id;
    if (!laLap && !me.quyen.has(QUYEN.CVDI_DUYET)) throw loi.khongCoQuyen();
    const d = kiemTra(lyDoSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, ['da_duyet'], { trang_thai: 'nhap', nguoi_duyet_id: null, duyet_luc: null });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'dieu_chinh', 'da_duyet', 'nhap', d.ly_do);
      await ghiNhatKy(tx, req, 'dieu_chinh_cong_van_di', { loai: 'cong_van_di', id: r.id, lyDo: d.ly_do });
      await guiThongBao(tx, [r.nguoi_lap_id, r.nguoi_duyet_id], me.id, { tieuDe: `Mở điều chỉnh: ${r.trich_yeu}`, noiDung: d.ly_do, lienKet: lienKet(r.id) });
    });
    return { ok: true };
  });

  app.post('/:id/phat-hanh', { preHandler: canQuyen(QUYEN.CVDI_PHAT_HANH) }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const d = kiemTra(phatHanhSchema, req.body);
    const me = req.nguoiDung!;
    const namPh = Number(d.ngay_phat_hanh.slice(0, 4));
    const [trung] = await db
      .select({ id: congVanDi.id })
      .from(congVanDi)
      .where(and(eq(congVanDi.nam_phat_hanh, namPh), eq(congVanDi.so_ky_hieu, d.so_ky_hieu)))
      .limit(1);
    if (trung) throw loi.trung(`Số, ký hiệu "${d.so_ky_hieu}" đã dùng trong năm ${namPh}`);
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, ['da_duyet'], { trang_thai: 'da_phat_hanh', so_ky_hieu: d.so_ky_hieu, ngay_phat_hanh: d.ngay_phat_hanh, nam_phat_hanh: namPh, nguoi_phat_hanh_id: me.id });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'phat_hanh', 'da_duyet', 'da_phat_hanh', `Số ${d.so_ky_hieu}, ngày ${d.ngay_phat_hanh}`);
      await ghiNhatKy(tx, req, 'phat_hanh_cong_van_di', { loai: 'cong_van_di', id: r.id, lyDo: d.so_ky_hieu });
      await guiThongBao(tx, [r.nguoi_lap_id], me.id, { tieuDe: `Đã phát hành: ${r.trich_yeu}`, noiDung: `Số ${d.so_ky_hieu}`, lienKet: lienKet(r.id), khoa: `ph:cvdi${r.id}` });
    });
    return { ok: true };
  });

  app.post('/:id/huy', { preHandler: canDangNhap }, async (req) => {
    const r = await layVaKiemTraXem(req);
    const me = req.nguoiDung!;
    const laLap = r.nguoi_lap_id === me.id;
    const duyet = me.quyen.has(QUYEN.CVDI_DUYET) && !laLap;
    const tu: TrangThaiCvdi[] = [
      ...(laLap ? (['nhap', 'tra_lai'] as const) : []),
      ...(duyet ? (['cho_duyet', 'da_duyet'] as const) : []),
    ];
    if (!tu.length) throw loi.khongCoQuyen();
    const d = kiemTra(lyDoSchema, req.body);
    await db.transaction(async (tx) => {
      await chuyen(tx, r.id, tu, { trang_thai: 'huy' });
      await ghiLichSu(tx, me.id, 'cong_van_di', r.id, 'huy', r.trang_thai, 'huy', d.ly_do);
      await ghiNhatKy(tx, req, 'huy_cong_van_di', { loai: 'cong_van_di', id: r.id, lyDo: d.ly_do });
      await guiThongBao(tx, [r.nguoi_lap_id], me.id, { tieuDe: `Đã hủy hồ sơ: ${r.trich_yeu}`, noiDung: d.ly_do, lienKet: lienKet(r.id) });
    });
    return { ok: true };
  });
};

export default routes;
