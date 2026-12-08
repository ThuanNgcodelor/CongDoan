/**
 * Schema MySQL (Drizzle). Định danh tiếng Việt không dấu, snake_case.
 * Thời điểm lưu UTC (DATETIME(3)); ngày nghiệp vụ dùng DATE dạng chuỗi YYYY-MM-DD.
 */
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  date,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import {
  DO_KHAN,
  DO_UU_TIEN,
  LOAI_DOI_TUONG_TEP,
  LOAI_VAN_BAN,
  TRANG_THAI_CONG_VIEC,
  TRANG_THAI_CVD,
  TRANG_THAI_CVDI,
} from '@cfc/shared';

const pk = () => bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey();
const fk = (ten: string) => bigint(ten, { mode: 'number', unsigned: true });
const thoiDiem = (ten: string) => datetime(ten, { mode: 'date', fsp: 3 });
const taoLuc = () => thoiDiem('tao_luc').notNull().default(sql`CURRENT_TIMESTAMP(3)`);
const capNhatLuc = () =>
  thoiDiem('cap_nhat_luc').notNull().default(sql`CURRENT_TIMESTAMP(3)`).$onUpdate(() => new Date());
const ngay = (ten: string) => date(ten, { mode: 'string' });

// ───────────── Người dùng, vai trò, quyền ─────────────
export const nguoiDung = mysqlTable(
  'nguoi_dung',
  {
    id: pk(),
    ten_dang_nhap: varchar('ten_dang_nhap', { length: 60 }).notNull(),
    ho_ten: varchar('ho_ten', { length: 150 }).notNull(),
    email: varchar('email', { length: 190 }),
    chuc_vu: varchar('chuc_vu', { length: 150 }),
    mat_khau_hash: varchar('mat_khau_hash', { length: 255 }).notNull(),
    trang_thai: mysqlEnum('trang_thai', ['hoat_dong', 'khoa']).notNull().default('hoat_dong'),
    phai_doi_mat_khau: boolean('phai_doi_mat_khau').notNull().default(true),
    dang_nhap_cuoi: thoiDiem('dang_nhap_cuoi'),
    tao_luc: taoLuc(),
    cap_nhat_luc: capNhatLuc(),
  },
  (t) => [uniqueIndex('uq_nguoi_dung_ten').on(t.ten_dang_nhap)],
);

export const vaiTro = mysqlTable(
  'vai_tro',
  {
    id: pk(),
    ma: varchar('ma', { length: 50 }).notNull(),
    ten: varchar('ten', { length: 100 }).notNull(),
    mo_ta: varchar('mo_ta', { length: 300 }),
    tao_luc: taoLuc(),
    cap_nhat_luc: capNhatLuc(),
  },
  (t) => [uniqueIndex('uq_vai_tro_ma').on(t.ma)],
);

export const vaiTroQuyen = mysqlTable(
  'vai_tro_quyen',
  {
    vai_tro_id: fk('vai_tro_id').notNull().references(() => vaiTro.id, { onDelete: 'cascade' }),
    quyen: varchar('quyen', { length: 80 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.vai_tro_id, t.quyen] })],
);

export const nguoiDungVaiTro = mysqlTable(
  'nguoi_dung_vai_tro',
  {
    nguoi_dung_id: fk('nguoi_dung_id').notNull().references(() => nguoiDung.id, { onDelete: 'cascade' }),
    vai_tro_id: fk('vai_tro_id').notNull().references(() => vaiTro.id, { onDelete: 'restrict' }),
  },
  (t) => [primaryKey({ columns: [t.nguoi_dung_id, t.vai_tro_id] })],
);

export const cauHinh = mysqlTable('cau_hinh_he_thong', {
  khoa: varchar('khoa', { length: 80 }).primaryKey(),
  gia_tri: json('gia_tri'),
  cap_nhat_boi: fk('cap_nhat_boi').references(() => nguoiDung.id),
  cap_nhat_luc: capNhatLuc(),
});

// ───────────── Nhật ký, lịch sử, thông báo ─────────────
export const nhatKy = mysqlTable(
  'nhat_ky',
  {
    id: pk(),
    nguoi_dung_id: fk('nguoi_dung_id').references(() => nguoiDung.id),
    hanh_dong: varchar('hanh_dong', { length: 80 }).notNull(),
    doi_tuong: varchar('doi_tuong', { length: 50 }),
    doi_tuong_id: fk('doi_tuong_id'),
    ly_do: varchar('ly_do', { length: 2000 }),
    thay_doi: json('thay_doi'),
    ip: varchar('ip', { length: 64 }),
    request_id: varchar('request_id', { length: 64 }),
    tao_luc: taoLuc(),
  },
  (t) => [index('ix_nhat_ky_doi_tuong').on(t.doi_tuong, t.doi_tuong_id), index('ix_nhat_ky_thoi_gian').on(t.tao_luc)],
);

