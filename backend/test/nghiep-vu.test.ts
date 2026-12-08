import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chayNhacHan } from '../src/modules/cong-viec/nhac-han';
import { MayKhach, taoMoiTruong, taoNguoiDung, type MoiTruong } from './helpers';

let mt: MoiTruong;
const k: Record<string, MayKhach> = {};
const id: Record<string, number> = {};

beforeAll(async () => {
  mt = await taoMoiTruong();
  id.chuTich = await taoNguoiDung(mt.db, 'chutich', ['chu_tich']);
  id.vanThu = await taoNguoiDung(mt.db, 'vanthu', ['van_thu']);
  id.canBo = await taoNguoiDung(mt.db, 'canbo', ['can_bo']);
  id.canBo2 = await taoNguoiDung(mt.db, 'canbo2', ['can_bo']);
  id.ngoai = await taoNguoiDung(mt.db, 'ngoai', ['can_bo']);
  for (const t of ['chutich', 'vanthu', 'canbo', 'canbo2', 'ngoai']) {
    k[t] = new MayKhach(mt.app);
    expect((await k[t]!.dangNhap(t)).status).toBe(200);
  }
});
afterAll(async () => mt?.dong());

const CVD = {
  so_ky_hieu: '123/CĐ-TC',
  loai_van_ban: 'cong_van',
  ngay_van_ban: '2026-12-01',
  ngay_nhan: '2026-12-03',
  co_quan_ban_hanh: 'Công đoàn cấp trên',
  trich_yeu: 'V/v báo cáo tình hình tặng quà Tết',
  do_khan: 'khan',
  han_xu_ly: '2026-12-20',
};

