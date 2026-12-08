/**
 * Nhắc hạn công việc: định kỳ gửi thông báo "sắp đến hạn" (còn ≤ 1 ngày) và "quá hạn" cho người phụ trách.
 * - Khóa chống trùng theo (công việc, hạn) ⇒ mỗi mốc chỉ nhắc một lần; đổi hạn thì nhắc lại theo hạn mới.
 * - Khóa Redis (SET NX) để nhiều tiến trình không chạy chồng nhau.
 * - Không đổi trạng thái công việc (quá hạn chỉ là chỉ báo).
 */
import { homNayVN } from '@cfc/shared';
import { and, inArray, isNotNull, lte } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { guiThongBao } from '../../core/ghi-nhan';
import { congViec } from '../../database/schema';
import { TRANG_THAI_DANG_MO } from './service';

const CHU_KY_MS = 30 * 60 * 1000;

const congNgay = (d: string, n: number) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

export async function chayNhacHan(app: FastifyInstance, now = new Date()) {
  const homNay = homNayVN(now);
  const rows = await app.db
    .select({ id: congViec.id, tieu_de: congViec.tieu_de, han: congViec.han_hoan_thanh, pt: congViec.nguoi_phu_trach_id, giao: congViec.nguoi_giao_id })
    .from(congViec)
    .where(
      and(
        isNotNull(congViec.han_hoan_thanh),
        lte(congViec.han_hoan_thanh, congNgay(homNay, 1)),
        inArray(congViec.trang_thai, TRANG_THAI_DANG_MO.filter((t) => t !== 'cho_duyet')),
      ),
    );
  let soLuong = 0;
  for (const r of rows) {
    const quaHan = r.han! < homNay;
    await guiThongBao(app.db, quaHan ? [r.pt, r.giao] : [r.pt], null, {
      tieuDe: quaHan ? `Quá hạn: ${r.tieu_de}` : `Sắp đến hạn (${r.han}): ${r.tieu_de}`,
      lienKet: `/cong-viec/${r.id}`,
      khoa: `${quaHan ? 'qua_han' : 'sap_han'}:cv${r.id}:${r.han}`,
    });
    soLuong++;
  }
  return soLuong;
}

/** Bắt đầu chạy định kỳ; trả về hàm dừng. */
export function batDauNhacHan(app: FastifyInstance): () => void {
  let dangChay = false;
  const lan = async () => {
    if (dangChay) return;
    dangChay = true;
    try {
      const khoa = await app.redis.set('khoa:nhac_han', String(process.pid), 'EX', 25 * 60, 'NX').catch(() => null);
      if (khoa !== 'OK') return;
      const n = await chayNhacHan(app);
      app.log.info({ soCongViec: n }, 'Đã chạy nhắc hạn công việc');
    } catch (e) {
      app.log.warn({ err: e }, 'Nhắc hạn công việc lỗi, sẽ thử lại ở chu kỳ sau');
    } finally {
      dangChay = false;
    }
  };
  const t0 = setTimeout(lan, 60_000);
  const t = setInterval(lan, CHU_KY_MS);
  t0.unref();
  t.unref();
  return () => {
    clearTimeout(t0);
    clearInterval(t);
  };
}