export const lichSuXuLy = mysqlTable(
  'lich_su_xu_ly',
  {
    id: pk(),
    doi_tuong: mysqlEnum('doi_tuong', LOAI_DOI_TUONG_TEP).notNull(),
    doi_tuong_id: fk('doi_tuong_id').notNull(),
    hanh_dong: varchar('hanh_dong', { length: 60 }).notNull(),
    tu_trang_thai: varchar('tu_trang_thai', { length: 30 }),
    den_trang_thai: varchar('den_trang_thai', { length: 30 }),
    ghi_chu: text('ghi_chu'),
    nguoi_dung_id: fk('nguoi_dung_id').references(() => nguoiDung.id),
    tao_luc: taoLuc(),
  },
  (t) => [index('ix_lich_su_doi_tuong').on(t.doi_tuong, t.doi_tuong_id)],
);

export const thongBao = mysqlTable(
  'thong_bao',
  {
    id: pk(),
    nguoi_nhan_id: fk('nguoi_nhan_id').notNull().references(() => nguoiDung.id, { onDelete: 'cascade' }),
    tieu_de: varchar('tieu_de', { length: 300 }).notNull(),
    noi_dung: varchar('noi_dung', { length: 1000 }),
    lien_ket: varchar('lien_ket', { length: 300 }),
    da_doc: boolean('da_doc').notNull().default(false),
    khoa_chong_trung: varchar('khoa_chong_trung', { length: 190 }),
    tao_luc: taoLuc(),
  },
  (t) => [
    index('ix_thong_bao_nhan').on(t.nguoi_nhan_id, t.da_doc),
    uniqueIndex('uq_thong_bao_chong_trung').on(t.khoa_chong_trung),
  ],
);

// ───────────── Tệp đính kèm ─────────────
export const tepDinhKem = mysqlTable(
  'tep_dinh_kem',
  {
    id: pk(),
    doi_tuong: mysqlEnum('doi_tuong', LOAI_DOI_TUONG_TEP).notNull(),
    doi_tuong_id: fk('doi_tuong_id').notNull(),
    ten_goc: varchar('ten_goc', { length: 255 }).notNull(),
    duong_dan: varchar('duong_dan', { length: 300 }).notNull(),
    mime: varchar('mime', { length: 120 }).notNull(),
    kich_thuoc: int('kich_thuoc', { unsigned: true }).notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    nguoi_tai_len_id: fk('nguoi_tai_len_id').references(() => nguoiDung.id),
    da_xoa: boolean('da_xoa').notNull().default(false),
    tao_luc: taoLuc(),
  },
  (t) => [index('ix_tep_doi_tuong').on(t.doi_tuong, t.doi_tuong_id)],
);

// ───────────── Công văn đến ─────────────
export const congVanDen = mysqlTable(
  'cong_van_den',
  {
    id: pk(),
    nam: smallint('nam', { unsigned: true }).notNull(),
    so_den: int('so_den', { unsigned: true }).notNull(),
    so_ky_hieu: varchar('so_ky_hieu', { length: 100 }).notNull(),
    loai_van_ban: mysqlEnum('loai_van_ban', LOAI_VAN_BAN).notNull(),
    ngay_van_ban: ngay('ngay_van_ban'),
    ngay_nhan: ngay('ngay_nhan').notNull(),
    co_quan_ban_hanh: varchar('co_quan_ban_hanh', { length: 255 }).notNull(),
    trich_yeu: varchar('trich_yeu', { length: 1000 }).notNull(),
    do_khan: mysqlEnum('do_khan', DO_KHAN).notNull().default('thuong'),
    han_xu_ly: ngay('han_xu_ly'),
    ghi_chu: text('ghi_chu'),
    trang_thai: mysqlEnum('trang_thai', TRANG_THAI_CVD).notNull().default('tiep_nhan'),
    nguoi_tiep_nhan_id: fk('nguoi_tiep_nhan_id').references(() => nguoiDung.id),
    tao_luc: taoLuc(),
    cap_nhat_luc: capNhatLuc(),
  },
  (t) => [
    uniqueIndex('uq_cvd_so_den').on(t.nam, t.so_den),
    index('ix_cvd_trang_thai').on(t.trang_thai),
    index('ix_cvd_ngay_nhan').on(t.ngay_nhan),
  ],
);

// ───────────── Công việc ─────────────
export const congViec = mysqlTable(
  'cong_viec',
  {
    id: pk(),
    tieu_de: varchar('tieu_de', { length: 300 }).notNull(),
    mo_ta: text('mo_ta'),
    cong_van_den_id: fk('cong_van_den_id').references(() => congVanDen.id),
    nguoi_giao_id: fk('nguoi_giao_id').notNull().references(() => nguoiDung.id),
    nguoi_phu_trach_id: fk('nguoi_phu_trach_id').notNull().references(() => nguoiDung.id),
    han_hoan_thanh: ngay('han_hoan_thanh'),
    do_uu_tien: mysqlEnum('do_uu_tien', DO_UU_TIEN).notNull().default('trung_binh'),
    trang_thai: mysqlEnum('trang_thai', TRANG_THAI_CONG_VIEC).notNull().default('moi_giao'),
    tien_do: tinyint('tien_do', { unsigned: true }).notNull().default(0),
    ket_qua: text('ket_qua'),
    nguoi_duyet_id: fk('nguoi_duyet_id').references(() => nguoiDung.id),
    duyet_luc: thoiDiem('duyet_luc'),
    tao_luc: taoLuc(),
    cap_nhat_luc: capNhatLuc(),
  },
  (t) => [
    index('ix_cv_phu_trach').on(t.nguoi_phu_trach_id, t.trang_thai),
    index('ix_cv_giao').on(t.nguoi_giao_id),
    index('ix_cv_han').on(t.han_hoan_thanh),
    index('ix_cv_cvd').on(t.cong_van_den_id),
  ],
);

