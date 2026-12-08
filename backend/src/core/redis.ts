import { Redis } from 'ioredis';
import type { Env } from '../config/env';

/** Redis dùng DB logic riêng + tiền tố khóa riêng, không đụng dữ liệu ứng dụng khác. */
export function taoRedis(env: Env) {
  return new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD,
    db: env.REDIS_DB,
    keyPrefix: env.REDIS_KEY_PREFIX,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true,
    connectTimeout: 3000,
  });
}
