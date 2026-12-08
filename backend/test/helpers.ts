/**
 * Môi trường kiểm thử tích hợp: MySQL CSDL riêng `congdoan_test` + Redis DB 4 với tiền tố riêng.
 * Chỉ dọn dữ liệu của CSDL test và các khóa Redis mang tiền tố test (KHÔNG FLUSH Redis dùng chung).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import type { FastifyInstance } from 'fastify';
import { Redis } from 'ioredis';
import { taoUngDung } from '../src/app';
import { loadEnv, type Env } from '../src/config/env';
import { taoRedis } from '../src/core/redis';
import { taoKetNoiDb, type Db } from '../src/database/client';
import { nguoiDung, nguoiDungVaiTro, vaiTro } from '../src/database/schema';
import { khoiTaoDanhMuc } from '../src/database/seed';
import { bamMatKhau } from '../src/modules/auth/routes';
import { eq, inArray } from 'drizzle-orm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MAT_KHAU_TEST = 'MatKhauTest123';

export function envTest(): Env {
  try {
    process.loadEnvFile(path.resolve(__dirname, '../../.env'));
  } catch {
    /* CI có thể cấp biến môi trường trực tiếp */
  }
  return loadEnv({
    ...process.env,
    NODE_ENV: 'test',
    MYSQL_DATABASE: process.env.MYSQL_DATABASE_TEST ?? 'congdoan_test',
    REDIS_DB: process.env.REDIS_DB_TEST ?? '4',
    REDIS_KEY_PREFIX: 'cfc:congdoan:test:',
    APP_URL: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    UPLOAD_DIR: path.resolve(__dirname, '../../storage/test-uploads'),
  });
}

export interface MoiTruong {
  app: FastifyInstance;
  db: Db;
  env: Env;
  dong: () => Promise<void>;
}

const BANG = [
  'binh_luan', 'cong_viec_phoi_hop', 'cong_van_di_phien_ban', 'cong_van_di', 'cong_viec', 'cong_van_den',
  'tep_dinh_kem', 'thong_bao', 'lich_su_xu_ly', 'nhat_ky', 'cau_hinh_he_thong', 'nguoi_dung_vai_tro',
  'vai_tro_quyen', 'vai_tro', 'loai_bao_cao', 'nguoi_dung',
];

async function donRedisTest(env: Env) {
  const r = new Redis({ host: env.REDIS_HOST, port: env.REDIS_PORT, password: env.REDIS_PASSWORD, db: env.REDIS_DB, lazyConnect: true });
  await r.connect();
  let cursor = '0';
  do {
    const [c, keys] = await r.scan(cursor, 'MATCH', `${env.REDIS_KEY_PREFIX}*`, 'COUNT', 200);
    cursor = c;
    if (keys.length) await r.del(...keys);
  } while (cursor !== '0');
  r.disconnect();
}

export async function taoMoiTruong(): Promise<MoiTruong> {
  const env = envTest();
  if (!env.MYSQL_DATABASE.endsWith('_test')) throw new Error('Từ chối chạy test trên CSDL không phải *_test');
  const { db, pool } = taoKetNoiDb(env);
  await migrate(db, { migrationsFolder: path.resolve(__dirname, '../drizzle') });
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0`);
  for (const b of BANG) await db.execute(sql.raw(`TRUNCATE TABLE \`${b}\``));
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1`);
  await khoiTaoDanhMuc(db);
  await donRedisTest(env);
  const redis = taoRedis(env);
  redis.on('error', () => undefined);
  await redis.connect();
  const app = await taoUngDung({ env, db, redis }, { logger: false });
  await app.ready();
  return {
    app,
    db,
    env,
    dong: async () => {
      await app.close();
      await pool.end();
      redis.disconnect();
    },
  };
}

export async function taoNguoiDung(db: Db, ten: string, vaiTroMa: string[], opts: { phaiDoi?: boolean } = {}) {
  const [r] = await db
    .insert(nguoiDung)
    .values({ ten_dang_nhap: ten, ho_ten: `Người ${ten}`, mat_khau_hash: await bamMatKhau(MAT_KHAU_TEST), phai_doi_mat_khau: opts.phaiDoi ?? false })
    .$returningId();
  if (vaiTroMa.length) {
    const vts = await db.select().from(vaiTro).where(inArray(vaiTro.ma, vaiTroMa));
    await db.insert(nguoiDungVaiTro).values(vts.map((v) => ({ nguoi_dung_id: r!.id, vai_tro_id: v.id })));
  }
  return r!.id;
}

export async function khoaNguoiDung(db: Db, id: number) {
  await db.update(nguoiDung).set({ trang_thai: 'khoa' }).where(eq(nguoiDung.id, id));
}

/** Máy khách giả lập trình duyệt: giữ cookie theo tên, tự gửi X-CSRF-Token. */
export class MayKhach {
  cookies = new Map<string, string>();
  constructor(private readonly app: FastifyInstance) {}

  private capNhat(setCookie: string | string[] | undefined) {
    for (const c of [setCookie ?? []].flat()) {
      const [kv] = c.split(';');
      const i = kv!.indexOf('=');
      const k = kv!.slice(0, i);
      const v = kv!.slice(i + 1);
      if (!v || /max-age=0|expires=thu, 01 jan 1970/i.test(c)) this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
  }

  async goi(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await this.app.inject({
      method,
      url: `/api/v1${url}`,
      payload: body as object | undefined,
      headers: {
        cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        ...(method !== 'GET' && this.cookies.get('cd_csrf') ? { 'x-csrf-token': this.cookies.get('cd_csrf')! } : {}),
        ...headers,
      },
    });
    this.capNhat(res.headers['set-cookie']);
    return { status: res.statusCode, body: res.body ? (JSON.parse(res.body) as any) : null, headers: res.headers };
  }

  async dangNhap(ten: string, mk = MAT_KHAU_TEST) {
    return this.goi('POST', '/auth/dang-nhap', { ten_dang_nhap: ten, mat_khau: mk });
  }
}
