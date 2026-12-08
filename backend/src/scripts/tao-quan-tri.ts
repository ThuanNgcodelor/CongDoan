/**
 * Tạo tài khoản quản trị đầu tiên (hoặc gán thêm vai trò cho tài khoản có sẵn).
 * KHÔNG có mật khẩu mặc định. Mật khẩu nhập ẩn từ bàn phím, hoặc qua biến môi trường
 * CD_MAT_KHAU_QUAN_TRI (dùng cho tự động hóa; xóa ngay sau khi dùng). Lần đăng nhập đầu bắt buộc đổi mật khẩu.
 *
 * Dùng: pnpm --filter @cfc/backend tao-quan-tri -- --ten <ten_dang_nhap> --ho-ten "<Họ tên>" [--vai-tro quan_tri_ky_thuat]
 */
import readline from 'node:readline';
import { matKhauMoiSchema } from '@cfc/shared';
import { and, eq } from 'drizzle-orm';
import { loadEnv } from '../config/env';
import { taoKetNoiDb } from '../database/client';
import { nguoiDung, nguoiDungVaiTro, nhatKy, vaiTro } from '../database/schema';
import { khoiTaoDanhMuc } from '../database/seed';
import { bamMatKhau } from '../modules/auth/routes';

function thamSo(ten: string): string | undefined {
  const i = process.argv.indexOf(`--${ten}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function nhapAn(cauHoi: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let daHoi = false;
    out._writeToOutput = (s: string) => {
      if (!daHoi) {
        out.output.write(s);
        daHoi = true;
      } else if (s.includes('\n')) out.output.write('\n');
    };
    rl.question(cauHoi, (a) => {
      rl.close();
      resolve(a);
    });
  });
}

async function main() {
  const ten = thamSo('ten')?.trim().toLowerCase();
  const hoTen = thamSo('ho-ten')?.trim();
  const maVaiTro = thamSo('vai-tro') ?? 'quan_tri_ky_thuat';
  if (!ten || !/^[a-z0-9._-]{3,60}$/.test(ten)) throw new Error('Thiếu hoặc sai --ten (chữ thường không dấu, số, . _ -; 3–60 ký tự)');

  const env = loadEnv();
  const { db, pool } = taoKetNoiDb(env);
  try {
    await khoiTaoDanhMuc(db);
    const [vt] = await db.select().from(vaiTro).where(eq(vaiTro.ma, maVaiTro)).limit(1);
    if (!vt) throw new Error(`Không có vai trò "${maVaiTro}"`);

    const [co] = await db.select().from(nguoiDung).where(eq(nguoiDung.ten_dang_nhap, ten)).limit(1);
    let uid: number;
    if (co) {
      uid = co.id;
      console.log(`Tài khoản "${ten}" đã tồn tại – chỉ gán thêm vai trò "${maVaiTro}" (không đổi mật khẩu).`);
    } else {
      if (!hoTen) throw new Error('Tạo mới cần --ho-ten "<Họ tên>"');
      const mk = process.env.CD_MAT_KHAU_QUAN_TRI ?? (await nhapAn('Mật khẩu tạm (≥10 ký tự, có chữ và số): '));
      const kq = matKhauMoiSchema.safeParse(mk);
      if (!kq.success) throw new Error(kq.error.issues[0]?.message ?? 'Mật khẩu không hợp lệ');
      if (!process.env.CD_MAT_KHAU_QUAN_TRI) {
        const lai = await nhapAn('Nhập lại mật khẩu: ');
        if (lai !== mk) throw new Error('Hai lần nhập mật khẩu không khớp');
      }
      const [r] = await db
        .insert(nguoiDung)
        .values({ ten_dang_nhap: ten, ho_ten: hoTen, mat_khau_hash: await bamMatKhau(mk), phai_doi_mat_khau: true })
        .$returningId();
      uid = r!.id;
      console.log(`Đã tạo tài khoản "${ten}" (bắt buộc đổi mật khẩu khi đăng nhập lần đầu).`);
    }
    const gan = await db
      .select()
      .from(nguoiDungVaiTro)
      .where(and(eq(nguoiDungVaiTro.nguoi_dung_id, uid), eq(nguoiDungVaiTro.vai_tro_id, vt.id)))
      .limit(1);
    if (!gan.length) await db.insert(nguoiDungVaiTro).values({ nguoi_dung_id: uid, vai_tro_id: vt.id });
    await db.insert(nhatKy).values({ nguoi_dung_id: null, hanh_dong: 'cli_tao_quan_tri', doi_tuong: 'nguoi_dung', doi_tuong_id: uid, ly_do: `vai trò ${maVaiTro}` });
    console.log('Hoàn tất.');
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error('Lỗi:', e instanceof Error ? e.message : e);
  process.exit(1);
});
