/**
 * Quản lý phiên đăng nhập (PLAN §12):
 * - Access JWT ngắn hạn + Refresh JWT, cả hai nằm trong cookie HttpOnly.
 * - Phiên lưu trong Redis (TTL = hạn refresh). Mỗi lần refresh xoay vòng jti; chỉ lưu HASH của jti.
 * - Dùng lại refresh token cũ (ngoài cửa sổ ân hạn đồng thời) ⇒ coi là bị đánh cắp ⇒ thu hồi cả phiên.
 * - Access token kiểm tra phiên còn tồn tại ở MỖI yêu cầu ⇒ thu hồi có hiệu lực ngay.
 * - Redis lỗi ⇒ ném lỗi dịch vụ (thất bại an toàn, không cho qua).
 */
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Redis } from 'ioredis';
import { SignJWT, jwtVerify } from 'jose';
import type { Env } from '../config/env';
import { loi } from './loi';

export interface DuLieuPhien {
  uid: number;
  jti_hash: string; // hash jti refresh hiện hành
  jti_cu_hash: string | null; // hash jti vừa bị xoay (cho phép ân hạn đồng thời)
  xoay_luc: number; // ms
  csrf: string;
  tao_luc: number;
  ua: string | null;
}

const ANH_HAN_DONG_THOI_MS = 15_000;

/**
 * KEYS[1] = phiên; ARGV = uid, hash jti gửi lên, hash jti mới, now(ms), ân hạn(ms)
 * Trả: -1 không có phiên/sai chủ, 1 xoay thành công, 2 ân hạn đồng thời, 0 tái sử dụng token cũ.
 */
