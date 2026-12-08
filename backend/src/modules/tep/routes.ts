/**
 * Tệp đính kèm: lưu ngoài thư mục web, tên ngẫu nhiên, kiểm tra magic bytes, sha256.
 * Tải xuống luôn kiểm tra quyền trên đối tượng cha (không có đường dẫn công khai).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LOAI_DOI_TUONG_TEP, QUYEN, type LoaiDoiTuongTep } from '@cfc/shared';
import { and, eq } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';
import { ghiNhatKy } from '../../core/ghi-nhan';
import { idTuThamSo, kiemTra } from '../../core/kiem-tra';
import { loi } from '../../core/loi';
import type { Db } from '../../database/client';
import { congVanDen, tepDinhKem } from '../../database/schema';
import { canDangNhap } from '../../plugins/xac-thuc';
import { coTheXemCvd } from '../cong-van-den/routes';
import { coTheXemCvdi, layCvdi } from '../cong-van-di/service';
import { TRANG_THAI_DANG_MO, layCongViec, quyenTrenCongViec } from '../cong-viec/service';
import { CFB_THEO_DUOI, DINH_DANG_CHO_PHEP, danhSachTep, lamSachTenTep } from './service';

const doiTuongSchema = z.object({
  doi_tuong: z.enum(LOAI_DOI_TUONG_TEP, 'Loại đối tượng không hợp lệ'),
  doi_tuong_id: z.coerce.number().int().positive(),
});

/** Quyền xem/sửa tệp theo đối tượng cha. Không xem được → 404 (không lộ sự tồn tại). */
async function quyenDoiTuong(db: Db, req: FastifyRequest, loai: LoaiDoiTuongTep, id: number) {
  const me = req.nguoiDung!;
  if (loai === 'cong_van_den') {
    const [cvd] = await db.select({ trang_thai: congVanDen.trang_thai }).from(congVanDen).where(eq(congVanDen.id, id)).limit(1);
    if (!cvd || !(await coTheXemCvd(db, req, id))) throw loi.khongTimThay();
    return { sua: me.quyen.has(QUYEN.CVD_TIEP_NHAN) && !['hoan_thanh', 'luu_tham_khao'].includes(cvd.trang_thai) };
  }
  if (loai === 'cong_viec') {
    const cv = await layCongViec(db, id).catch(() => null);
    if (!cv) throw loi.khongTimThay();
    const q = await quyenTrenCongViec(db, req, cv);
    if (!q.xem) throw loi.khongTimThay();
    return { sua: (q.laPhuTrach || q.laPhoiHop || q.laNguoiGiao) && TRANG_THAI_DANG_MO.includes(cv.trang_thai) };
  }
  const cvdi = await layCvdi(db, id).catch(() => null);
  if (!cvdi || !coTheXemCvdi(req, cvdi)) throw loi.khongTimThay();
  return { sua: cvdi.nguoi_lap_id === me.id && ['nhap', 'tra_lai'].includes(cvdi.trang_thai) };
}

