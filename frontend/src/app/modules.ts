/**
 * Danh mục module cho trang chủ (launcher) và điều hướng. Thêm module mới chỉ cần khai báo ở đây.
 * `hien`: điều kiện hiển thị theo quyền. Ẩn trên giao diện chỉ là tiện dụng – backend luôn kiểm tra quyền.
 */
import { QUYEN, type MaQuyen } from '@cfc/shared';
import { Calculator, ClipboardList, FileBarChart, Inbox, ListChecks, Send, Settings, Wallet, type LucideIcon } from 'lucide-react';

export interface ModuleUngDung {
  ma: string;
  ten: string;
  moTa: string;
  duongDan: string;
  icon: LucideIcon;
  hien: (co: (...q: MaQuyen[]) => boolean) => boolean;
  sapCo?: boolean;
}

export const MODULES: ModuleUngDung[] = [
  { ma: 'cong-viec', ten: 'Công việc của tôi', moTa: 'Việc được giao, phối hợp, chờ duyệt', duongDan: '/cong-viec', icon: ListChecks, hien: () => true },
  { ma: 'cong-van-den', ten: 'Công văn đến', moTa: 'Tiếp nhận, phân công, theo dõi xử lý', duongDan: '/cong-van-den', icon: Inbox, hien: () => true },
  { ma: 'cong-van-di', ten: 'Công văn đi – Báo cáo', moTa: 'Lập, trình duyệt, phát hành báo cáo chuyên đề', duongDan: '/cong-van-di', icon: Send, hien: () => true },
  {
    ma: 'quan-tri',
    ten: 'Quản trị hệ thống',
    moTa: 'Tài khoản, phân quyền, cấu hình, nhật ký',
    duongDan: '/quan-tri',
    icon: Settings,
    hien: (co) => co(QUYEN.QT_NGUOI_DUNG, QUYEN.QT_VAI_TRO, QUYEN.QT_CAU_HINH, QUYEN.QT_NHAT_KY, QUYEN.CVDI_QL_LOAI),
  },
  { ma: 'thu-chi', ten: 'Thu chi', moTa: 'Sổ thu chi hằng ngày', duongDan: '#', icon: Wallet, hien: () => true, sapCo: true },
  { ma: 'quyet-toan', ten: 'Quyết toán (B07)', moTa: 'Báo cáo quyết toán năm', duongDan: '#', icon: FileBarChart, hien: () => true, sapCo: true },
  { ma: 'du-toan', ten: 'Dự toán (B14)', moTa: 'Lập dự toán thu chi', duongDan: '#', icon: Calculator, hien: () => true, sapCo: true },
];

export const ICON_MAC_DINH = ClipboardList;
