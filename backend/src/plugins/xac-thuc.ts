/**
 * Xác thực + CSRF + kiểm tra Origin cho mọi yêu cầu /api.
 * Quyền được đọc lại từ CSDL ở mỗi yêu cầu ⇒ đổi vai trò/khóa tài khoản có hiệu lực ngay.
 */
import type { MaQuyen } from '@cfc/shared';
import { eq } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { loi } from '../core/loi';
import { nguoiDung, nguoiDungVaiTro, vaiTro, vaiTroQuyen } from '../database/schema';

export interface NguoiDungYeuCau {
  id: number;
  sid: string;
  ten_dang_nhap: string;
  ho_ten: string;
  chuc_vu: string | null;
  phai_doi_mat_khau: boolean;
  vai_tro: string[];
  quyen: Set<MaQuyen>;
}

declare module 'fastify' {
  interface FastifyRequest {
    nguoiDung: NguoiDungYeuCau | null;
  }
}

export const COOKIE = { access: 'cd_at', refresh: 'cd_rt', csrf: 'cd_csrf' } as const;
const PHUONG_THUC_AN_TOAN = new Set(['GET', 'HEAD', 'OPTIONS']);
/** Đường dẫn được miễn CSRF header (chưa có phiên); vẫn kiểm tra Origin. */
const MIEN_CSRF = new Set(['/api/v1/auth/dang-nhap', '/api/v1/auth/lam-moi']);

export async function taiNguoiDung(app: FastifyInstance, uid: number) {
  const [nd] = await app.db.select().from(nguoiDung).where(eq(nguoiDung.id, uid)).limit(1);
  if (!nd || nd.trang_thai !== 'hoat_dong') return null;
  const rows = await app.db
    .select({ ma: vaiTro.ma, quyen: vaiTroQuyen.quyen })
    .from(nguoiDungVaiTro)
    .innerJoin(vaiTro, eq(vaiTro.id, nguoiDungVaiTro.vai_tro_id))
    .leftJoin(vaiTroQuyen, eq(vaiTroQuyen.vai_tro_id, vaiTro.id))
    .where(eq(nguoiDungVaiTro.nguoi_dung_id, uid));
  return {
    nd,
    vai_tro: [...new Set(rows.map((r) => r.ma))],
    quyen: new Set(rows.map((r) => r.quyen).filter((q): q is string => !!q)) as Set<MaQuyen>,
  };
}

export default fp(async (app) => {
  app.decorateRequest('nguoiDung', null);
  const origins = new Set([new URL(app.env.APP_URL).origin]);

  app.addHook('onRequest', async (req) => {
    if (!req.url.startsWith('/api/')) return;
    const path = req.url.split('?')[0] ?? '';

    if (!PHUONG_THUC_AN_TOAN.has(req.method)) {
      // Kiểm tra Origin (nếu trình duyệt gửi) – chặn yêu cầu chéo trang
      const origin = req.headers.origin;
      if (origin && !origins.has(origin)) throw loi.csrf();
    }

    const token = req.cookies[COOKIE.access];
    if (!token) return;
    let xt;
    try {
      xt = await app.phien.xacThucAccess(token);
    } catch (e) {
      if (MIEN_CSRF.has(path)) return; // đăng nhập/làm mới không cần access hợp lệ
      throw e;
    }
    if (!PHUONG_THUC_AN_TOAN.has(req.method) && !MIEN_CSRF.has(path)) {
      const h = req.headers['x-csrf-token'];
      if (!app.phien.kiemTraCsrf(xt.phien, typeof h === 'string' ? h : undefined)) throw loi.csrf();
    }
    const t = await taiNguoiDung(app, xt.uid);
    if (!t) {
      await app.phien.thuHoiTatCa(xt.uid);
      throw loi.chuaDangNhap('Tài khoản đã bị khóa hoặc không tồn tại');
    }
    req.nguoiDung = {
      id: t.nd.id,
      sid: xt.sid,
      ten_dang_nhap: t.nd.ten_dang_nhap,
      ho_ten: t.nd.ho_ten,
      chuc_vu: t.nd.chuc_vu,
      phai_doi_mat_khau: t.nd.phai_doi_mat_khau,
      vai_tro: t.vai_tro,
      quyen: t.quyen,
    };
  });
});

/** preHandler: bắt buộc đăng nhập. Tài khoản phải đổi mật khẩu chỉ được gọi API tài khoản. */
export async function canDangNhap(req: FastifyRequest, _rep: FastifyReply) {
  if (!req.nguoiDung) throw loi.chuaDangNhap();
  if (req.nguoiDung.phai_doi_mat_khau && !req.url.startsWith('/api/v1/auth/')) {
    throw loi.khongCoQuyen('Bạn cần đổi mật khẩu trước khi sử dụng hệ thống');
  }
}

/** preHandler: cần ÍT NHẤT MỘT trong các quyền. */
export function canQuyen(...quyen: MaQuyen[]) {
  return async (req: FastifyRequest, rep: FastifyReply) => {
    await canDangNhap(req, rep);
    if (!quyen.some((q) => req.nguoiDung!.quyen.has(q))) throw loi.khongCoQuyen();
  };
}

export const coQuyen = (req: FastifyRequest, q: MaQuyen) => !!req.nguoiDung?.quyen.has(q);
