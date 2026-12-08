import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './ui';

/** Có phiên bản mới → hỏi người dùng tải lại (không tự tải lại khi đang nhập liệu). */
export function CapNhatPwa() {
  const {
    needRefresh: [canCapNhat, setCanCapNhat],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) setInterval(() => reg.update().catch(() => undefined), 60 * 60 * 1000);
    },
  });
  if (!canCapNhat) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 p-3 text-sm text-white shadow-xl sm:bottom-6">
      <RefreshCw className="size-5 shrink-0" aria-hidden />
      <span className="flex-1">Đã có phiên bản mới. Lưu công việc đang làm rồi cập nhật.</span>
      <Button bienThe="nhat" className="text-white hover:bg-white/10" onClick={() => setCanCapNhat(false)}>
        Để sau
      </Button>
      <Button onClick={() => updateServiceWorker(true)}>Cập nhật</Button>
    </div>
  );
}
