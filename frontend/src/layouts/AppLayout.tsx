import { useQuery } from '@tanstack/react-query';
import { Bell, Home, Inbox, KeyRound, ListChecks, LogOut, Send, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../app/auth';
import { CapNhatPwa } from '../components/CapNhatPwa';
import { cx } from '../components/ui';
import { api } from '../services/api';

const DIEU_HUONG = [
  { to: '/', ten: 'Trang chủ', icon: Home, end: true },
  { to: '/cong-viec', ten: 'Công việc', icon: ListChecks },
  { to: '/cong-van-den', ten: 'CV đến', icon: Inbox },
  { to: '/cong-van-di', ten: 'CV đi', icon: Send },
];

function useTrucTuyen() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true);
    const b = () => setOn(false);
    window.addEventListener('online', a);
    window.addEventListener('offline', b);
    return () => {
      window.removeEventListener('online', a);
      window.removeEventListener('offline', b);
    };
  }, []);
  return on;
}

export function AppLayout() {
  const { nguoiDung, dangXuat } = useAuth();
  const nav = useNavigate();
  const trucTuyen = useTrucTuyen();
  const [moMenu, setMoMenu] = useState(false);
  const chuaDoc = useQuery({
    queryKey: ['thong-bao', 'chua-doc'],
    queryFn: () => api<{ so_luong: number }>('/thong-bao/chua-doc').then((r) => r.so_luong),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

  return (
    <div className="min-h-dvh pb-16 sm:pb-0">
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">
        Bỏ qua đến nội dung
      </a>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold text-brand-800">
            <img src="/icons/logo.png" alt="" className="size-8" />
            <span className="hidden sm:inline">Công đoàn CFC</span>
          </Link>
          <nav className="ml-4 hidden gap-1 sm:flex" aria-label="Điều hướng chính">
            {DIEU_HUONG.slice(1).map((d) => (
              <NavLink
                key={d.to}
                to={d.to}
                className={({ isActive }) => cx('rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100')}
              >
                {d.ten === 'CV đến' ? 'Công văn đến' : d.ten === 'CV đi' ? 'Công văn đi' : d.ten}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/thong-bao" className="cham relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={`Thông báo${chuaDoc.data ? `, ${chuaDoc.data} chưa đọc` : ''}`}>
              <Bell className="size-5" />
              {!!chuaDoc.data && (
                <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-semibold text-white">
                  {chuaDoc.data > 99 ? '99+' : chuaDoc.data}
                </span>
              )}
            </Link>
            <div className="relative">
              <button
                className="cham flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-100"
                aria-haspopup="menu"
                aria-expanded={moMenu}
                onClick={() => setMoMenu((v) => !v)}
              >
                <span className="grid size-8 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800" aria-hidden>
                  {nguoiDung?.ho_ten.split(' ').pop()?.[0] ?? '?'}
                </span>
                <span className="hidden max-w-40 truncate md:inline">{nguoiDung?.ho_ten}</span>
              </button>
              {moMenu && (
                <div role="menu" className="absolute right-0 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg" onMouseLeave={() => setMoMenu(false)}>
                  <p className="px-3 py-2 text-xs text-slate-500">
                    {nguoiDung?.ho_ten}
                    {nguoiDung?.chuc_vu && <><br />{nguoiDung.chuc_vu}</>}
                  </p>
                  <button role="menuitem" className="cham flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-slate-100" onClick={() => { setMoMenu(false); nav('/doi-mat-khau'); }}>
                    <KeyRound className="size-4" /> Đổi mật khẩu
                  </button>
                  <button
                    role="menuitem"
                    className="cham flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                    onClick={async () => {
                      setMoMenu(false);
                      await dangXuat();
                      nav('/dang-nhap', { replace: true });
                    }}
                  >
                    <LogOut className="size-4" /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        {!trucTuyen && (
          <div role="status" className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-sm text-amber-900">
            <WifiOff className="size-4" /> Mất kết nối mạng – thao tác sẽ không được lưu cho tới khi có mạng
          </div>
        )}
      </header>

      <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-5">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden" aria-label="Điều hướng nhanh">
        {DIEU_HUONG.map((d) => (
          <NavLink
            key={d.to}
            to={d.to}
            end={d.end}
            className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-xs', isActive ? 'text-brand-700' : 'text-slate-500')}
          >
            <d.icon className="size-5" aria-hidden />
            {d.ten}
          </NavLink>
        ))}
      </nav>
      <CapNhatPwa />
    </div>
  );
}
