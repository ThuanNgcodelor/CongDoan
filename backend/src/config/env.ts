/** Đọc và kiểm tra biến môi trường khi khởi động. Thiếu hoặc yếu secret → dừng ngay. */
import { z } from 'zod';

const secret = (ten: string) =>
  z
    .string({ error: `Thiếu ${ten}` })
    .min(32, `${ten} phải dài tối thiểu 32 ký tự`)
    .refine((s) => !/^(changeme|secret|password)/i.test(s), `${ten} quá yếu`);

const boolStr = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

export const envSchema = z
  .object({
    APP_NAME: z.string().default('Công đoàn CFC'),
    APP_URL: z.url().default('http://localhost:5173'),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MYSQL_HOST: z.string().default('127.0.0.1'),
    MYSQL_PORT: z.coerce.number().int().default(3306),
    MYSQL_DATABASE: z.string().min(1),
    MYSQL_USER: z.string().min(1),
    MYSQL_PASSWORD: z.string().min(1, 'Thiếu MYSQL_PASSWORD'),
    REDIS_HOST: z.string().default('127.0.0.1'),
    REDIS_PORT: z.coerce.number().int().default(6390),
    REDIS_PASSWORD: z.string().optional().transform((v) => v || undefined),
    REDIS_DB: z.coerce.number().int().min(0).max(15).default(3),
    REDIS_KEY_PREFIX: z.string().min(3).default('cfc:congdoan:dev:'),
    JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
    JWT_REFRESH_SECRET: secret('JWT_REFRESH_SECRET'),
    JWT_ACCESS_EXPIRES_SEC: z.coerce.number().int().min(60).default(900),
    JWT_REFRESH_EXPIRES_SEC: z.coerce.number().int().min(3600).default(604800),
    COOKIE_SECURE: boolStr,
    TRUST_PROXY: z.string().default('127.0.0.1'),
    UPLOAD_DIR: z.string().default('./storage/uploads'),
    MAX_UPLOAD_SIZE: z.coerce.number().int().min(1024).default(20 * 1024 * 1024),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    WEB_DIST_DIR: z.string().optional(),
  })
  .refine((e) => e.JWT_ACCESS_SECRET !== e.JWT_REFRESH_SECRET, {
    message: 'JWT_ACCESS_SECRET và JWT_REFRESH_SECRET phải khác nhau',
    path: ['JWT_REFRESH_SECRET'],
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.COOKIE_SECURE, {
    message: 'Production bắt buộc COOKIE_SECURE=true',
    path: ['COOKIE_SECURE'],
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const r = envSchema.safeParse(source);
  if (!r.success) {
    const loi = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Cấu hình môi trường không hợp lệ:\n${loi}`);
  }
  return r.data;
}
