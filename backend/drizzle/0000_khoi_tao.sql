CREATE TABLE `binh_luan` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`cong_viec_id` bigint unsigned NOT NULL,
	`nguoi_dung_id` bigint unsigned NOT NULL,
	`noi_dung` varchar(2000) NOT NULL,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `binh_luan_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cau_hinh_he_thong` (
	`khoa` varchar(80) NOT NULL,
	`gia_tri` json,
	`cap_nhat_boi` bigint unsigned,
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cau_hinh_he_thong_khoa` PRIMARY KEY(`khoa`)
);
--> statement-breakpoint
CREATE TABLE `cong_van_den` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`nam` smallint unsigned NOT NULL,
	`so_den` int unsigned NOT NULL,
	`so_ky_hieu` varchar(100) NOT NULL,
	`loai_van_ban` enum('cong_van','quyet_dinh','ke_hoach','thong_bao','huong_dan','giay_moi','khac') NOT NULL,
	`ngay_van_ban` date,
	`ngay_nhan` date NOT NULL,
	`co_quan_ban_hanh` varchar(255) NOT NULL,
	`trich_yeu` varchar(1000) NOT NULL,
	`do_khan` enum('thuong','khan','hoa_toc') NOT NULL DEFAULT 'thuong',
	`han_xu_ly` date,
	`ghi_chu` text,
	`trang_thai` enum('tiep_nhan','dang_xu_ly','cho_duyet','hoan_thanh','luu_tham_khao') NOT NULL DEFAULT 'tiep_nhan',
	`nguoi_tiep_nhan_id` bigint unsigned,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cong_van_den_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_cvd_so_den` UNIQUE(`nam`,`so_den`)
);
--> statement-breakpoint
CREATE TABLE `cong_van_di` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`loai_bao_cao_id` bigint unsigned NOT NULL,
	`nam` smallint unsigned NOT NULL,
	`ky` varchar(100),
	`trich_yeu` varchar(1000) NOT NULL,
	`noi_nhan` varchar(500) NOT NULL,
	`noi_dung` text,
	`han_gui` date,
	`trang_thai` enum('nhap','cho_duyet','tra_lai','da_duyet','da_phat_hanh','huy') NOT NULL DEFAULT 'nhap',
	`phien_ban` int unsigned NOT NULL DEFAULT 1,
	`so_ky_hieu` varchar(100),
	`ngay_phat_hanh` date,
	`nam_phat_hanh` smallint unsigned,
	`ly_do_tra_lai` text,
	`cong_van_den_id` bigint unsigned,
	`cong_viec_id` bigint unsigned,
	`nguoi_lap_id` bigint unsigned NOT NULL,
	`nguoi_trinh_id` bigint unsigned,
	`nguoi_duyet_id` bigint unsigned,
	`duyet_luc` datetime(3),
	`nguoi_phat_hanh_id` bigint unsigned,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cong_van_di_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_cvdi_so` UNIQUE(`nam_phat_hanh`,`so_ky_hieu`)
);
--> statement-breakpoint
CREATE TABLE `cong_van_di_phien_ban` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`cong_van_di_id` bigint unsigned NOT NULL,
	`phien_ban` int unsigned NOT NULL,
	`du_lieu` json NOT NULL,
	`ly_do` varchar(2000),
	`nguoi_dung_id` bigint unsigned,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cong_van_di_phien_ban_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cong_viec` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`tieu_de` varchar(300) NOT NULL,
	`mo_ta` text,
	`cong_van_den_id` bigint unsigned,
	`nguoi_giao_id` bigint unsigned NOT NULL,
	`nguoi_phu_trach_id` bigint unsigned NOT NULL,
	`han_hoan_thanh` date,
	`do_uu_tien` enum('thap','trung_binh','cao') NOT NULL DEFAULT 'trung_binh',
	`trang_thai` enum('moi_giao','dang_xu_ly','cho_duyet','tra_lai','hoan_thanh','huy') NOT NULL DEFAULT 'moi_giao',
	`tien_do` tinyint unsigned NOT NULL DEFAULT 0,
	`ket_qua` text,
	`nguoi_duyet_id` bigint unsigned,
	`duyet_luc` datetime(3),
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cong_viec_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cong_viec_phoi_hop` (
	`cong_viec_id` bigint unsigned NOT NULL,
	`nguoi_dung_id` bigint unsigned NOT NULL,
	CONSTRAINT `cong_viec_phoi_hop_cong_viec_id_nguoi_dung_id_pk` PRIMARY KEY(`cong_viec_id`,`nguoi_dung_id`)
);
--> statement-breakpoint
CREATE TABLE `lich_su_xu_ly` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`doi_tuong` enum('cong_van_den','cong_van_di','cong_viec') NOT NULL,
	`doi_tuong_id` bigint unsigned NOT NULL,
	`hanh_dong` varchar(60) NOT NULL,
	`tu_trang_thai` varchar(30),
	`den_trang_thai` varchar(30),
	`ghi_chu` text,
	`nguoi_dung_id` bigint unsigned,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `lich_su_xu_ly_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `loai_bao_cao` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`ma` varchar(50) NOT NULL,
	`ten` varchar(200) NOT NULL,
	`mo_ta` varchar(500),
	`thu_tu` int NOT NULL DEFAULT 50,
	`dang_dung` boolean NOT NULL DEFAULT true,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `loai_bao_cao_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_loai_bao_cao_ma` UNIQUE(`ma`)
);
--> statement-breakpoint
CREATE TABLE `nguoi_dung` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`ten_dang_nhap` varchar(60) NOT NULL,
	`ho_ten` varchar(150) NOT NULL,
	`email` varchar(190),
	`chuc_vu` varchar(150),
	`mat_khau_hash` varchar(255) NOT NULL,
	`trang_thai` enum('hoat_dong','khoa') NOT NULL DEFAULT 'hoat_dong',
	`phai_doi_mat_khau` boolean NOT NULL DEFAULT true,
	`dang_nhap_cuoi` datetime(3),
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `nguoi_dung_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_nguoi_dung_ten` UNIQUE(`ten_dang_nhap`)
);
--> statement-breakpoint
CREATE TABLE `nguoi_dung_vai_tro` (
	`nguoi_dung_id` bigint unsigned NOT NULL,
	`vai_tro_id` bigint unsigned NOT NULL,
	CONSTRAINT `nguoi_dung_vai_tro_nguoi_dung_id_vai_tro_id_pk` PRIMARY KEY(`nguoi_dung_id`,`vai_tro_id`)
);
--> statement-breakpoint
CREATE TABLE `nhat_ky` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`nguoi_dung_id` bigint unsigned,
	`hanh_dong` varchar(80) NOT NULL,
	`doi_tuong` varchar(50),
	`doi_tuong_id` bigint unsigned,
	`ly_do` varchar(2000),
	`thay_doi` json,
	`ip` varchar(64),
	`request_id` varchar(64),
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `nhat_ky_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tep_dinh_kem` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`doi_tuong` enum('cong_van_den','cong_van_di','cong_viec') NOT NULL,
	`doi_tuong_id` bigint unsigned NOT NULL,
	`ten_goc` varchar(255) NOT NULL,
	`duong_dan` varchar(300) NOT NULL,
	`mime` varchar(120) NOT NULL,
	`kich_thuoc` int unsigned NOT NULL,
	`sha256` varchar(64) NOT NULL,
	`nguoi_tai_len_id` bigint unsigned,
	`da_xoa` boolean NOT NULL DEFAULT false,
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `tep_dinh_kem_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `thong_bao` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`nguoi_nhan_id` bigint unsigned NOT NULL,
	`tieu_de` varchar(300) NOT NULL,
	`noi_dung` varchar(1000),
	`lien_ket` varchar(300),
	`da_doc` boolean NOT NULL DEFAULT false,
	`khoa_chong_trung` varchar(190),
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `thong_bao_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_thong_bao_chong_trung` UNIQUE(`khoa_chong_trung`)
);
--> statement-breakpoint
CREATE TABLE `vai_tro` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`ma` varchar(50) NOT NULL,
	`ten` varchar(100) NOT NULL,
	`mo_ta` varchar(300),
	`tao_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`cap_nhat_luc` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `vai_tro_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_vai_tro_ma` UNIQUE(`ma`)
);
--> statement-breakpoint
CREATE TABLE `vai_tro_quyen` (
	`vai_tro_id` bigint unsigned NOT NULL,
	`quyen` varchar(80) NOT NULL,
	CONSTRAINT `vai_tro_quyen_vai_tro_id_quyen_pk` PRIMARY KEY(`vai_tro_id`,`quyen`)
);
--> statement-breakpoint
ALTER TABLE `binh_luan` ADD CONSTRAINT `binh_luan_cong_viec_id_cong_viec_id_fk` FOREIGN KEY (`cong_viec_id`) REFERENCES `cong_viec`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `binh_luan` ADD CONSTRAINT `binh_luan_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cau_hinh_he_thong` ADD CONSTRAINT `cau_hinh_he_thong_cap_nhat_boi_nguoi_dung_id_fk` FOREIGN KEY (`cap_nhat_boi`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_den` ADD CONSTRAINT `cong_van_den_nguoi_tiep_nhan_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_tiep_nhan_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_loai_bao_cao_id_loai_bao_cao_id_fk` FOREIGN KEY (`loai_bao_cao_id`) REFERENCES `loai_bao_cao`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_cong_van_den_id_cong_van_den_id_fk` FOREIGN KEY (`cong_van_den_id`) REFERENCES `cong_van_den`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_cong_viec_id_cong_viec_id_fk` FOREIGN KEY (`cong_viec_id`) REFERENCES `cong_viec`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_nguoi_lap_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_lap_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_nguoi_trinh_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_trinh_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_nguoi_duyet_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_duyet_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di` ADD CONSTRAINT `cong_van_di_nguoi_phat_hanh_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_phat_hanh_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di_phien_ban` ADD CONSTRAINT `cong_van_di_phien_ban_cong_van_di_id_cong_van_di_id_fk` FOREIGN KEY (`cong_van_di_id`) REFERENCES `cong_van_di`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_van_di_phien_ban` ADD CONSTRAINT `cong_van_di_phien_ban_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec` ADD CONSTRAINT `cong_viec_cong_van_den_id_cong_van_den_id_fk` FOREIGN KEY (`cong_van_den_id`) REFERENCES `cong_van_den`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec` ADD CONSTRAINT `cong_viec_nguoi_giao_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_giao_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec` ADD CONSTRAINT `cong_viec_nguoi_phu_trach_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_phu_trach_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec` ADD CONSTRAINT `cong_viec_nguoi_duyet_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_duyet_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec_phoi_hop` ADD CONSTRAINT `cong_viec_phoi_hop_cong_viec_id_cong_viec_id_fk` FOREIGN KEY (`cong_viec_id`) REFERENCES `cong_viec`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cong_viec_phoi_hop` ADD CONSTRAINT `cong_viec_phoi_hop_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lich_su_xu_ly` ADD CONSTRAINT `lich_su_xu_ly_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `nguoi_dung_vai_tro` ADD CONSTRAINT `nguoi_dung_vai_tro_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `nguoi_dung_vai_tro` ADD CONSTRAINT `nguoi_dung_vai_tro_vai_tro_id_vai_tro_id_fk` FOREIGN KEY (`vai_tro_id`) REFERENCES `vai_tro`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `nhat_ky` ADD CONSTRAINT `nhat_ky_nguoi_dung_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tep_dinh_kem` ADD CONSTRAINT `tep_dinh_kem_nguoi_tai_len_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_tai_len_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `thong_bao` ADD CONSTRAINT `thong_bao_nguoi_nhan_id_nguoi_dung_id_fk` FOREIGN KEY (`nguoi_nhan_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `vai_tro_quyen` ADD CONSTRAINT `vai_tro_quyen_vai_tro_id_vai_tro_id_fk` FOREIGN KEY (`vai_tro_id`) REFERENCES `vai_tro`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ix_binh_luan_cv` ON `binh_luan` (`cong_viec_id`);--> statement-breakpoint
CREATE INDEX `ix_cvd_trang_thai` ON `cong_van_den` (`trang_thai`);--> statement-breakpoint
CREATE INDEX `ix_cvd_ngay_nhan` ON `cong_van_den` (`ngay_nhan`);--> statement-breakpoint
CREATE INDEX `ix_cvdi_loai` ON `cong_van_di` (`loai_bao_cao_id`,`nam`);--> statement-breakpoint
CREATE INDEX `ix_cvdi_trang_thai` ON `cong_van_di` (`trang_thai`);--> statement-breakpoint
CREATE INDEX `ix_cvdi_lap` ON `cong_van_di` (`nguoi_lap_id`);--> statement-breakpoint
CREATE INDEX `ix_cvdi_pb` ON `cong_van_di_phien_ban` (`cong_van_di_id`,`phien_ban`);--> statement-breakpoint
CREATE INDEX `ix_cv_phu_trach` ON `cong_viec` (`nguoi_phu_trach_id`,`trang_thai`);--> statement-breakpoint
CREATE INDEX `ix_cv_giao` ON `cong_viec` (`nguoi_giao_id`);--> statement-breakpoint
CREATE INDEX `ix_cv_han` ON `cong_viec` (`han_hoan_thanh`);--> statement-breakpoint
CREATE INDEX `ix_cv_cvd` ON `cong_viec` (`cong_van_den_id`);--> statement-breakpoint
CREATE INDEX `ix_cvph_nguoi` ON `cong_viec_phoi_hop` (`nguoi_dung_id`);--> statement-breakpoint
CREATE INDEX `ix_lich_su_doi_tuong` ON `lich_su_xu_ly` (`doi_tuong`,`doi_tuong_id`);--> statement-breakpoint
CREATE INDEX `ix_nhat_ky_doi_tuong` ON `nhat_ky` (`doi_tuong`,`doi_tuong_id`);--> statement-breakpoint
CREATE INDEX `ix_nhat_ky_thoi_gian` ON `nhat_ky` (`tao_luc`);--> statement-breakpoint
CREATE INDEX `ix_tep_doi_tuong` ON `tep_dinh_kem` (`doi_tuong`,`doi_tuong_id`);--> statement-breakpoint
CREATE INDEX `ix_thong_bao_nhan` ON `thong_bao` (`nguoi_nhan_id`,`da_doc`);