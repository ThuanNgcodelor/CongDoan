import { dangNhapSchema, doiMatKhauSchema, type PhienDangNhap } from '@cfc/shared';
import argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { ghiNhatKy } from '../../core/ghi-nhan';
import { kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import { nguoiDung } from '../../database/schema';
import { COOKIE, canDangNhap, taiNguoiDung } from '../../plugins/xac-thuc';

export const ARGON2_OPTS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
const SAI_TOI_DA = 5;
const KHOA_GIAY = 15 * 60;
let hashGia: string | null = null;

export async function bamMatKhau(mk: string) {
  return argon2.hash(mk, ARGON2_OPTS);
}

const routes: FastifyPluginAsync = async (app) => {
  const env = app.env;
  const coBase = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'strict' as const };

  const datCookie = (rep: FastifyReply, t: { access: string; refresh?: string; csrf?: string }) => {
    rep.setCookie(COOKIE.access, t.access, { ...coBase, path: '/api', maxAge: env.JWT_ACCESS_EXPIRES_SEC });
    if (t.refresh) rep.setCookie(COOKIE.refresh, t.refresh, { ...coBase, path: '/api/v1/auth', maxAge: env.JWT_REFRESH_EXPIRES_SEC });
    // CSRF token: JS đọc được để gửi qua header X-CSRF-Token (đối chiếu với giá trị trong phiên ở server)
    if (t.csrf) rep.setCookie(COOKIE.csrf, t.csrf, { ...coBase, httpOnly: false, path: '/', maxAge: env.JWT_REFRESH_EXPIRES_SEC });
  };
  const xoaCookie = (rep: FastifyReply) => {
    rep.clearCookie(COOKIE.access, { ...coBase, path: '/api' });
    rep.clearCookie(COOKIE.refresh, { ...coBase, path: '/api/v1/auth' });
    rep.clearCookie(COOKIE.csrf, { ...coBase, httpOnly: false, path: '/' });
  };

  const thongTinPhien = async (uid: number): Promise<PhienDangNhap> => {
    const t = await taiNguoiDung(app, uid);
    if (!t) throw loi.chuaDangNhap();
    return {
      id: t.nd.id,
      ten_dang_nhap: t.nd.ten_dang_nhap,
      ho_ten: t.nd.ho_ten,
      chuc_vu: t.nd.chuc_vu,
      phai_doi_mat_khau: t.nd.phai_doi_mat_khau,
      vai_tro: t.vai_tro,
      quyen: [...t.quyen],
    };
  };

  app.post(
    '/dang-nhap',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    async (req, rep) => {
      const { ten_dang_nhap, mat_khau } = kiemTra(dangNhapSchema, req.body);
      const khoaSai = `dang_nhap_sai:${ten_dang_nhap}`;
      let soSai = 0;
      try {
        soSai = Number((await app.redis.get(khoaSai)) ?? 0);
      } catch {
        throw loi.dichVu();
      }
      if (soSai >= SAI_TOI_DA) {
        throw loi.quaNhieu('Tài khoản tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau 15 phút');
      }
      const [nd] = await app.db.select().from(nguoiDung).where(eq(nguoiDung.ten_dang_nhap, ten_dang_nhap)).limit(1);
      // Luôn chạy verify (kể cả khi không có tài khoản) để không lộ tài khoản qua thời gian phản hồi
      hashGia ??= await bamMatKhau('khong-ton-tai-' + Math.random());
      const dung = await argon2.verify(nd?.mat_khau_hash ?? hashGia, mat_khau).catch(() => false);
      if (!nd || !dung || nd.trang_thai !== 'hoat_dong') {
        await app.redis.multi().incr(khoaSai).expire(khoaSai, KHOA_GIAY).exec().catch(() => undefined);
        await ghiNhatKy(app.db, req, 'dang_nhap_that_bai', { loai: 'nguoi_dung', id: nd?.id ?? null, lyDo: ten_dang_nhap });
        throw loi.chuaDangNhap('Tên đăng nhập hoặc mật khẩu không đúng');
      }
      await app.redis.del(khoaSai).catch(() => undefined);
      const t = await app.phien.tao(nd.id, req.headers['user-agent']?.slice(0, 200) ?? null);
      datCookie(rep, t);
      await app.db.update(nguoiDung).set({ dang_nhap_cuoi: new Date() }).where(eq(nguoiDung.id, nd.id));
      await ghiNhatKy(app.db, req, 'dang_nhap', { loai: 'nguoi_dung', id: nd.id });
      return { nguoi_dung: await thongTinPhien(nd.id) };
    },
  );

  app.post('/lam-moi', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, rep) => {
    const token = req.cookies[COOKIE.refresh];
    if (!token) throw loi.chuaDangNhap();
    try {
      const kq = await app.phien.lamMoi(token);
      datCookie(rep, kq.loai === 'xoay' ? { access: kq.access, refresh: kq.refresh } : { access: kq.access });
      return { ok: true };
    } catch (e) {
      xoaCookie(rep);
      throw e;
    }
  });

  app.post('/dang-xuat', async (req, rep) => {
    if (req.nguoiDung) {
      await app.phien.thuHoi(req.nguoiDung.sid, req.nguoiDung.id);
      await ghiNhatKy(app.db, req, 'dang_xuat', { loai: 'nguoi_dung', id: req.nguoiDung.id });
    }
    xoaCookie(rep);
    return { ok: true };
  });

  app.get('/toi', { preHandler: canDangNhap }, async (req) => ({ nguoi_dung: await thongTinPhien(req.nguoiDung!.id) }));

  app.post('/doi-mat-khau', { preHandler: canDangNhap, config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req) => {
    const { mat_khau_cu, mat_khau_moi } = kiemTra(doiMatKhauSchema, req.body);
    const uid = req.nguoiDung!.id;
    const [nd] = await app.db.select().from(nguoiDung).where(eq(nguoiDung.id, uid)).limit(1);
    if (!nd || !(await argon2.verify(nd.mat_khau_hash, mat_khau_cu).catch(() => false))) {
      throw loi.duLieu('Mật khẩu hiện tại không đúng', { truong: { mat_khau_cu: 'Mật khẩu hiện tại không đúng' } });
    }
    if (mat_khau_cu === mat_khau_moi) throw loi.duLieu('Mật khẩu mới phải khác mật khẩu hiện tại');
    await app.db.update(nguoiDung).set({ mat_khau_hash: await bamMatKhau(mat_khau_moi), phai_doi_mat_khau: false }).where(eq(nguoiDung.id, uid));
    await app.phien.thuHoiTatCa(uid, req.nguoiDung!.sid); // đăng xuất các thiết bị khác
    await ghiNhatKy(app.db, req, 'doi_mat_khau', { loai: 'nguoi_dung', id: uid });
    return { nguoi_dung: await thongTinPhien(uid) };
  });
};

export default routes;