describe('Công văn đến → công việc → duyệt', () => {
  let cvdId: number;
  let cvId: number;

  it('văn thư tiếp nhận: số đến tự tăng theo năm', async () => {
    const a = await k.vanthu!.goi('POST', '/cong-van-den', CVD);
    const b = await k.vanthu!.goi('POST', '/cong-van-den', { ...CVD, so_ky_hieu: '124/CĐ-TC' });
    const c = await k.vanthu!.goi('POST', '/cong-van-den', { ...CVD, so_ky_hieu: '01/CĐ', ngay_nhan: '2027-01-02' });
    expect([a.status, b.status, c.status]).toEqual([201, 201, 201]);
    expect(b.body.so_den).toBe(a.body.so_den + 1);
    expect(c.body.so_den).toBe(1);
    cvdId = a.body.id;
  });

  it('tiếp nhận đồng thời không cấp trùng số đến', async () => {
    const kq = await Promise.all(
      Array.from({ length: 5 }, (_, i) => k.vanthu!.goi('POST', '/cong-van-den', { ...CVD, so_ky_hieu: `DT-${i}` })),
    );
    expect(kq.every((r) => r.status === 201)).toBe(true);
    const so = kq.map((r) => r.body.so_den);
    expect(new Set(so).size).toBe(5);
  });

  it('dữ liệu sai → 400 với thông điệp tiếng Việt theo trường', async () => {
    const r = await k.vanthu!.goi('POST', '/cong-van-den', { ...CVD, trich_yeu: '', ngay_nhan: '2026-13-45' });
    expect(r.status).toBe(400);
    expect(r.body.loi.chi_tiet.truong).toHaveProperty('trich_yeu');
    expect(r.body.loi.chi_tiet.truong).toHaveProperty('ngay_nhan');
  });

  it('cán bộ không liên quan không thấy công văn', async () => {
    const ds = await k.canbo!.goi('GET', '/cong-van-den');
    expect(ds.body.tong).toBe(0);
    expect((await k.canbo!.goi('GET', `/cong-van-den/${cvdId}`)).status).toBe(404);
  });

  it('phân công tạo công việc liên kết; không phân công trùng', async () => {
    const r = await k.chutich!.goi('POST', `/cong-van-den/${cvdId}/phan-cong`, {
      nguoi_phu_trach_id: id.canBo, nguoi_phoi_hop_ids: [id.canBo2], y_kien_chi_dao: 'Tổng hợp gửi trước 15/12',
    });
    expect(r.status).toBe(201);
    cvId = r.body.cong_viec_id;
    const lai = await k.chutich!.goi('POST', `/cong-van-den/${cvdId}/phan-cong`, { nguoi_phu_trach_id: id.canBo2 });
    expect(lai.status).toBe(409);
    const ct = await k.canbo!.goi('GET', `/cong-van-den/${cvdId}`);
    expect(ct.status).toBe(200);
    expect(ct.body.cong_van_den.trang_thai).toBe('dang_xu_ly');
    expect(ct.body.cong_van_den.cong_viec.han_hoan_thanh).toBe('2026-12-20'); // lấy hạn xử lý công văn
    const tb = await k.canbo!.goi('GET', '/thong-bao/chua-doc');
    expect(tb.body.so_luong).toBeGreaterThan(0);
  });

  it('người ngoài không xem/thao tác được công việc', async () => {
    expect((await k.ngoai!.goi('GET', `/cong-viec/${cvId}`)).status).toBe(404);
    expect((await k.ngoai!.goi('POST', `/cong-viec/${cvId}/bat-dau`)).status).toBe(404);
  });

  it('người phối hợp xem được nhưng không trình được', async () => {
    expect((await k.canbo2!.goi('GET', `/cong-viec/${cvId}`)).status).toBe(200);
    expect((await k.canbo2!.goi('POST', `/cong-viec/${cvId}/trinh`, { ket_qua: 'x' })).status).toBe(403);
  });

  it('xử lý → trình → trả lại (bắt buộc lý do) → trình lại → duyệt; công văn hoàn thành', async () => {
    expect((await k.canbo!.goi('POST', `/cong-viec/${cvId}/bat-dau`)).status).toBe(200);
    expect((await k.canbo!.goi('POST', `/cong-viec/${cvId}/tien-do`, { tien_do: 50 })).status).toBe(200);
    expect((await k.canbo!.goi('POST', `/cong-viec/${cvId}/trinh`, { ket_qua: 'Đã tổng hợp' })).status).toBe(200);
    expect((await k.canbo!.goi('GET', `/cong-van-den/${cvdId}`)).body.cong_van_den.trang_thai).toBe('cho_duyet');
    expect((await k.chutich!.goi('POST', `/cong-viec/${cvId}/tra-lai`, {})).status).toBe(400);
    expect((await k.chutich!.goi('POST', `/cong-viec/${cvId}/tra-lai`, { ly_do: 'Thiếu số liệu tổ 3' })).status).toBe(200);
    // duyệt khi đang bị trả lại → 409
    expect((await k.chutich!.goi('POST', `/cong-viec/${cvId}/duyet`, {})).status).toBe(409);
    expect((await k.canbo!.goi('POST', `/cong-viec/${cvId}/trinh`, { ket_qua: 'Đã bổ sung' })).status).toBe(200);
    // cán bộ không có quyền duyệt
    expect((await k.canbo!.goi('POST', `/cong-viec/${cvId}/duyet`, {})).status).toBe(403);
    expect((await k.chutich!.goi('POST', `/cong-viec/${cvId}/duyet`, { y_kien: 'Đồng ý' })).status).toBe(200);
    const ct = await k.canbo!.goi('GET', `/cong-viec/${cvId}`);
    expect(ct.body.cong_viec.trang_thai).toBe('hoan_thanh');
    expect(ct.body.lich_su.map((l: { hanh_dong: string }) => l.hanh_dong)).toEqual(
      expect.arrayContaining(['giao_viec', 'bat_dau', 'trinh_duyet', 'tra_lai', 'duyet']),
    );
    expect((await k.chutich!.goi('GET', `/cong-van-den/${cvdId}`)).body.cong_van_den.trang_thai).toBe('hoan_thanh');
  });

  it('không tự duyệt việc mình phụ trách', async () => {
    const r = await k.chutich!.goi('POST', '/cong-viec', { tieu_de: 'Việc của chủ tịch', nguoi_phu_trach_id: id.chuTich });
    const v = r.body.id;
    await k.chutich!.goi('POST', `/cong-viec/${v}/trinh`, { ket_qua: 'xong' });
    const d = await k.chutich!.goi('POST', `/cong-viec/${v}/duyet`, {});
    expect(d.status).toBe(403);
    expect(d.body.loi.thong_diep).toContain('tự duyệt');
  });

  it('nhắc hạn: quá hạn chỉ nhắc một lần cho mỗi mốc hạn', async () => {
    const r = await k.chutich!.goi('POST', '/cong-viec', { tieu_de: 'Việc quá hạn', nguoi_phu_trach_id: id.canBo2, han_hoan_thanh: '2026-01-01' });
    expect(r.status).toBe(201);
    const truoc = (await k.canbo2!.goi('GET', '/thong-bao/chua-doc')).body.so_luong;
    await chayNhacHan(mt.app);
    await chayNhacHan(mt.app);
    const sau = (await k.canbo2!.goi('GET', '/thong-bao/chua-doc')).body.so_luong;
    expect(sau - truoc).toBe(1);
    const ds = await k.canbo2!.goi('GET', '/cong-viec?han=qua_han');
    expect(ds.body.du_lieu.some((c: { id: number; qua_han: boolean }) => c.id === r.body.id && c.qua_han)).toBe(true);
  });
});

