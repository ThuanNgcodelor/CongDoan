/** Schema Zod dùng chung cho kiểm tra dữ liệu ở backend và form ở frontend. */
import { z } from 'zod';
import { DO_KHAN, DO_UU_TIEN, LOAI_VAN_BAN } from './trang-thai';

const ngay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Ngày không hợp lệ');
const ngayTuyChon = z.union([ngay, z.literal(''), z.null()]).optional().transform((v) => (v ? v : null));
const chuoi = (max: number, ten: string) =>
  z.string().trim().max(max, `${ten} tối đa ${max} ký tự`);
const batBuoc = (max: number, ten: string) => chuoi(max, ten).min(1, `Vui lòng nhập ${ten.toLowerCase()}`);
const tuyChon = (max: number, ten: string) =>
  chuoi(max, ten).optional().nullable().transform((v) => (v ? v : null));
const id = z.coerce.number().int().positive();

export const matKhauMoiSchema = z
  .string()
  .min(10, 'Mật khẩu tối thiểu 10 ký tự')
  .max(128, 'Mật khẩu tối đa 128 ký tự')
  .refine((s) => /[a-zA-Z]/.test(s) && /\d/.test(s), 'Mật khẩu phải có cả chữ và số');

export const dangNhapSchema = z.object({
  ten_dang_nhap: batBuoc(60, 'Tên đăng nhập').toLowerCase(),
  mat_khau: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

export const doiMatKhauSchema = z.object({
  mat_khau_cu: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128),
  mat_khau_moi: matKhauMoiSchema,
});

export const nguoiDungTaoSchema = z.object({
  ten_dang_nhap: batBuoc(60, 'Tên đăng nhập')
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,60}$/, 'Tên đăng nhập chỉ gồm chữ thường không dấu, số, dấu chấm, gạch'),
  ho_ten: batBuoc(150, 'Họ tên'),
  email: z.union([z.email('Email không hợp lệ'), z.literal(''), z.null()]).optional().transform((v) => v || null),
  chuc_vu: tuyChon(150, 'Chức vụ'),
  mat_khau: matKhauMoiSchema,
  vai_tro_ids: z.array(id).default([]),
});

export const nguoiDungSuaSchema = z.object({
  ho_ten: batBuoc(150, 'Họ tên'),
  email: z.union([z.email('Email không hợp lệ'), z.literal(''), z.null()]).optional().transform((v) => v || null),
  chuc_vu: tuyChon(150, 'Chức vụ'),
  vai_tro_ids: z.array(id),
  trang_thai: z.enum(['hoat_dong', 'khoa']),
});

export const datLaiMatKhauSchema = z.object({ mat_khau_moi: matKhauMoiSchema });

export const vaiTroSchema = z.object({
  ma: batBuoc(50, 'Mã vai trò').regex(/^[a-z0-9_]+$/, 'Mã chỉ gồm chữ thường không dấu, số, gạch dưới'),
  ten: batBuoc(100, 'Tên vai trò'),
  mo_ta: tuyChon(300, 'Mô tả'),
  quyen: z.array(z.string()).default([]),
});

export const cauHinhSchema = z.object({
  ten_don_vi: tuyChon(200, 'Tên đơn vị'),
  nguoi_duyet_mac_dinh_id: id.nullable().optional().transform((v) => v ?? null),
});

export const congVanDenSchema = z.object({
  so_ky_hieu: batBuoc(100, 'Số, ký hiệu'),
  loai_van_ban: z.enum(LOAI_VAN_BAN),
  ngay_van_ban: ngayTuyChon,
  ngay_nhan: ngay,
  co_quan_ban_hanh: batBuoc(255, 'Cơ quan ban hành'),
  trich_yeu: batBuoc(1000, 'Trích yếu'),
  do_khan: z.enum(DO_KHAN).default('thuong'),
  han_xu_ly: ngayTuyChon,
  ghi_chu: tuyChon(2000, 'Ghi chú'),
});

export const phanCongSchema = z.object({
  nguoi_phu_trach_id: id,
  nguoi_phoi_hop_ids: z.array(id).default([]),
  han_hoan_thanh: ngayTuyChon,
  do_uu_tien: z.enum(DO_UU_TIEN).default('trung_binh'),
  y_kien_chi_dao: tuyChon(2000, 'Ý kiến chỉ đạo'),
});

export const congViecTaoSchema = z.object({
  tieu_de: batBuoc(300, 'Tiêu đề'),
  mo_ta: tuyChon(5000, 'Mô tả'),
  nguoi_phu_trach_id: id,
  nguoi_phoi_hop_ids: z.array(id).default([]),
  han_hoan_thanh: ngayTuyChon,
  do_uu_tien: z.enum(DO_UU_TIEN).default('trung_binh'),
});

export const capNhatTienDoSchema = z.object({
  tien_do: z.coerce.number().int().min(0).max(100),
  ghi_chu: tuyChon(2000, 'Ghi chú'),
});

export const trinhDuyetSchema = z.object({ ket_qua: batBuoc(5000, 'Kết quả xử lý') });
export const lyDoSchema = z.object({ ly_do: batBuoc(2000, 'Lý do') });
export const yKienSchema = z.object({ y_kien: tuyChon(2000, 'Ý kiến') });
export const binhLuanSchema = z.object({ noi_dung: batBuoc(2000, 'Nội dung') });
export const doiHanSchema = z.object({ han_hoan_thanh: ngayTuyChon, ly_do: batBuoc(500, 'Lý do') });

export const congVanDiSchema = z.object({
  loai_bao_cao_id: id,
  nam: z.coerce.number().int().min(2000).max(2100),
  ky: tuyChon(100, 'Kỳ báo cáo'),
  trich_yeu: batBuoc(1000, 'Trích yếu'),
  noi_nhan: batBuoc(500, 'Nơi nhận'),
  noi_dung: tuyChon(20000, 'Nội dung'),
  han_gui: ngayTuyChon,
  cong_van_den_id: id.nullable().optional().transform((v) => v ?? null),
  cong_viec_id: id.nullable().optional().transform((v) => v ?? null),
});

export const phatHanhSchema = z.object({
  so_ky_hieu: batBuoc(100, 'Số, ký hiệu'),
  ngay_phat_hanh: ngay,
});

export const loaiBaoCaoSchema = z.object({
  ten: batBuoc(200, 'Tên loại báo cáo'),
  mo_ta: tuyChon(500, 'Mô tả'),
  thu_tu: z.coerce.number().int().min(0).max(9999).default(50),
  dang_dung: z.boolean().default(true),
});

export const phanTrangSchema = z.object({
  trang: z.coerce.number().int().min(1).default(1),
  so_dong: z.coerce.number().int().min(1).max(100).default(20),
  tu_khoa: z.string().trim().max(200).optional(),
});

export type DangNhapInput = z.infer<typeof dangNhapSchema>;
export type CongVanDenInput = z.input<typeof congVanDenSchema>;
export type PhanCongInput = z.input<typeof phanCongSchema>;
export type CongViecTaoInput = z.input<typeof congViecTaoSchema>;
export type CongVanDiInput = z.input<typeof congVanDiSchema>;
export type NguoiDungTaoInput = z.input<typeof nguoiDungTaoSchema>;
export type NguoiDungSuaInput = z.input<typeof nguoiDungSuaSchema>;
export type VaiTroInput = z.input<typeof vaiTroSchema>;
