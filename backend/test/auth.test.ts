import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MAT_KHAU_TEST, MayKhach, khoaNguoiDung, taoMoiTruong, taoNguoiDung, type MoiTruong } from './helpers';

let mt: MoiTruong;
let idCanBo: number;

beforeAll(async () => {
  mt = await taoMoiTruong();
  await taoNguoiDung(mt.db, 'quantri', ['quan_tri_ky_thuat']);
  idCanBo = await taoNguoiDung(mt.db, 'canbo', ['can_bo']);
  await taoNguoiDung(mt.db, 'moitao', ['can_bo'], { phaiDoi: true });
  await taoNguoiDung(mt.db, 'khoasai', ['can_bo']);
});
afterAll(async () => mt?.dong());

describe('Đăng nhập', () => {
  it('đúng mật khẩu → cookie HttpOnly + thông tin phiên, không lộ hash', async () => {
    const k = new MayKhach(mt.app);
    const r = await k.dangNhap('canbo');
    expect(r.status).toBe(200);
    expect(r.body.nguoi_dung.ten_dang_nhap).toBe('canbo');
    expect(JSON.stringify(r.body)).not.toContain('mat_khau');
    const sc = [r.headers['set-cookie']].flat().join('\n');
    expect(sc).toMatch(/cd_at=.*HttpOnly/i);
    expect(sc).toMatch(/cd_rt=.*Path=\/api\/v1\/auth.*HttpOnly/i);
    expect(sc).toMatch(/SameSite=Strict/i);
    expect((await k.goi('GET', '/auth/toi')).status).toBe(200);
  });

  it('sai mật khẩu và tài khoản không tồn tại trả cùng thông điệp', async () => {
    const a = await new MayKhach(mt.app).dangNhap('canbo', 'SaiMatKhau999');
    const b = await new MayKhach(mt.app).dangNhap('khongcoai', 'SaiMatKhau999');
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.loi.thong_diep).toBe(b.body.loi.thong_diep);
  });

  it('sai 5 lần → tạm khóa, kể cả khi sau đó nhập đúng', async () => {
    for (let i = 0; i < 5; i++) await new MayKhach(mt.app).dangNhap('khoasai', 'SaiMatKhau999');
    const r = await new MayKhach(mt.app).dangNhap('khoasai');
    expect(r.status).toBe(429);
  });

  it('chưa đăng nhập → 401; thiếu quyền → 403', async () => {
    expect((await new MayKhach(mt.app).goi('GET', '/cong-viec')).status).toBe(401);
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    expect((await k.goi('GET', '/quan-tri/nguoi-dung')).status).toBe(403);
    expect((await k.goi('POST', '/cong-van-den', {})).status).toBe(403);
  });

  it('tài khoản phải đổi mật khẩu chỉ gọi được API tài khoản', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('moitao');
    expect((await k.goi('GET', '/cong-viec')).status).toBe(403);
    const r = await k.goi('POST', '/auth/doi-mat-khau', { mat_khau_cu: MAT_KHAU_TEST, mat_khau_moi: 'MatKhauMoi2026x' });
    expect(r.status).toBe(200);
    expect((await k.goi('GET', '/cong-viec')).status).toBe(200);
  });
});

describe('CSRF và Origin', () => {
  it('thiếu hoặc sai X-CSRF-Token → 403', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    expect((await k.goi('POST', '/thong-bao/da-doc', { tat_ca: true }, { 'x-csrf-token': 'sai' })).status).toBe(403);
    const csrf = k.cookies.get('cd_csrf');
    k.cookies.delete('cd_csrf');
    expect((await k.goi('POST', '/thong-bao/da-doc', { tat_ca: true })).status).toBe(403);
    k.cookies.set('cd_csrf', csrf!);
    expect((await k.goi('POST', '/thong-bao/da-doc', { tat_ca: true })).status).toBe(200);
  });

  it('Origin lạ → 403', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    expect((await k.goi('POST', '/thong-bao/da-doc', { tat_ca: true }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await new MayKhach(mt.app).goi('POST', '/auth/dang-nhap', { ten_dang_nhap: 'canbo', mat_khau: MAT_KHAU_TEST }, { origin: 'https://evil.example' })).status).toBe(403);
  });
});

