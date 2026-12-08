/** Chạy migration Drizzle (thư mục backend/drizzle) rồi khởi tạo dữ liệu danh mục tối thiểu. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { loadEnv } from '../config/env';
import { taoKetNoiDb } from './client';
import { khoiTaoDanhMuc } from './seed';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const env = loadEnv();
  const { db, pool } = taoKetNoiDb(env);
  try {
    // chạy từ src/database (tsx) hoặc dist/ (bản build)
    const folder = [path.resolve(__dirname, '../../drizzle'), path.resolve(__dirname, '../drizzle')].find((p) =>
      fs.existsSync(path.join(p, 'meta', '_journal.json')),
    );
    if (!folder) throw new Error('Không tìm thấy thư mục migration backend/drizzle');
    await migrate(db, { migrationsFolder: folder });
    console.log('Đã chạy migration:', env.MYSQL_DATABASE);
    await khoiTaoDanhMuc(db);
    console.log('Đã khởi tạo danh mục (vai trò đề xuất, loại báo cáo) nếu chưa có');
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
