/** Ghi nhật ký kiểm toán, lịch sử xử lý và thông báo trong ứng dụng. */
import { sql } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { LoaiDoiTuongTep } from '@cfc/shared';
import type { Db } from '../database/client';
import { lichSuXuLy, nhatKy, thongBao } from '../database/schema';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0] | Db;

export async function ghiNhatKy(
  tx: Tx,
  req: FastifyRequest | null,
  hanhDong: string,
  doiTuong: { loai?: string; id?: number | null; lyDo?: string | null; thayDoi?: unknown } = {},
) {
  await tx.insert(nhatKy).values({
    nguoi_dung_id: req?.nguoiDung?.id ?? null,
    hanh_dong: hanhDong,
    doi_tuong: doiTuong.loai ?? null,
    doi_tuong_id: doiTuong.id ?? null,
    ly_do: doiTuong.lyDo ?? null,
    thay_doi: doiTuong.thayDoi ?? null,
    ip: req?.ip ?? null,
    request_id: req?.id ?? null,
  });
}

export async function ghiLichSu(
  tx: Tx,
  nguoiDungId: number | null,
  loai: LoaiDoiTuongTep,
  id: number,
  hanhDong: string,
  tuTrangThai: string | null,
  denTrangThai: string | null,
  ghiChu: string | null = null,
) {
  await tx.insert(lichSuXuLy).values({
    doi_tuong: loai,
    doi_tuong_id: id,
    hanh_dong: hanhDong,
    tu_trang_thai: tuTrangThai,
    den_trang_thai: denTrangThai,
    ghi_chu: ghiChu,
    nguoi_dung_id: nguoiDungId,
  });
}

/**
 * Gửi thông báo cho nhiều người; bỏ qua người thực hiện (không tự báo cho mình).
 * khoa: khóa chống gửi trùng (UNIQUE) – cùng sự kiện chỉ tạo 1 thông báo/người.
 */
export async function guiThongBao(
  tx: Tx,
  nguoiNhan: Array<number | null | undefined>,
  boQua: number | null,
  tb: { tieuDe: string; noiDung?: string | null; lienKet?: string | null; khoa?: string | null },
) {
  const ds = [...new Set(nguoiNhan.filter((x): x is number => !!x && x !== boQua))];
  if (!ds.length) return;
  await tx
    .insert(thongBao)
    .values(
      ds.map((id) => ({
        nguoi_nhan_id: id,
        tieu_de: tb.tieuDe.slice(0, 300),
        noi_dung: tb.noiDung?.slice(0, 1000) ?? null,
        lien_ket: tb.lienKet ?? null,
        khoa_chong_trung: tb.khoa ? `${tb.khoa}:u${id}`.slice(0, 190) : null,
      })),
    )
    .onDuplicateKeyUpdate({ set: { id: sql`id` } }); // trùng khóa → giữ bản cũ
}