describe('Làm mới phiên (refresh rotation)', () => {
  it('xoay vòng, ân hạn đồng thời, phát hiện dùng lại token cũ → thu hồi phiên', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    const rtCu = k.cookies.get('cd_rt')!;
    const r1 = await k.goi('POST', '/auth/lam-moi');
    expect(r1.status).toBe(200);
    const rtMoi = k.cookies.get('cd_rt')!;
    expect(rtMoi).not.toBe(rtCu);

    // tab khác gửi token cũ ngay sau đó (trong 15s) → chỉ cấp access mới, không thu hồi
    const tab2 = new MayKhach(mt.app);
    tab2.cookies.set('cd_rt', rtCu);
    const r2 = await tab2.goi('POST', '/auth/lam-moi');
    expect(r2.status).toBe(200);
    expect(tab2.cookies.get('cd_rt')).toBe(rtCu); // không cấp refresh mới

    // quá cửa sổ ân hạn mà vẫn dùng token cũ → coi là bị đánh cắp → thu hồi
    const goc = Date.now;
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => goc() + 20_000);
    try {
      const tanCong = new MayKhach(mt.app);
      tanCong.cookies.set('cd_rt', rtCu);
      expect((await tanCong.goi('POST', '/auth/lam-moi')).status).toBe(401);
    } finally {
      spy.mockRestore();
    }
    // phiên thật cũng bị thu hồi
    expect((await k.goi('GET', '/auth/toi')).status).toBe(401);
    expect((await k.goi('POST', '/auth/lam-moi')).status).toBe(401);
  });

  it('đăng xuất thu hồi phiên ngay (access cũ không dùng lại được)', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    const at = k.cookies.get('cd_at')!;
    const csrf = k.cookies.get('cd_csrf')!;
    expect((await k.goi('POST', '/auth/dang-xuat')).status).toBe(200);
    const lai = new MayKhach(mt.app);
    lai.cookies.set('cd_at', at);
    lai.cookies.set('cd_csrf', csrf);
    expect((await lai.goi('GET', '/auth/toi')).status).toBe(401);
  });

  it('khóa tài khoản → phiên đang mở bị từ chối ngay', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('canbo');
    await khoaNguoiDung(mt.db, idCanBo);
    expect((await k.goi('GET', '/auth/toi')).status).toBe(401);
  });
});

describe('Quản trị', () => {
  it('quản trị kỹ thuật tạo tài khoản; người mới phải đổi mật khẩu; không có quyền duyệt nghiệp vụ', async () => {
    const k = new MayKhach(mt.app);
    await k.dangNhap('quantri');
    const toi = await k.goi('GET', '/auth/toi');
    expect(toi.body.nguoi_dung.quyen).not.toContain('cong_viec.duyet');
    expect(toi.body.nguoi_dung.quyen).not.toContain('cong_van_di.duyet');
    const vt = await k.goi('GET', '/quan-tri/vai-tro');
    const canBo = vt.body.du_lieu.find((v: { ma: string }) => v.ma === 'can_bo');
    const r = await k.goi('POST', '/quan-tri/nguoi-dung', {
      ten_dang_nhap: 'nguoimoi', ho_ten: 'Người Mới', mat_khau: 'TamThoi12345', vai_tro_ids: [canBo.id],
    });
    expect(r.status).toBe(201);
    const nm = new MayKhach(mt.app);
    const dn = await nm.dangNhap('nguoimoi', 'TamThoi12345');
    expect(dn.body.nguoi_dung.phai_doi_mat_khau).toBe(true);
    // trùng tên đăng nhập
    expect((await k.goi('POST', '/quan-tri/nguoi-dung', { ten_dang_nhap: 'nguoimoi', ho_ten: 'X', mat_khau: 'TamThoi12345' })).status).toBe(409);
    // mật khẩu yếu bị từ chối
    expect((await k.goi('POST', '/quan-tri/nguoi-dung', { ten_dang_nhap: 'yeu', ho_ten: 'X', mat_khau: '123' })).status).toBe(400);
  });
});
