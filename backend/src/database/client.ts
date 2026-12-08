import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import type { Env } from '../config/env';
import * as schema from './schema';

export type Db = MySql2Database<typeof schema>;

export function taoKetNoiDb(env: Env) {
  const pool = mysql.createPool({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    connectionLimit: 10,
    timezone: 'Z', // lưu và đọc thời điểm theo UTC
    dateStrings: ['DATE'], // cột DATE trả về chuỗi YYYY-MM-DD, không lệch múi giờ
    charset: 'utf8mb4',
  });
  const db = drizzle(pool, { schema, mode: 'default' });
  return { db, pool };
}
