/**
 * Danh mục quyền của hệ thống. Mã quyền là hằng số kỹ thuật; vai trò và việc gán quyền
 * cho vai trò được cấu hình trong CSDL (không viết cứng người duyệt).
 */
export const QUYEN = {
  // Quản trị
  QT_NGUOI_DUNG: 'quan_tri.nguoi_dung',
  QT_VAI_TRO: 'quan_tri.vai_tro',
  QT_CAU_HINH: 'quan_tri.cau_hinh',
  QT_NHAT_KY: 'quan_tri.nhat_ky',

  // Công văn đến
  CVD_XEM_TAT_CA: 'cong_van_den.xem_tat_ca',
  CVD_TIEP_NHAN: 'cong_van_den.tiep_nhan',
  CVD_PHAN_CONG: 'cong_van_den.phan_cong',

  // Công việc
  CV_GIAO_VIEC: 'cong_viec.giao_viec',
  CV_XEM_TAT_CA: 'cong_viec.xem_tat_ca',
  CV_DUYET: 'cong_viec.duyet',

  // Công văn đi – báo cáo chuyên đề
  CVDI_XEM_TAT_CA: 'cong_van_di.xem_tat_ca',
  CVDI_LAP: 'cong_van_di.lap',
  CVDI_DUYET: 'cong_van_di.duyet',
  CVDI_PHAT_HANH: 'cong_van_di.phat_hanh',
  CVDI_QL_LOAI: 'cong_van_di.quan_ly_loai',
} as const;

export type MaQuyen = (typeof QUYEN)[keyof typeof QUYEN];

export const DANH_SACH_QUYEN: ReadonlyArray<{ ma: MaQuyen; nhom: string; ten: string }> = [
  { ma: QUYEN.QT_NGUOI_DUNG, nhom: 'Quản trị', ten: 'Quản lý tài khoản người dùng' },
  { ma: QUYEN.QT_VAI_TRO, nhom: 'Quản trị', ten: 'Quản lý vai trò và phân quyền' },
  { ma: QUYEN.QT_CAU_HINH, nhom: 'Quản trị', ten: 'Cấu hình hệ thống (người duyệt, tên đơn vị)' },
  { ma: QUYEN.QT_NHAT_KY, nhom: 'Quản trị', ten: 'Xem nhật ký hệ thống' },
  { ma: QUYEN.CVD_XEM_TAT_CA, nhom: 'Công văn đến', ten: 'Xem tất cả công văn đến' },
  { ma: QUYEN.CVD_TIEP_NHAN, nhom: 'Công văn đến', ten: 'Tiếp nhận, cập nhật công văn đến' },
  { ma: QUYEN.CVD_PHAN_CONG, nhom: 'Công văn đến', ten: 'Phân công xử lý công văn đến' },
  { ma: QUYEN.CV_GIAO_VIEC, nhom: 'Công việc', ten: 'Giao việc' },
  { ma: QUYEN.CV_XEM_TAT_CA, nhom: 'Công việc', ten: 'Theo dõi tất cả công việc' },
  { ma: QUYEN.CV_DUYET, nhom: 'Công việc', ten: 'Duyệt kết quả công việc' },
  { ma: QUYEN.CVDI_XEM_TAT_CA, nhom: 'Công văn đi', ten: 'Xem tất cả công văn đi' },
  { ma: QUYEN.CVDI_LAP, nhom: 'Công văn đi', ten: 'Lập hồ sơ, báo cáo' },
  { ma: QUYEN.CVDI_DUYET, nhom: 'Công văn đi', ten: 'Duyệt hồ sơ, báo cáo' },
  { ma: QUYEN.CVDI_PHAT_HANH, nhom: 'Công văn đi', ten: 'Phát hành (ghi số, ngày phát hành)' },
  { ma: QUYEN.CVDI_QL_LOAI, nhom: 'Công văn đi', ten: 'Quản lý danh mục loại báo cáo' },
];

const TAT_CA_QUYEN_SET = new Set<string>(DANH_SACH_QUYEN.map((q) => q.ma));
export const laMaQuyenHopLe = (ma: string): ma is MaQuyen => TAT_CA_QUYEN_SET.has(ma);

/**
 * Vai trò ĐỀ XUẤT ban đầu (PLAN §12) – chỉ dùng để khởi tạo CSDL lần đầu, quản trị có thể sửa.
 * Quản trị kỹ thuật KHÔNG có quyền duyệt nghiệp vụ hay xem toàn bộ dữ liệu.
 */
export const VAI_TRO_MAC_DINH: ReadonlyArray<{ ma: string; ten: string; mo_ta: string; quyen: MaQuyen[] }> = [
  {
    ma: 'chu_tich',
    ten: 'Chủ tịch Công đoàn',
    mo_ta: 'Phân công, theo dõi và duyệt nghiệp vụ',
    quyen: [
      QUYEN.CVD_XEM_TAT_CA, QUYEN.CVD_TIEP_NHAN, QUYEN.CVD_PHAN_CONG,
      QUYEN.CV_GIAO_VIEC, QUYEN.CV_XEM_TAT_CA, QUYEN.CV_DUYET,
      QUYEN.CVDI_XEM_TAT_CA, QUYEN.CVDI_LAP, QUYEN.CVDI_DUYET, QUYEN.CVDI_PHAT_HANH,
    ],
  },
  {
    ma: 'van_thu',
    ten: 'Văn thư',
    mo_ta: 'Tiếp nhận công văn, đề xuất phân công, phát hành văn bản',
    quyen: [
      QUYEN.CVD_XEM_TAT_CA, QUYEN.CVD_TIEP_NHAN, QUYEN.CVD_PHAN_CONG,
      QUYEN.CV_GIAO_VIEC, QUYEN.CVDI_XEM_TAT_CA, QUYEN.CVDI_LAP, QUYEN.CVDI_PHAT_HANH,
    ],
  },
  {
    ma: 'can_bo',
    ten: 'Cán bộ phụ trách',
    mo_ta: 'Xử lý việc được giao, lập báo cáo',
    quyen: [QUYEN.CVDI_LAP],
  },
  {
    ma: 'quan_tri_ky_thuat',
    ten: 'Quản trị kỹ thuật',
    mo_ta: 'Quản lý tài khoản, phân quyền, cấu hình; không duyệt nghiệp vụ',
    quyen: [QUYEN.QT_NGUOI_DUNG, QUYEN.QT_VAI_TRO, QUYEN.QT_CAU_HINH, QUYEN.QT_NHAT_KY, QUYEN.CVDI_QL_LOAI],
  },
];
