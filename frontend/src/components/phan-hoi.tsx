/**
 * Phản hồi dùng chung: Toast, Modal, Hộp xác nhận (thay cho alert/confirm/prompt của trình duyệt).
 * - Modal có focus trap đơn giản, đóng bằng Esc, trả focus về phần tử trước đó.
 * - Hộp xác nhận hành động nguy hiểm có thể yêu cầu nhập lý do.
 */
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Field, Textarea, cx } from './ui';

// ───────── Toast ─────────
type LoaiToast = 'thanh_cong' | 'loi' | 'thong_tin';
interface ToastItem { id: number; loai: LoaiToast; noiDung: string }
interface PhanHoiCtx {
  bao: (noiDung: string, loai?: LoaiToast) => void;
  xacNhan: (o: TuyChonXacNhan) => Promise<{ dongY: boolean; lyDo?: string }>;
}
interface TuyChonXacNhan {
  tieuDe: string;
  noiDung?: ReactNode;
  nutDongY?: string;
  nguyHiem?: boolean;
  canLyDo?: boolean;
  nhanLyDo?: string;
}

const Ctx = createContext<PhanHoiCtx | null>(null);

export function PhanHoiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hop, setHop] = useState<(TuyChonXacNhan & { tra: (v: { dongY: boolean; lyDo?: string }) => void }) | null>(null);
  const dem = useRef(0);

  const bao = useCallback((noiDung: string, loai: LoaiToast = 'thanh_cong') => {
    const id = ++dem.current;
    setToasts((t) => [...t.slice(-3), { id, loai, noiDung }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), loai === 'loi' ? 7000 : 4000);
  }, []);

  const xacNhan = useCallback(
    (o: TuyChonXacNhan) => new Promise<{ dongY: boolean; lyDo?: string }>((tra) => setHop({ ...o, tra })),
    [],
  );

  const value = useMemo(() => ({ bao, xacNhan }), [bao, xacNhan]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.loai === 'loi' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-lg px-4 py-3 text-sm shadow-lg ring-1',
              t.loai === 'thanh_cong' && 'bg-emerald-50 text-emerald-900 ring-emerald-200',
              t.loai === 'loi' && 'bg-red-50 text-red-900 ring-red-200',
              t.loai === 'thong_tin' && 'bg-white text-slate-900 ring-slate-200',
            )}
          >
            {t.loai === 'thanh_cong' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : t.loai === 'loi' ? <TriangleAlert className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
            <span className="flex-1">{t.noiDung}</span>
            <button aria-label="Đóng thông báo" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
      {hop && (
        <HopXacNhan
          {...hop}
          dong={(v) => {
            hop.tra(v);
            setHop(null);
          }}
        />
      )}
    </Ctx.Provider>
  );
}

export function usePhanHoi() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePhanHoi phải nằm trong PhanHoiProvider');
  return c;
}

function HopXacNhan({ tieuDe, noiDung, nutDongY = 'Đồng ý', nguyHiem, canLyDo, nhanLyDo = 'Lý do', dong }: TuyChonXacNhan & { dong: (v: { dongY: boolean; lyDo?: string }) => void }) {
  const [lyDo, setLyDo] = useState('');
  const [loi, setLoi] = useState<string>();
  return (
    <Modal
      mo
      tieuDe={tieuDe}
      dong={() => dong({ dongY: false })}
      chan={
        <>
          <Button bienThe="phu" onClick={() => dong({ dongY: false })}>
            Hủy
          </Button>
          <Button
            bienThe={nguyHiem ? 'nguy_hiem' : 'chinh'}
            onClick={() => {
              if (canLyDo && !lyDo.trim()) return setLoi(`Vui lòng nhập ${nhanLyDo.toLowerCase()}`);
              dong({ dongY: true, lyDo: lyDo.trim() || undefined });
            }}
          >
            {nutDongY}
          </Button>
        </>
      }
    >
      {noiDung && <div className="text-sm text-slate-600">{noiDung}</div>}
      {canLyDo && (
        <div className="mt-3">
          <Field nhan={nhanLyDo} batBuoc loi={loi}>
            {(id, aria) => <Textarea id={id} {...aria} rows={3} value={lyDo} onChange={(e) => setLyDo(e.target.value)} maxLength={2000} autoFocus />}
          </Field>
        </div>
      )}
    </Modal>
  );
}

// ───────── Modal ─────────
export function Modal({ mo, tieuDe, dong, children, chan, rong }: { mo: boolean; tieuDe: string; dong: () => void; children: ReactNode; chan?: ReactNode; rong?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const tieuDeId = useId();
  const dongRef = useRef(dong);
  useEffect(() => {
    dongRef.current = dong;
  });
  useEffect(() => {
    if (!mo) return;
    const truoc = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const dsFocus = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? []).filter((x) => !x.hasAttribute('disabled'));
    (el?.querySelector<HTMLElement>('[autofocus]') ?? dsFocus()[0])?.focus();
    const phim = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dongRef.current();
      if (e.key === 'Tab') {
        const ds = dsFocus();
        if (!ds.length) return;
        const dau = ds[0]!;
        const cuoi = ds[ds.length - 1]!;
        if (e.shiftKey && document.activeElement === dau) {
          e.preventDefault();
          cuoi.focus();
        } else if (!e.shiftKey && document.activeElement === cuoi) {
          e.preventDefault();
          dau.focus();
        }
      }
    };
    document.addEventListener('keydown', phim);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', phim);
      document.body.style.overflow = '';
      truoc?.focus();
    };
  }, [mo]);
  if (!mo) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && dong()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tieuDeId}
        className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', rong ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id={tieuDeId} className="text-lg font-semibold">
            {tieuDe}
          </h2>
          <button className="cham rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Đóng" onClick={dong}>
            <X className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {chan && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{chan}</footer>}
      </div>
    </div>
  );
}