const routes: FastifyPluginAsync = async (app) => {
  const db = app.db;
  const thuMucGoc = path.resolve(app.env.UPLOAD_DIR);

  app.get('/', { preHandler: canDangNhap }, async (req) => {
    const q = kiemTra(doiTuongSchema, req.query);
    await quyenDoiTuong(db, req, q.doi_tuong, q.doi_tuong_id);
    return { du_lieu: await danhSachTep(db, q.doi_tuong, q.doi_tuong_id) };
  });

  app.post('/', { preHandler: canDangNhap, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, rep) => {
    const q = kiemTra(doiTuongSchema, req.query);
    const { sua } = await quyenDoiTuong(db, req, q.doi_tuong, q.doi_tuong_id);
    if (!sua) throw loi.khongCoQuyen('Bạn không được đính kèm tệp vào hồ sơ này ở trạng thái hiện tại');
    const file = await req.file();
    if (!file) throw loi.duLieu('Chưa chọn tệp');
    const buf = await file.toBuffer(); // giới hạn dung lượng do @fastify/multipart chặn (413)
    if (!buf.length) throw loi.duLieu('Tệp rỗng');
    const tenGoc = lamSachTenTep(file.filename);
    const duoi = (tenGoc.split('.').pop() ?? '').toLowerCase();
    const loaiThat = await fileTypeFromBuffer(buf);
    let mime: string | null = null;
    let duoiLuu = '';
    if (loaiThat && DINH_DANG_CHO_PHEP[loaiThat.ext]?.duoi.includes(duoi)) {
      mime = DINH_DANG_CHO_PHEP[loaiThat.ext]!.mime;
      duoiLuu = loaiThat.ext;
    } else if (loaiThat?.ext === 'cfb' && CFB_THEO_DUOI[duoi]) {
      mime = CFB_THEO_DUOI[duoi]!;
      duoiLuu = duoi;
    }
    if (!mime) throw loi.duLieu('Chỉ chấp nhận PDF, Word (.doc, .docx), Excel (.xls, .xlsx), ảnh JPG/PNG; nội dung tệp phải đúng định dạng');

    const now = new Date();
    const tuongDoi = path.join(String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, '0'), `${crypto.randomUUID()}.${duoiLuu}`);
    const tuyetDoi = path.join(thuMucGoc, tuongDoi);
    await fs.promises.mkdir(path.dirname(tuyetDoi), { recursive: true, mode: 0o750 });
    await fs.promises.writeFile(tuyetDoi, buf, { mode: 0o640, flag: 'wx' });
    try {
      const id = await db.transaction(async (tx) => {
        const [r] = await tx
          .insert(tepDinhKem)
          .values({
            doi_tuong: q.doi_tuong,
            doi_tuong_id: q.doi_tuong_id,
            ten_goc: tenGoc,
            duong_dan: tuongDoi.split(path.sep).join('/'),
            mime,
            kich_thuoc: buf.length,
            sha256: crypto.createHash('sha256').update(buf).digest('hex'),
            nguoi_tai_len_id: req.nguoiDung!.id,
          })
          .$returningId();
        await ghiNhatKy(tx, req, 'tai_len_tep', { loai: q.doi_tuong, id: q.doi_tuong_id, lyDo: tenGoc });
        return r!.id;
      });
      return rep.status(201).send({ id });
    } catch (e) {
      await fs.promises.unlink(tuyetDoi).catch(() => undefined);
      throw e;
    }
  });

  const layTep = async (req: FastifyRequest) => {
    const id = idTuThamSo((req.params as { id: string }).id);
    const [t] = await db.select().from(tepDinhKem).where(and(eq(tepDinhKem.id, id), eq(tepDinhKem.da_xoa, false))).limit(1);
    if (!t) throw loi.khongTimThay('Không tìm thấy tệp');
    const quyen = await quyenDoiTuong(db, req, t.doi_tuong, t.doi_tuong_id);
    return { t, quyen };
  };

  app.get('/:id/tai-ve', { preHandler: canDangNhap }, async (req, rep) => {
    const { t } = await layTep(req);
    const tuyetDoi = path.resolve(thuMucGoc, t.duong_dan);
    if (!tuyetDoi.startsWith(thuMucGoc + path.sep)) throw loi.khongTimThay();
    if (!fs.existsSync(tuyetDoi)) {
      req.log.error({ tep: t.id }, 'Tệp đính kèm mất trên đĩa');
      throw loi.khongTimThay('Tệp không còn trên máy chủ. Vui lòng báo quản trị');
    }
    await ghiNhatKy(db, req, 'tai_ve_tep', { loai: t.doi_tuong, id: t.doi_tuong_id, lyDo: `tệp #${t.id}` });
    const xemTrucTiep = (req.query as { xem?: string }).xem === '1' && /^(application\/pdf|image\/)/.test(t.mime);
    rep.header('Content-Type', t.mime);
    rep.header('X-Content-Type-Options', 'nosniff');
    rep.header('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    rep.header(
      'Content-Disposition',
      `${xemTrucTiep ? 'inline' : 'attachment'}; filename="tep.${t.duong_dan.split('.').pop()}"; filename*=UTF-8''${encodeURIComponent(t.ten_goc)}`,
    );
    return rep.send(fs.createReadStream(tuyetDoi));
  });

  /** Xóa mềm (giữ tệp trên đĩa để truy vết). */
  app.delete('/:id', { preHandler: canDangNhap }, async (req) => {
    const { t, quyen } = await layTep(req);
    if (!quyen.sua) throw loi.khongCoQuyen('Không được xóa tệp ở trạng thái hiện tại');
    if (t.nguoi_tai_len_id !== req.nguoiDung!.id) throw loi.khongCoQuyen('Chỉ người tải lên được xóa tệp');
    await db.transaction(async (tx) => {
      await tx.update(tepDinhKem).set({ da_xoa: true }).where(eq(tepDinhKem.id, t.id));
      await ghiNhatKy(tx, req, 'xoa_tep', { loai: t.doi_tuong, id: t.doi_tuong_id, lyDo: t.ten_goc });
    });
    return { ok: true };
  });
};

export default routes;
