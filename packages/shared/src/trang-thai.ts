/** Trạng thái và nhãn tiếng Việt dùng chung. */

export const TRANG_THAI_CONG_VIEC = ['moi_giao', 'dang_xu_ly', 'cho_duyet', 'tra_lai', 'hoan_thanh', 'huy'] as const;
export type TrangThaiCongViec = (typeof TRANG_THAI_CONG_VIEC)[number];
export const NHAN_TRANG_THAI_CONG_VIEC: Record<TrangThaiCongViec, string> = {
  moi_giao: 'Mới giao',
  dang_xu_ly: 'Đang xử lý',
  cho_duyet: 'Chờ duyệt',
  tra_lai: 'Bị trả lại',
  hoan_thanh: 'Hoàn thành',
  huy: 'Đã hủy',
};

export const TRANG_THAI_CVD = ['tiep_nhan', 'dang_xu_ly', 'cho_duyet', 'hoan_thanh', 'luu_tham_khao'] as const;
export type TrangThaiCvd = (typeof TRANG_THAI_CVD)[number];
export const NHAN_TRANG_THAI_CVD: Record<TrangThaiCvd, string> = {
  tiep_nhan: 'Mới tiếp nhận',
  dang_xu_ly: 'Đang xử lý',
  cho_duyet: 'Chờ duyệt',
  hoan_thanh: 'Hoàn thành',
  luu_tham_khao: 'Lưu tham khảo',
};

export const TRANG_THAI_CVDI = ['nhap', 'cho_duyet', 'tra_lai', 'da_duyet', 'da_phat_hanh', 'huy'] as const;
export type TrangThaiCvdi = (typeof TRANG_THAI_CVDI)[number];
export const NHAN_TRANG_THAI_CVDI: Record<TrangThaiCvdi, string> = {
  nhap: 'Nháp',
  cho_duyet: 'Chờ duyệt',
  tra_lai: 'Bị trả lại',
  da_duyet: 'Đã duyệt',
  da_phat_hanh: 'Đã phát hành',
  huy: 'Đã hủy',
};

export const DO_KHAN = ['thuong', 'khan', 'hoa_toc'] as const;
export type DoKhan = (typeof DO_KHAN)[number];
export const NHAN_DO_KHAN: Record<DoKhan, string> = { thuong: 'Thường', khan: 'Khẩn', hoa_toc: 'Hỏa tốc' };

export const DO_UU_TIEN = ['thap', 'trung_binh', 'cao'] as const;
export type DoUuTien = (typeof DO_UU_TIEN)[number];
export const NHAN_DO_UU_TIEN: Record<DoUuTien, string> = { thap: 'Thấp', trung_binh: 'Trung bình', cao: 'Cao' };

/** Loại văn bản đến – danh mục khởi tạo, có thể mở rộng sau. */
export const LOAI_VAN_BAN = ['cong_van', 'quyet_dinh', 'ke_hoach', 'thong_bao', 'huong_dan', 'giay_moi', 'khac'] as const;
export type LoaiVanBan = (typeof LOAI_VAN_BAN)[number];
export const NHAN_LOAI_VAN_BAN: Record<LoaiVanBan, string> = {
  cong_van: 'Công văn',
  quyet_dinh: 'Quyết định',
  ke_hoach: 'Kế hoạch',
  thong_bao: 'Thông báo',
  huong_dan: 'Hướng dẫn',
  giay_moi: 'Giấy mời',
  khac: 'Khác',
};

/** Loại báo cáo chuyên đề mặc định (PLAN §11). Lưu trong CSDL, quản trị bổ sung được. */
export const LOAI_BAO_CAO_MAC_DINH = [
  { ma: 'khen_thuong', ten: 'Báo cáo khen thưởng', thu_tu: 1 },
  { ma: 'ho_tro_kho_khan', ten: 'Hỗ trợ khó khăn cho người lao động', thu_tu: 2 },
  { ma: 'qua_tet', ten: 'Tặng quà Tết người lao động', thu_tu: 3 },
  { ma: 'mai_am', ten: 'Hỗ trợ Mái ấm Công đoàn', thu_tu: 4 },
  { ma: 'khac', ten: 'Các loại báo cáo khác', thu_tu: 99 },
] as const;

export const LOAI_DOI_TUONG_TEP = ['cong_van_den', 'cong_van_di', 'cong_viec'] as const;
export type LoaiDoiTuongTep = (typeof LOAI_DOI_TUONG_TEP)[number];

/** Công việc quá hạn: chỉ báo tính toán, không ghi đè trạng thái (PLAN §10). */
export function laQuaHan(han: string | null | undefined, trangThai: TrangThaiCongViec, homNay: string): boolean {
  if (!han) return false;
  if (trangThai === 'hoan_thanh' || trangThai === 'huy') return false;
  return han < homNay;
}

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function homNayVN(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
}