export const congViecPhoiHop = mysqlTable(
  'cong_viec_phoi_hop',
  {
    cong_viec_id: fk('cong_viec_id').notNull().references(() => congViec.id, { onDelete: 'cascade' }),
    nguoi_dung_id: fk('nguoi_dung_id').notNull().references(() => nguoiDung.id),
  },
  (t) => [primaryKey({ columns: [t.cong_viec_id, t.nguoi_dung_id] }), index('ix_cvph_nguoi').on(t.nguoi_dung_id)],
);

export const binhLuan = mysqlTable(
  'binh_luan',
  {
    id: pk(),
    cong_viec_id: fk('cong_viec_id').notNull().references(() => congViec.id, { onDelete: 'cascade' }),
    nguoi_dung_id: fk('nguoi_dung_id').notNull().references(() => nguoiDung.id),
    noi_dung: varchar('noi_dung', { length: 2000 }).notNull(),
    tao_luc: taoLuc(),
  },
  (t) => [index('ix_binh_luan_cv').on(t.cong_viec_id)],
);

// ───────────── Công văn đi – báo cáo chuyên đề ─────────────
export const loaiBaoCao = mysqlTable(
  'loai_bao_cao',
  {
    id: pk(),
    ma: varchar('ma', { length: 50 }).notNull(),
    ten: varchar('ten', { length: 200 }).notNull(),
    mo_ta: varchar('mo_ta', { length: 500 }),
    thu_tu: int('thu_tu').notNull().default(50),
    dang_dung: boolean('dang_dung').notNull().default(true),
    tao_luc: taoLuc(),
  },
  (t) => [uniqueIndex('uq_loai_bao_cao_ma').on(t.ma)],
);

export const congVanDi = mysqlTable(
  'cong_van_di',
  {
    id: pk(),
    loai_bao_cao_id: fk('loai_bao_cao_id').notNull().references(() => loaiBaoCao.id),
    nam: smallint('nam', { unsigned: true }).notNull(),
    ky: varchar('ky', { length: 100 }),
    trich_yeu: varchar('trich_yeu', { length: 1000 }).notNull(),
    noi_nhan: varchar('noi_nhan', { length: 500 }).notNull(),
    noi_dung: text('noi_dung'),
    han_gui: ngay('han_gui'),
    trang_thai: mysqlEnum('trang_thai', TRANG_THAI_CVDI).notNull().default('nhap'),
    phien_ban: int('phien_ban', { unsigned: true }).notNull().default(1),
    so_ky_hieu: varchar('so_ky_hieu', { length: 100 }),
    ngay_phat_hanh: ngay('ngay_phat_hanh'),
    nam_phat_hanh: smallint('nam_phat_hanh', { unsigned: true }),
    ly_do_tra_lai: text('ly_do_tra_lai'),
    cong_van_den_id: fk('cong_van_den_id').references(() => congVanDen.id),
    cong_viec_id: fk('cong_viec_id').references(() => congViec.id),
    nguoi_lap_id: fk('nguoi_lap_id').notNull().references(() => nguoiDung.id),
    nguoi_trinh_id: fk('nguoi_trinh_id').references(() => nguoiDung.id),
    nguoi_duyet_id: fk('nguoi_duyet_id').references(() => nguoiDung.id),
    duyet_luc: thoiDiem('duyet_luc'),
    nguoi_phat_hanh_id: fk('nguoi_phat_hanh_id').references(() => nguoiDung.id),
    tao_luc: taoLuc(),
    cap_nhat_luc: capNhatLuc(),
  },
  (t) => [
    index('ix_cvdi_loai').on(t.loai_bao_cao_id, t.nam),
    index('ix_cvdi_trang_thai').on(t.trang_thai),
    index('ix_cvdi_lap').on(t.nguoi_lap_id),
    uniqueIndex('uq_cvdi_so').on(t.nam_phat_hanh, t.so_ky_hieu),
  ],
);

export const congVanDiPhienBan = mysqlTable(
  'cong_van_di_phien_ban',
  {
    id: pk(),
    cong_van_di_id: fk('cong_van_di_id').notNull().references(() => congVanDi.id, { onDelete: 'cascade' }),
    phien_ban: int('phien_ban', { unsigned: true }).notNull(),
    du_lieu: json('du_lieu').notNull(),
    ly_do: varchar('ly_do', { length: 2000 }),
    nguoi_dung_id: fk('nguoi_dung_id').references(() => nguoiDung.id),
    tao_luc: taoLuc(),
  },
  (t) => [index('ix_cvdi_pb').on(t.cong_van_di_id, t.phien_ban)],
);
