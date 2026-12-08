import type { MaQuyen, PhienDangNhap } from '@cfc/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { HET_PHIEN, LoiApi, api } from '../services/api';

interface AuthCtx {
  nguoiDung: PhienDangNhap | null;
  dangTai: boolean;
  co: (...q: MaQuyen[]) => boolean;
  datNguoiDung: (nd: PhienDangNhap | null) => void;
  dangXuat: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['toi'],
    queryFn: async () => {
      try {
        return (await api<{ nguoi_dung: PhienDangNhap }>('/auth/toi')).nguoi_dung;
      } catch (e) {
        if (e instanceof LoiApi && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const datNguoiDung = useCallback(
    (nd: PhienDangNhap | null) => {
      if (!nd) qc.removeQueries({ predicate: (x) => x.queryKey[0] !== 'toi' }); // xóa dữ liệu riêng tư khỏi bộ nhớ
      qc.setQueryData(['toi'], nd);
    },
    [qc],
  );

  useEffect(() => {
    const h = () => datNguoiDung(null);
    window.addEventListener(HET_PHIEN, h);
    return () => window.removeEventListener(HET_PHIEN, h);
  }, [datNguoiDung]);

  const dangXuat = useCallback(async () => {
    await api('/auth/dang-xuat', { method: 'POST' }).catch(() => undefined);
    qc.clear();
    qc.setQueryData(['toi'], null);
  }, [qc]);

  const value = useMemo<AuthCtx>(() => {
    const nd = q.data ?? null;
    const quyen = new Set(nd?.quyen ?? []);
    return {
      nguoiDung: nd,
      dangTai: q.isLoading,
      co: (...ds) => ds.some((x) => quyen.has(x)),
      datNguoiDung,
      dangXuat,
    };
  }, [q.data, q.isLoading, datNguoiDung, dangXuat]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth phải nằm trong AuthProvider');
  return c;
}
