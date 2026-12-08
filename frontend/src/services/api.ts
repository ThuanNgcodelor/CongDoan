/**
 * Client API dùng chung:
 * - Cookie HttpOnly do trình duyệt tự gửi (same-origin); KHÔNG lưu token trong localStorage.
 * - Gửi X-CSRF-Token (đọc từ cookie cd_csrf) với mọi yêu cầu thay đổi dữ liệu.
 * - 401 → làm mới phiên MỘT lần (single-flight, dùng chung cho mọi yêu cầu đồng thời) rồi thử lại.
 * - Lỗi trả về thông điệp tiếng Việt từ máy chủ.
 */
export class LoiApi extends Error {
  constructor(
    public readonly status: number,
    public readonly ma: string,
    message: string,
    public readonly truong?: Record<string, string>,
    public readonly requestId?: string,
  ) {
    super(message);
  }
}

const docCookie = (ten: string) =>
  document.cookie
    .split('; ')
    .find((c) => c.startsWith(ten + '='))
    ?.slice(ten.length + 1);

let dangLamMoi: Promise<boolean> | null = null;
function lamMoiPhien(): Promise<boolean> {
  dangLamMoi ??= fetch('/api/v1/auth/lam-moi', { method: 'POST', credentials: 'same-origin' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (dangLamMoi = null), 0);
    });
  return dangLamMoi;
}

/** Sự kiện hết phiên để lớp xác thực điều hướng về trang đăng nhập. */
export const HET_PHIEN = 'cfc:het-phien';

type TuyChon = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
};

export function taoUrl(path: string, query?: TuyChon['query']) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const s = qs.toString();
  return `/api/v1${path}${s ? '?' + s : ''}`;
}

export async function api<T = unknown>(path: string, opts: TuyChon = {}, daThuLai = false): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  } else if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    body = '{}';
  }
  if (method !== 'GET') {
    const csrf = docCookie('cd_csrf');
    if (csrf) headers['X-CSRF-Token'] = decodeURIComponent(csrf);
  }

  let res: Response;
  try {
    res = await fetch(taoUrl(path, opts.query), { method, headers, body, credentials: 'same-origin' });
  } catch {
    throw new LoiApi(0, 'MAT_KET_NOI', 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại');
  }

  const laAuth = path === '/auth/dang-nhap' || path === '/auth/lam-moi';
  if (res.status === 401 && !laAuth && !daThuLai) {
    if (await lamMoiPhien()) return api<T>(path, opts, true);
    window.dispatchEvent(new Event(HET_PHIEN));
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const l = (data as { loi?: { ma: string; thong_diep: string; chi_tiet?: { truong?: Record<string, string> }; request_id?: string } } | null)?.loi;
    throw new LoiApi(
      res.status,
      l?.ma ?? 'LOI',
      l?.thong_diep ?? (res.status >= 500 ? 'Máy chủ đang gặp sự cố, vui lòng thử lại sau' : 'Yêu cầu không thành công'),
      l?.chi_tiet?.truong,
      l?.request_id,
    );
  }
  return data as T;
}

export const thongDiepLoi = (e: unknown) => (e instanceof Error ? e.message : 'Đã xảy ra lỗi không xác định');