const LUA_XOAY = `
local uid = redis.call('HGET', KEYS[1], 'uid')
if (not uid) or uid ~= ARGV[1] then return -1 end
local cur = redis.call('HGET', KEYS[1], 'jti_hash')
if cur == ARGV[2] then
  redis.call('HSET', KEYS[1], 'jti_hash', ARGV[3], 'jti_cu_hash', ARGV[2], 'xoay_luc', ARGV[4])
  return 1
end
local cu = redis.call('HGET', KEYS[1], 'jti_cu_hash')
local luc = tonumber(redis.call('HGET', KEYS[1], 'xoay_luc') or '0')
if cu == ARGV[2] and (tonumber(ARGV[4]) - luc) < tonumber(ARGV[5]) then return 2 end
return 0
`;
const bam = (s: string) => createHash('sha256').update(s).digest('hex');
const bangNhau = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export class DichVuPhien {
  private readonly accessKey: Uint8Array;
  private readonly refreshKey: Uint8Array;

  constructor(
    private readonly redis: Redis,
    private readonly env: Env,
  ) {
    this.accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
    this.refreshKey = new TextEncoder().encode(env.JWT_REFRESH_SECRET);
  }

  private khoa = (sid: string) => `phien:${sid}`;
  private khoaDsPhien = (uid: number) => `phien_nd:${uid}`;

  private async goi<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof Error && 'statusCode' in e) throw e;
      throw loi.dichVu();
    }
  }

  private async kyAccess(uid: number, sid: string) {
    return new SignJWT({ sid })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(String(uid))
      .setIssuedAt()
      .setAudience('cfc-congdoan:access')
      .setExpirationTime(`${this.env.JWT_ACCESS_EXPIRES_SEC}s`)
      .sign(this.accessKey);
  }

  private async kyRefresh(uid: number, sid: string, jti: string) {
    return new SignJWT({ sid })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(String(uid))
      .setJti(jti)
      .setIssuedAt()
      .setAudience('cfc-congdoan:refresh')
      .setExpirationTime(`${this.env.JWT_REFRESH_EXPIRES_SEC}s`)
      .sign(this.refreshKey);
  }

  async tao(uid: number, ua: string | null) {
    const sid = randomUUID();
    const jti = randomUUID();
    const csrf = randomBytes(32).toString('base64url');
    const ttl = this.env.JWT_REFRESH_EXPIRES_SEC;
    await this.goi(async () => {
      await this.redis
        .multi()
        .hset(this.khoa(sid), { uid: String(uid), jti_hash: bam(jti), jti_cu_hash: '', xoay_luc: String(Date.now()), csrf, tao_luc: String(Date.now()), ua: ua ?? '' })
        .expire(this.khoa(sid), ttl)
        .sadd(this.khoaDsPhien(uid), sid)
        .expire(this.khoaDsPhien(uid), ttl)
        .exec();
    });
    return { sid, csrf, access: await this.kyAccess(uid, sid), refresh: await this.kyRefresh(uid, sid, jti) };
  }

  private async doc(sid: string): Promise<DuLieuPhien | null> {
    const h = await this.goi(() => this.redis.hgetall(this.khoa(sid)));
    if (!h || !h.uid) return null;
    return {
      uid: Number(h.uid),
      jti_hash: h.jti_hash ?? '',
      jti_cu_hash: h.jti_cu_hash || null,
      xoay_luc: Number(h.xoay_luc ?? 0),
      csrf: h.csrf ?? '',
      tao_luc: Number(h.tao_luc ?? 0),
      ua: h.ua || null,
    };
  }

  /** Xác thực access token + phiên còn hiệu lực. */
  async xacThucAccess(token: string): Promise<{ uid: number; sid: string; phien: DuLieuPhien }> {
    let uid: number;
    let sid: string;
    try {
      const { payload } = await jwtVerify(token, this.accessKey, { audience: 'cfc-congdoan:access', algorithms: ['HS256'] });
      uid = Number(payload.sub);
      sid = String(payload.sid);
    } catch {
      throw loi.chuaDangNhap();
    }
    const phien = await this.doc(sid);
    if (!phien || phien.uid !== uid) throw loi.chuaDangNhap();
    return { uid, sid, phien };
  }

  /**
   * Làm mới. Trả về:
   *  - { loai: 'xoay', access, refresh } khi xoay vòng bình thường
   *  - { loai: 'an_han', access } khi một tab khác vừa xoay (chỉ cấp access mới; cookie refresh mới đã có ở trình duyệt)
   */
  async lamMoi(token: string) {
    let uid: number;
    let sid: string;
    let jti: string;
    try {
      const { payload } = await jwtVerify(token, this.refreshKey, { audience: 'cfc-congdoan:refresh', algorithms: ['HS256'] });
      uid = Number(payload.sub);
      sid = String(payload.sid);
      jti = String(payload.jti);
    } catch {
      throw loi.chuaDangNhap();
    }
    const h = bam(jti);
    const jtiMoi = randomUUID();
    // So sánh-và-hoán-đổi nguyên tử bằng Lua: chỉ 1 yêu cầu đồng thời xoay thành công
    const kq = (await this.goi(() =>
      this.redis.eval(LUA_XOAY, 1, this.khoa(sid), String(uid), h, bam(jtiMoi), String(Date.now()), String(ANH_HAN_DONG_THOI_MS)),
    )) as number;
    if (kq === 1) {
      return { loai: 'xoay' as const, uid, access: await this.kyAccess(uid, sid), refresh: await this.kyRefresh(uid, sid, jtiMoi) };
    }
    if (kq === 2) return { loai: 'an_han' as const, uid, access: await this.kyAccess(uid, sid) };
    if (kq === 0) {
      // Tái sử dụng refresh token đã bị xoay ⇒ coi như bị đánh cắp ⇒ thu hồi phiên
      await this.thuHoi(sid, uid);
      throw loi.chuaDangNhap('Phát hiện phiên bất thường, vui lòng đăng nhập lại');
    }
    throw loi.chuaDangNhap();
  }

  kiemTraCsrf(phien: DuLieuPhien, header: string | undefined): boolean {
    return !!header && bangNhau(header, phien.csrf);
  }

  async thuHoi(sid: string, uid?: number) {
    await this.goi(async () => {
      const m = this.redis.multi().del(this.khoa(sid));
      if (uid) m.srem(this.khoaDsPhien(uid), sid);
      await m.exec();
    });
  }

  /** Thu hồi mọi phiên của người dùng (đổi mật khẩu, khóa tài khoản, đổi vai trò). Có thể giữ lại 1 phiên. */
  async thuHoiTatCa(uid: number, giuLai?: string) {
    await this.goi(async () => {
      const ds = await this.redis.smembers(this.khoaDsPhien(uid));
      const xoa = ds.filter((s) => s !== giuLai);
      if (!xoa.length) return;
      await this.redis
        .multi()
        .del(...xoa.map((s) => this.khoa(s)))
        .srem(this.khoaDsPhien(uid), ...xoa)
        .exec();
    });
  }

  async ping() {
    return this.goi(() => this.redis.ping());
  }
}
