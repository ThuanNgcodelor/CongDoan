/** Lỗi nghiệp vụ có mã + thông điệp tiếng Việt, ánh xạ sang mã HTTP. */
export class LoiUngDung extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly ma: string,
    message: string,
    public readonly chiTiet?: unknown,
  ) {
    super(message);
  }
}

export const loi = {
  chuaDangNhap: (m = 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn') => new LoiUngDung(401, 'CHUA_DANG_NHAP', m),
  khongCoQuyen: (m = 'Bạn không có quyền thực hiện thao tác này') => new LoiUngDung(403, 'KHONG_CO_QUYEN', m),
  khongTimThay: (m = 'Không tìm thấy dữ liệu') => new LoiUngDung(404, 'KHONG_TIM_THAY', m),
  duLieu: (m: string, chiTiet?: unknown) => new LoiUngDung(400, 'DU_LIEU_KHONG_HOP_LE', m, chiTiet),
  trangThai: (m: string) => new LoiUngDung(409, 'TRANG_THAI_KHONG_HOP_LE', m),
  trung: (m: string) => new LoiUngDung(409, 'TRUNG_DU_LIEU', m),
  csrf: () => new LoiUngDung(403, 'CSRF', 'Yêu cầu không hợp lệ (CSRF). Vui lòng tải lại trang'),
  dichVu: (m = 'Hệ thống tạm thời không khả dụng, vui lòng thử lại sau') => new LoiUngDung(503, 'DICH_VU_LOI', m),
  quaNhieu: (m: string) => new LoiUngDung(429, 'QUA_NHIEU_YEU_CAU', m),
};
