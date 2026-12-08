/** Kiểu dữ liệu trả về từ API (không chứa secret). */
import type { MaQuyen } from './quyen';
import type { DoKhan, DoUuTien, LoaiVanBan, TrangThaiCongViec, TrangThaiCvd, TrangThaiCvdi } from './trang-thai';

export interface PhienDangNhap {
  id: number;
  ten_dang_nhap: string;
  ho_ten: string;
  chuc_vu: string | null;
  phai_doi_mat_khau: boolean;
  vai_tro: string[];
  quyen: MaQuyen[];
}

export interface NguoiDungTomTat { id: number; ho_ten: string; chuc_vu: string | null }

export interface DanhSach<T> { du_lieu: T[]; tong: number; trang: number; so_dong: number }

export interface TepDinhKem {
  id: number; ten_goc: string; mime: string; kich_thuoc: number; tao_luc: string; nguoi_tai_len: NguoiDungTomTat | null;
}

export interface LichSu {
  id: number; hanh_dong: string; tu_trang_thai: string | null; den_trang_thai: string | null;
  ghi_chu: string | null; tao_luc: string; nguoi: NguoiDungTomTat | null;
}

export interface CongViec {
  id: number; tieu_de: string; mo_ta: string | null; trang_thai: TrangThaiCongViec; tien_do: number;
  do_uu_tien: DoUuTien; han_hoan_thanh: string | null; qua_han: boolean; ket_qua: string | null;
  cong_van_den_id: number | null; cong_van_den_so: string | null;
  nguoi_giao: NguoiDungTomTat | null; nguoi_phu_trach: NguoiDungTomTat | null; nguoi_phoi_hop: NguoiDungTomTat[];
  nguoi_duyet: NguoiDungTomTat | null; tao_luc: string; cap_nhat_luc: string;
}

export interface CongVanDen {
  id: number; so_den: number; nam: number; so_ky_hieu: string; loai_van_ban: LoaiVanBan;
  ngay_van_ban: string | null; ngay_nhan: string; co_quan_ban_hanh: string; trich_yeu: string;
  do_khan: DoKhan; han_xu_ly: string | null; ghi_chu: string | null; trang_thai: TrangThaiCvd;
  qua_han: boolean; nguoi_tiep_nhan: NguoiDungTomTat | null; cong_viec: CongViec | null; tao_luc: string;
}

export interface LoaiBaoCao { id: number; ma: string; ten: string; mo_ta: string | null; thu_tu: number; dang_dung: boolean; so_ho_so?: number }

export interface CongVanDi {
  id: number; loai_bao_cao: { id: number; ten: string }; nam: number; ky: string | null; trich_yeu: string;
  noi_nhan: string; noi_dung: string | null; han_gui: string | null; trang_thai: TrangThaiCvdi; phien_ban: number;
  so_ky_hieu: string | null; ngay_phat_hanh: string | null; ly_do_tra_lai: string | null;
  cong_van_den_id: number | null; cong_viec_id: number | null;
  nguoi_lap: NguoiDungTomTat | null; nguoi_duyet: NguoiDungTomTat | null; duyet_luc: string | null;
  tao_luc: string; cap_nhat_luc: string;
}

export interface ThongBao { id: number; tieu_de: string; noi_dung: string | null; lien_ket: string | null; da_doc: boolean; tao_luc: string }

/** Mã lỗi API thống nhất. */
export interface LoiApi { loi: { ma: string; thong_diep: string; chi_tiet?: unknown; request_id?: string } }
