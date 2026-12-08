import { loadEnv } from './config/env';
import { taoUngDung } from './app';
import { taoRedis } from './core/redis';
import { taoKetNoiDb } from './database/client';
import { batDauNhacHan } from './modules/cong-viec/nhac-han';

async function main() {
  const env = loadEnv();
  const { db, pool } = taoKetNoiDb(env);
  const redis = taoRedis(env);
  redis.on('error', () => {
    /* lỗi Redis được xử lý an toàn ở từng thao tác (trả 503) */
  });
  await redis.connect().catch(() => undefined);

  const app = await taoUngDung({ env, db, redis });
  const dungNhacHan = batDauNhacHan(app);

  const dung = async () => {
    app.log.info('Đang dừng máy chủ…');
    dungNhacHan();
    await app.close();
    await pool.end();
    redis.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', dung);
  process.on('SIGTERM', dung);

  await app.listen({ host: env.HOST, port: env.PORT });
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
