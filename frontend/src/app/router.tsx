import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Link, Navigate, Outlet, useLocation, useRouteError } from 'react-router';
import { AppLayout } from '../layouts/AppLayout';
import { DangTai, Trong } from '../components/ui';
import DangNhap from '../modules/auth/DangNhap';
import DoiMatKhau from '../modules/auth/DoiMatKhau';
import { useAuth } from './auth';

const TrangChu = lazy(() => import('../modules/trang-chu/TrangChu'));
const CongViecDanhSach = lazy(() => import('../modules/cong-viec/CongViecDanhSach'));
const CongViecChiTiet = lazy(() => import('../modules/cong-viec/CongViecChiTiet'));
const CongVanDenDanhSach = lazy(() => import('../modules/cong-van-den/CongVanDenDanhSach'));
const CongVanDenChiTiet = lazy(() => import('../modules/cong-van-den/CongVanDenChiTiet'));
const CongVanDiDanhSach = lazy(() => import('../modules/cong-van-di/CongVanDiDanhSach'));
const CongVanDiChiTiet = lazy(() => import('../modules/cong-van-di/CongVanDiChiTiet'));
const QuanTri = lazy(() => import('../modules/quan-tri/QuanTri'));
const ThongBao = lazy(() => import('../modules/thong-bao/ThongBao'));

/** Bảo vệ tuyến: chưa đăng nhập → trang đăng nhập; phải đổi mật khẩu → chỉ cho trang đổi mật khẩu. */
function CanDangNhap() {
  const { nguoiDung, dangTai } = useAuth();
  const loc = useLocation();
  if (dangTai) return <DangTai chu="Đang kiểm tra phiên đăng nhập…" />;
  if (!nguoiDung) return <Navigate to="/dang-nhap" replace state={{ tu: loc.pathname + loc.search }} />;
  if (nguoiDung.phai_doi_mat_khau) return <DoiMatKhau />;
  return <Outlet />;
}

const Tai = ({ children }: { children: ReactNode }) => <Suspense fallback={<DangTai />}>{children}</Suspense>;

function LoiTuyen() {
  const e = useRouteError() as { status?: number } | undefined;
  return (
    <div className="mx-auto max-w-lg p-6">
      <Trong
        tieuDe={e?.status === 404 ? 'Không tìm thấy trang' : 'Đã xảy ra lỗi khi hiển thị trang'}
        moTa="Bạn có thể quay về trang chủ hoặc tải lại trang."
        hanhDong={<Link className="text-brand-700 underline" to="/">Về trang chủ</Link>}
      />
    </div>
  );
}

export const router = createBrowserRouter([
  { path: '/dang-nhap', element: <DangNhap />, errorElement: <LoiTuyen /> },
  {
    element: <CanDangNhap />,
    errorElement: <LoiTuyen />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Tai><TrangChu /></Tai> },
          { path: 'cong-viec', element: <Tai><CongViecDanhSach /></Tai> },
          { path: 'cong-viec/:id', element: <Tai><CongViecChiTiet /></Tai> },
          { path: 'cong-van-den', element: <Tai><CongVanDenDanhSach /></Tai> },
          { path: 'cong-van-den/:id', element: <Tai><CongVanDenChiTiet /></Tai> },
          { path: 'cong-van-di', element: <Tai><CongVanDiDanhSach /></Tai> },
          { path: 'cong-van-di/:id', element: <Tai><CongVanDiChiTiet /></Tai> },
          { path: 'quan-tri', element: <Tai><QuanTri /></Tai> },
          { path: 'thong-bao', element: <Tai><ThongBao /></Tai> },
          { path: 'doi-mat-khau', element: <DoiMatKhau /> },
          { path: '*', element: <Trong tieuDe="Không tìm thấy trang" hanhDong={<Link className="text-brand-700 underline" to="/">Về trang chủ</Link>} /> },
        ],
      },
    ],
  },
]);