describe('Công văn đi – báo cáo chuyên đề', () => {
  let loaiId: number;
  let hsId: number;

  it('danh mục loại báo cáo mặc định có sẵn', async () => {
    const r = await k.canbo!.goi('GET', '/cong-van-di/loai-bao-cao');
    expect(r.body.du_lieu.map((l: { ma: string }) => l.ma)).toEqual(expect.arrayContaining(['khen_thuong', 'qua_tet', 'mai_am']));
    loaiId = r.body.du_lieu.find((l: { ma: string }) => l.ma === 'qua_tet').id;
  });

  it('cán bộ lập nháp; người khác (trừ người xem tất cả) không thấy nháp', async () => {
    const r = await k.canbo!.goi('POST', '/cong-van-di', {
      loai_bao_cao_id: loaiId, nam: 2026, trich_yeu: 'Báo cáo tặng quà Tết 2027', noi_nhan: 'Công đoàn cấp trên', noi_dung: 'Bản thảo',
    });
    expect(r.status).toBe(201);
    hsId = r.body.id;
    expect((await k.canbo2!.goi('GET', `/cong-van-di/${hsId}`)).status).toBe(404);
    expect((await k.vanthu!.goi('GET', `/cong-van-di/${hsId}`)).status).toBe(200);
  });

  it('trình → trả lại → sửa → trình lại (phiên bản 2) → duyệt; không sửa được sau khi trình', async () => {
    expect((await k.canbo!.goi('POST', `/cong-van-di/${hsId}/trinh`, {})).status).toBe(200);
    const sua = await k.canbo!.goi('PUT', `/cong-van-di/${hsId}`, {
      loai_bao_cao_id: loaiId, nam: 2026, trich_yeu: 'Sửa lén', noi_nhan: 'X',
    });
    expect(sua.status).toBe(409);
    expect((await k.chutich!.goi('POST', `/cong-van-di/${hsId}/tra-lai`, { ly_do: 'Bổ sung danh sách' })).status).toBe(200);
    expect(
      (await k.canbo!.goi('PUT', `/cong-van-di/${hsId}`, {
        loai_bao_cao_id: loaiId, nam: 2026, trich_yeu: 'Báo cáo tặng quà Tết 2027', noi_nhan: 'Công đoàn cấp trên', noi_dung: 'Bản đã bổ sung',
      })).status,
    ).toBe(200);
    expect((await k.canbo!.goi('POST', `/cong-van-di/${hsId}/trinh`, {})).status).toBe(200);
    // văn thư không có quyền duyệt
    expect((await k.vanthu!.goi('POST', `/cong-van-di/${hsId}/duyet`, {})).status).toBe(403);
    expect((await k.chutich!.goi('POST', `/cong-van-di/${hsId}/duyet`, {})).status).toBe(200);
    const ct = await k.canbo!.goi('GET', `/cong-van-di/${hsId}`);
    expect(ct.body.cong_van_di.trang_thai).toBe('da_duyet');
    expect(ct.body.cong_van_di.phien_ban).toBe(2);
    expect(ct.body.phien_ban).toHaveLength(2);
    const pb1 = await k.canbo!.goi('GET', `/cong-van-di/${hsId}/phien-ban/1`);
    expect(pb1.body.du_lieu.noi_dung).toBe('Bản thảo');
  });

  it('phát hành: số ký hiệu nhập tay, không trùng trong năm', async () => {
    expect((await k.canbo!.goi('POST', `/cong-van-di/${hsId}/phat-hanh`, { so_ky_hieu: '15/BC-CĐ', ngay_phat_hanh: '2026-12-10' })).status).toBe(403);
    expect((await k.vanthu!.goi('POST', `/cong-van-di/${hsId}/phat-hanh`, { so_ky_hieu: '15/BC-CĐ', ngay_phat_hanh: '2026-12-10' })).status).toBe(200);
    const ct = await k.canbo!.goi('GET', `/cong-van-di/${hsId}`);
    expect(ct.body.cong_van_di.trang_thai).toBe('da_phat_hanh');
    expect(ct.body.cong_van_di.so_ky_hieu).toBe('15/BC-CĐ');

    // hồ sơ thứ hai cùng số trong cùng năm → 409
    const r = await k.canbo2!.goi('POST', '/cong-van-di', { loai_bao_cao_id: loaiId, nam: 2026, trich_yeu: 'Hồ sơ 2', noi_nhan: 'X' });
    await k.canbo2!.goi('POST', `/cong-van-di/${r.body.id}/trinh`, {});
    await k.chutich!.goi('POST', `/cong-van-di/${r.body.id}/duyet`, {});
    const trung = await k.vanthu!.goi('POST', `/cong-van-di/${r.body.id}/phat-hanh`, { so_ky_hieu: '15/BC-CĐ', ngay_phat_hanh: '2026-12-11' });
    expect(trung.status).toBe(409);
  });

  it('chủ tịch không tự duyệt hồ sơ do mình lập', async () => {
    const r = await k.chutich!.goi('POST', '/cong-van-di', { loai_bao_cao_id: loaiId, nam: 2026, trich_yeu: 'Tự lập', noi_nhan: 'X' });
    await k.chutich!.goi('POST', `/cong-van-di/${r.body.id}/trinh`, {});
    expect((await k.chutich!.goi('POST', `/cong-van-di/${r.body.id}/duyet`, {})).status).toBe(403);
  });
});

