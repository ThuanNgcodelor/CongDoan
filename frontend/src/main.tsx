import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { AuthProvider } from './app/auth';
import { router } from './app/router';
import { PhanHoiProvider } from './components/phan-hoi';
import { LoiApi } from './services/api';
import './styles/index.css';

const qc = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: true,
      // không thử lại lỗi quyền/không tìm thấy/dữ liệu
      retry: (n, e) => !(e instanceof LoiApi && e.status >= 400 && e.status < 500) && n < 2,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <PhanHoiProvider>
          <RouterProvider router={router} />
        </PhanHoiProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
