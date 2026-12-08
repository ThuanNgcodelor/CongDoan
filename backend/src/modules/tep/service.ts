import type { LoaiDoiTuongTep, TepDinhKem } from '@cfc/shared';
import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../../database/client';
import { tepDinhKem } from '../../database/schema';
import { layTomTat, ngayGio } from '../../core/nguoi-dung';

/** Danh sách tệp (chưa xóa) của một đối tượng – không trả đường dẫn lưu trữ. */
export async function danhSachTep(db: Db, loai: LoaiDoiTuongTep, id: number): Promise<TepDinhKem[]> {
  const rows = await db
    .select()
    .from(tepDinhKem)
    .where(and(eq(tepDinhKem.doi_tuong, loai), eq(tepDinhKem.doi_tuong_id, id), eq(tepDinhKem.da_xoa, false)))
    .orderBy(asc(tepDinhKem.id));
  const m = await layTomTat(db, rows.map((r) => r.nguoi_tai_len_id));
  return rows.map((r) => ({
    id: r.id,
    ten_goc: r.ten_goc,
    mime: r.mime,
    kich_thuoc: r.kich_thuoc,
    tao_luc: ngayGio(r.tao_luc)!,
    nguoi_tai_len: r.nguoi_tai_len_id ? (m.get(r.nguoi_tai_len_id) ?? null) : null,
  }));
}

/**
 * Định dạng được phép: kiểm tra bằng chữ ký nhị phân (magic bytes), không tin phần mở rộng/Content-Type.
 * .doc/.xls cũ là OLE2 (cfb) → chỉ chấp nhận khi phần mở rộng khớp.
 */
export const DINH_DANG_CHO_PHEP: Record<string, { mime: string; duoi: string[] }> = {
  pdf: { mime: 'application/pdf', duoi: ['pdf'] },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', duoi: ['docx'] },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', duoi: ['xlsx'] },
  jpg: { mime: 'image/jpeg', duoi: ['jpg', 'jpeg'] },
  png: { mime: 'image/png', duoi: ['png'] },
};
export const CFB_THEO_DUOI: Record<string, string> = {
  doc: 'application/msword',
  xls: 'application/vnd.ms-excel',
};

/** Tên tệp an toàn để hiển thị/tải xuống: bỏ đường dẫn, ký tự điều khiển. */
export function lamSachTenTep(ten: string): string {
  const goc = ten.split(/[\\/]/).pop() ?? 'tep';
  // eslint-disable-next-line no-control-regex -- loại bỏ ký tự điều khiển khỏi tên tệp
  const s = goc.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, '_').trim();
  return (s || 'tep').slice(0, 200);
}