describe('Tệp đính kèm', () => {
  const taoMultipart = (ten: string, noiDung: Buffer, mime: string) => {
    const b = '----cfcTest' + Math.random().toString(16).slice(2);
    const body = Buffer.concat([
      Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="file"; filename="${ten}"\r\nContent-Type: ${mime}\r\n\r\n`),
      noiDung,
      Buffer.from(`\r\n--${b}--\r\n`),
    ]);
    return { body, type: `multipart/form-data; boundary=${b}` };
  };
  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

  const taiLen = async (kh: MayKhach, url: string, ten: string, nd: Buffer, mime: string) => {
    const m = taoMultipart(ten, nd, mime);
    const res = await mt.app.inject({
      method: 'POST',
      url: `/api/v1${url}`,
      payload: m.body,
      headers: {
        'content-type': m.type,
        cookie: [...kh.cookies].map(([a, b]) => `${a}=${b}`).join('; '),
        'x-csrf-token': kh.cookies.get('cd_csrf')!,
      },
    });
    return { status: res.statusCode, body: JSON.parse(res.body) };
  };

  it('tải PDF hợp lệ; từ chối tệp giả mạo đuôi; người ngoài không tải về được', async () => {
    const r = await k.vanthu!.goi('POST', '/cong-van-den', { ...CVD, so_ky_hieu: 'TEP-1' });
    const ok = await taiLen(k.vanthu!, `/tep?doi_tuong=cong_van_den&doi_tuong_id=${r.body.id}`, 'cong van.pdf', PDF, 'application/pdf');
    expect(ok.status).toBe(201);
    const gia = await taiLen(k.vanthu!, `/tep?doi_tuong=cong_van_den&doi_tuong_id=${r.body.id}`, 'virus.pdf', Buffer.from('MZ\x90\x00 day la exe'), 'application/pdf');
    expect(gia.status).toBe(400);
    const tai = await k.vanthu!.goi('GET', `/tep/${ok.body.id}/tai-ve`);
    expect(tai.status).toBe(200);
    expect(String(tai.headers['content-disposition'])).toContain('attachment');
    expect((await k.ngoai!.goi('GET', `/tep/${ok.body.id}/tai-ve`)).status).toBe(404);
    // cán bộ không có quyền tiếp nhận không đính kèm được vào công văn đến
    expect((await taiLen(k.chutich!, `/tep?doi_tuong=cong_van_den&doi_tuong_id=${r.body.id}`, 'a.pdf', PDF, 'application/pdf')).status).toBe(201);
    expect((await taiLen(k.canbo!, `/tep?doi_tuong=cong_van_den&doi_tuong_id=${r.body.id}`, 'a.pdf', PDF, 'application/pdf')).status).toBe(404);
  });
});

describe('Bảo mật phản hồi', () => {
  it('API có Cache-Control: no-store', async () => {
    const r = await k.canbo!.goi('GET', '/thong-bao');
    expect(r.headers['cache-control']).toBe('no-store');
  });
  it('lỗi hệ thống không lộ stack trace', async () => {
    const r = await k.canbo!.goi('GET', '/cong-viec/abc');
    expect(r.status).toBe(404);
    expect(JSON.stringify(r.body)).not.toMatch(/at .*\.ts:\d+/);
  });
});
