/** Quản trị: người dùng, vai trò & quyền, cấu hình, nhật ký, danh bạ chọn người. */
import {
  DANH_SACH_QUYEN,
  QUYEN,
  cauHinhSchema,
  datLaiMatKhauSchema,
  laMaQuyenHopLe,
  nguoiDungSuaSchema,
  nguoiDungTaoSchema,
  phanTrangSchema,
  vaiTroSchema,
} from '@cfc/shared';
import { count, desc, eq, inArray, like, or } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { ghiNhatKy } from '../../core/ghi-nhan';
import { idTuThamSo, kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import { docCauHinh, layTomTat, ngayGio } from '../../core/nguoi-dung';
import { cauHinh, nguoiDung, nguoiDungVaiTro, nhatKy, vaiTro, vaiTroQuyen } from '../../database/schema';
import { canDangNhap, canQuyen, taiNguoiDung } from '../../plugins/xac-thuc';
import { bamMatKhau } from '../auth/routes';

const escLike = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;

  // ───── Danh bạ: mọi người đã đăng nhập dùng để chọn người phụ trách/phối hợp ─────
  app.get('/danh-ba', { preHandler: canDangNhap }, async () => {
    const rows = await db
      .select({ id: nguoiDung.id, ho_ten: nguoiDung.ho_ten, chuc_vu: nguoiDung.chuc_vu })
      .from(nguoiDung)
      .where(eq(nguoiDung.trang_thai, 'hoat_dong'))
      .orderBy(nguoiDung.ho_ten);
    return { du_lieu: rows };
  });

  // ───── Cấu hình ─────
  app.get('/cau-hinh', { preHandler: canDangNhap }, async () => {
    const ten = await docCauHinh<string>(db, 'ten_don_vi');
    const duyet = await docCauHinh<number>(db, 'nguoi_duyet_mac_dinh_id');
    const m = await layTomTat(db, [duyet]);
    return { ten_don_vi: ten, nguoi_duyet_mac_dinh: duyet ? (m.get(duyet) ?? null) : null };
  });

  app.put('/cau-hinh', { preHandler: canQuyen(QUYEN.QT_CAU_HINH) }, async (req) => {
    const d = kiemTra(cauHinhSchema, req.body);
    if (d.nguoi_duyet_mac_dinh_id) {
      const t = await taiNguoiDung(app, d.nguoi_duyet_mac_dinh_id);
      if (!t) throw loi.duLieu('Người duyệt không tồn tại hoặc đã bị khóa');
      if (!t.quyen.has(QUYEN.CV_DUYET) && !t.quyen.has(QUYEN.CVDI_DUYET)) {
        throw loi.duLieu('Người được chọn chưa có quyền duyệt. Hãy gán vai trò có quyền duyệt trước');
      }
    }
    const cu = {
      ten_don_vi: await docCauHinh(db, 'ten_don_vi'),
      nguoi_duyet_mac_dinh_id: await docCauHinh(db, 'nguoi_duyet_mac_dinh_id'),
    };
    await db.transaction(async (tx) => {
      for (const [khoa, gia_tri] of Object.entries(d)) {
        await tx
          .insert(cauHinh)
          .values({ khoa, gia_tri, cap_nhat_boi: req.nguoiDung!.id })
          .onDuplicateKeyUpdate({ set: { gia_tri, cap_nhat_boi: req.nguoiDung!.id } });
      }
      await ghiNhatKy(tx, req, 'cap_nhat_cau_hinh', { loai: 'cau_hinh', thayDoi: { truoc: cu, sau: d } });
    });
    return { ok: true };
  });

  // ───── Quyền & vai trò ─────
  app.get('/quyen', { preHandler: canQuyen(QUYEN.QT_VAI_TRO, QUYEN.QT_NGUOI_DUNG) }, async () => ({ du_lieu: DANH_SACH_QUYEN }));

  app.get('/vai-tro', { preHandler: canQuyen(QUYEN.QT_VAI_TRO, QUYEN.QT_NGUOI_DUNG) }, async () => {
    const vts = await db.select().from(vaiTro).orderBy(vaiTro.id);
    const qs = await db.select().from(vaiTroQuyen);
    const sl = await db
      .select({ vai_tro_id: nguoiDungVaiTro.vai_tro_id, n: count() })
      .from(nguoiDungVaiTro)
      .groupBy(nguoiDungVaiTro.vai_tro_id);
    return {
      du_lieu: vts.map((v) => ({
        id: v.id,
        ma: v.ma,
        ten: v.ten,
        mo_ta: v.mo_ta,
        quyen: qs.filter((q) => q.vai_tro_id === v.id).map((q) => q.quyen),
        so_nguoi_dung: sl.find((s) => s.vai_tro_id === v.id)?.n ?? 0,
      })),
    };
  });

  const luuQuyen = async (tx: Parameters<Parameters<typeof db.transaction>[0]>[0], vaiTroId: number, quyen: string[]) => {
    const sai = quyen.filter((q) => !laMaQuyenHopLe(q));
    if (sai.length) throw loi.duLieu(`Mã quyền không hợp lệ: ${sai.join(', ')}`);
    await tx.delete(vaiTroQuyen).where(eq(vaiTroQuyen.vai_tro_id, vaiTroId));
    const ds = [...new Set(quyen)];
    if (ds.length) await tx.insert(vaiTroQuyen).values(ds.map((q) => ({ vai_tro_id: vaiTroId, quyen: q })));
  };

  app.post('/vai-tro', { preHandler: canQuyen(QUYEN.QT_VAI_TRO) }, async (req, rep) => {
    const d = kiemTra(vaiTroSchema, req.body);
    const id = await db.transaction(async (tx) => {
      const [r] = await tx.insert(vaiTro).values({ ma: d.ma, ten: d.ten, mo_ta: d.mo_ta }).$returningId();
      await luuQuyen(tx, r!.id, d.quyen);
      await ghiNhatKy(tx, req, 'tao_vai_tro', { loai: 'vai_tro', id: r!.id, thayDoi: d });
      return r!.id;
    });
    return rep.status(201).send({ id });
  });

  app.put('/vai-tro/:id', { preHandler: canQuyen(QUYEN.QT_VAI_TRO) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(vaiTroSchema, req.body);
    const [cu] = await db.select().from(vaiTro).where(eq(vaiTro.id, id)).limit(1);
    if (!cu) throw loi.khongTimThay();
    const quyenCu = (await db.select().from(vaiTroQuyen).where(eq(vaiTroQuyen.vai_tro_id, id))).map((q) => q.quyen);
    await db.transaction(async (tx) => {
      await tx.update(vaiTro).set({ ten: d.ten, mo_ta: d.mo_ta }).where(eq(vaiTro.id, id));
      await luuQuyen(tx, id, d.quyen);
      await ghiNhatKy(tx, req, 'sua_vai_tro', { loai: 'vai_tro', id, thayDoi: { quyen_truoc: quyenCu, quyen_sau: d.quyen, ten: d.ten } });
    });
    return { ok: true };
  });

  app.delete('/vai-tro/:id', { preHandler: canQuyen(QUYEN.QT_VAI_TRO) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(nguoiDungVaiTro).where(eq(nguoiDungVaiTro.vai_tro_id, id));
    if (n > 0) throw loi.trangThai('Vai trò đang được gán cho người dùng, không thể xóa');
    await db.transaction(async (tx) => {
      await tx.delete(vaiTro).where(eq(vaiTro.id, id));
      await ghiNhatKy(tx, req, 'xoa_vai_tro', { loai: 'vai_tro', id });
    });
    return { ok: true };
  });

  // ───── Người dùng ─────
  app.get('/nguoi-dung', { preHandler: canQuyen(QUYEN.QT_NGUOI_DUNG) }, async (req) => {
    const q = kiemTra(phanTrangSchema, req.query);
    const dk = q.tu_khoa ? or(like(nguoiDung.ho_ten, escLike(q.tu_khoa)), like(nguoiDung.ten_dang_nhap, escLike(q.tu_khoa))) : undefined;
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(nguoiDung).where(dk);
    const rows = await db
      .select()
      .from(nguoiDung)
      .where(dk)
      .orderBy(nguoiDung.ho_ten)
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    const gan = rows.length
      ? await db
          .select({ nguoi_dung_id: nguoiDungVaiTro.nguoi_dung_id, id: vaiTro.id, ten: vaiTro.ten })
          .from(nguoiDungVaiTro)
          .innerJoin(vaiTro, eq(vaiTro.id, nguoiDungVaiTro.vai_tro_id))
          .where(inArray(nguoiDungVaiTro.nguoi_dung_id, rows.map((r) => r.id)))
      : [];
    return {
      du_lieu: rows.map((r) => ({
        id: r.id,
        ten_dang_nhap: r.ten_dang_nhap,
        ho_ten: r.ho_ten,
        email: r.email,
        chuc_vu: r.chuc_vu,
        trang_thai: r.trang_thai,
        phai_doi_mat_khau: r.phai_doi_mat_khau,
        dang_nhap_cuoi: ngayGio(r.dang_nhap_cuoi),
        vai_tro: gan.filter((g) => g.nguoi_dung_id === r.id).map((g) => ({ id: g.id, ten: g.ten })),
      })),
      tong,
      trang: q.trang,
      so_dong: q.so_dong,
    };
  });

  const kiemTraVaiTro = async (ids: number[]) => {
    if (!ids.length) return;
    const r = await db.select({ id: vaiTro.id }).from(vaiTro).where(inArray(vaiTro.id, ids));
    if (r.length !== new Set(ids).size) throw loi.duLieu('Có vai trò không tồn tại');
  };

  app.post('/nguoi-dung', { preHandler: canQuyen(QUYEN.QT_NGUOI_DUNG) }, async (req, rep) => {
    const d = kiemTra(nguoiDungTaoSchema, req.body);
    await kiemTraVaiTro(d.vai_tro_ids);
    const hash = await bamMatKhau(d.mat_khau);
    const id = await db.transaction(async (tx) => {
      const [r] = await tx
        .insert(nguoiDung)
        .values({ ten_dang_nhap: d.ten_dang_nhap, ho_ten: d.ho_ten, email: d.email, chuc_vu: d.chuc_vu, mat_khau_hash: hash, phai_doi_mat_khau: true })
        .$returningId();
      if (d.vai_tro_ids.length) {
        await tx.insert(nguoiDungVaiTro).values([...new Set(d.vai_tro_ids)].map((v) => ({ nguoi_dung_id: r!.id, vai_tro_id: v })));
      }
      await ghiNhatKy(tx, req, 'tao_nguoi_dung', { loai: 'nguoi_dung', id: r!.id, thayDoi: { ten_dang_nhap: d.ten_dang_nhap, vai_tro_ids: d.vai_tro_ids } });
      return r!.id;
    });
    return rep.status(201).send({ id });
  });

  app.put('/nguoi-dung/:id', { preHandler: canQuyen(QUYEN.QT_NGUOI_DUNG) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(nguoiDungSuaSchema, req.body);
    if (id === req.nguoiDung!.id && d.trang_thai === 'khoa') throw loi.duLieu('Không thể tự khóa tài khoản của mình');
    await kiemTraVaiTro(d.vai_tro_ids);
    const [cu] = await db.select().from(nguoiDung).where(eq(nguoiDung.id, id)).limit(1);
    if (!cu) throw loi.khongTimThay();
    const vtCu = (await db.select().from(nguoiDungVaiTro).where(eq(nguoiDungVaiTro.nguoi_dung_id, id))).map((v) => v.vai_tro_id).sort();
    const vtMoi = [...new Set(d.vai_tro_ids)].sort();
    await db.transaction(async (tx) => {
      await tx.update(nguoiDung).set({ ho_ten: d.ho_ten, email: d.email, chuc_vu: d.chuc_vu, trang_thai: d.trang_thai }).where(eq(nguoiDung.id, id));
      await tx.delete(nguoiDungVaiTro).where(eq(nguoiDungVaiTro.nguoi_dung_id, id));
      if (vtMoi.length) await tx.insert(nguoiDungVaiTro).values(vtMoi.map((v) => ({ nguoi_dung_id: id, vai_tro_id: v })));
      await ghiNhatKy(tx, req, 'sua_nguoi_dung', {
        loai: 'nguoi_dung',
        id,
        thayDoi: { trang_thai: [cu.trang_thai, d.trang_thai], vai_tro: [vtCu, vtMoi], chuc_vu: [cu.chuc_vu, d.chuc_vu] },
      });
    });
    if (d.trang_thai === 'khoa') await app.phien.thuHoiTatCa(id);
    return { ok: true };
  });

  app.post('/nguoi-dung/:id/dat-lai-mat-khau', { preHandler: canQuyen(QUYEN.QT_NGUOI_DUNG) }, async (req) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const d = kiemTra(datLaiMatKhauSchema, req.body);
    const [cu] = await db.select({ id: nguoiDung.id }).from(nguoiDung).where(eq(nguoiDung.id, id)).limit(1);
    if (!cu) throw loi.khongTimThay();
    await db.update(nguoiDung).set({ mat_khau_hash: await bamMatKhau(d.mat_khau_moi), phai_doi_mat_khau: true }).where(eq(nguoiDung.id, id));
    await app.phien.thuHoiTatCa(id);
    await ghiNhatKy(db, req, 'dat_lai_mat_khau', { loai: 'nguoi_dung', id });
    return { ok: true };
  });

  // ───── Nhật ký ─────
  app.get('/nhat-ky', { preHandler: canQuyen(QUYEN.QT_NHAT_KY) }, async (req) => {
    const q = kiemTra(phanTrangSchema, req.query);
    const dk = q.tu_khoa ? or(like(nhatKy.hanh_dong, escLike(q.tu_khoa)), like(nhatKy.doi_tuong, escLike(q.tu_khoa))) : undefined;
    const [{ tong } = { tong: 0 }] = await db.select({ tong: count() }).from(nhatKy).where(dk);
    const rows = await db
      .select()
      .from(nhatKy)
      .where(dk)
      .orderBy(desc(nhatKy.id))
      .limit(q.so_dong)
      .offset((q.trang - 1) * q.so_dong);
    const m = await layTomTat(db, rows.map((r) => r.nguoi_dung_id));
    return {
      du_lieu: rows.map((r) => ({
        id: r.id,
        hanh_dong: r.hanh_dong,
        doi_tuong: r.doi_tuong,
        doi_tuong_id: r.doi_tuong_id,
        ly_do: r.ly_do,
        thay_doi: r.thay_doi,
        ip: r.ip,
        tao_luc: ngayGio(r.tao_luc),
        nguoi: r.nguoi_dung_id ? (m.get(r.nguoi_dung_id) ?? null) : null,
      })),
      tong,
      trang: q.trang,
      so_dong: q.so_dong,
    };
  });

};

export default routes;
