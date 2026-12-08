import { QUYEN, cauHinhSchema, loaiBaoCaoSchema, nguoiDungSuaSchema, nguoiDungTaoSchema, vaiTroSchema, type DanhSach, type LoaiBaoCao, type MaQuyen, type NguoiDungTomTat } from '@cfc/shared';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useAuth } from '../../app/auth';
import { loiTruong, useLocUrl, useThaoTac } from '../../components/hooks';
import { ChonNguoi } from '../../components/nghiep-vu';
import { Modal, usePhanHoi } from '../../components/phan-hoi';
import { Badge, Button, Card, DangTai, Field, Input, LoiKhung, PhanTrang, Select, Textarea, TieuDeTrang, Trong, cx, ngayGioVN } from '../../components/ui';
import { api } from '../../services/api';
import { useLoaiBaoCao } from '../cong-van-di/CongVanDiForm';

interface VaiTro { id: number; ma: string; ten: string; mo_ta: string | null; quyen: string[]; so_nguoi_dung: number }
interface NguoiDungQt { id: number; ten_dang_nhap: string; ho_ten: string; email: string | null; chuc_vu: string | null; trang_thai: 'hoat_dong' | 'khoa'; phai_doi_mat_khau: boolean; dang_nhap_cuoi: string | null; vai_tro: Array<{ id: number; ten: string }> }

const TAB: Array<{ v: string; ten: string; quyen: MaQuyen[] }> = [
  { v: 'nguoi-dung', ten: 'Người dùng', quyen: [QUYEN.QT_NGUOI_DUNG] },
  { v: 'vai-tro', ten: 'Vai trò & quyền', quyen: [QUYEN.QT_VAI_TRO] },
  { v: 'cau-hinh', ten: 'Cấu hình', quyen: [QUYEN.QT_CAU_HINH] },
  { v: 'loai-bao-cao', ten: 'Loại báo cáo', quyen: [QUYEN.CVDI_QL_LOAI] },
  { v: 'nhat-ky', ten: 'Nhật ký', quyen: [QUYEN.QT_NHAT_KY] },
];

export default function QuanTri() {
  const { co } = useAuth();
  const ds = TAB.filter((t) => co(...t.quyen));
  const [loc, datLoc] = useLocUrl({ tab: ds[0]?.v ?? '' });
  const tab = ds.find((t) => t.v === loc.tab) ? loc.tab : ds[0]?.v;
  if (!ds.length) return <Trong tieuDe="Bạn không có quyền quản trị" />;
  return (
    <div>
      <TieuDeTrang tieuDe="Quản trị hệ thống" />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {ds.map((t) => (
          <button key={t.v} role="tab" aria-selected={tab === t.v} onClick={() => datLoc({ tab: t.v })} className={cx('cham whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium', tab === t.v ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:text-slate-800')}>
            {t.ten}
          </button>
        ))}
      </div>
      {tab === 'nguoi-dung' && <TabNguoiDung />}
      {tab === 'vai-tro' && <TabVaiTro />}
      {tab === 'cau-hinh' && <TabCauHinh />}
      {tab === 'loai-bao-cao' && <TabLoaiBaoCao />}
      {tab === 'nhat-ky' && <TabNhatKy />}
    </div>
  );
}

const useVaiTro = () => useQuery({ queryKey: ['qt', 'vai-tro'], queryFn: () => api<{ du_lieu: VaiTro[] }>('/quan-tri/vai-tro').then((r) => r.du_lieu) });

// ───────── Người dùng ─────────
function TabNguoiDung() {
  const { nguoiDung: toi } = useAuth();
  const [trang, setTrang] = useState(1);
  const [tuKhoa, setTuKhoa] = useState('');
  const [hop, setHop] = useState<null | 'tao' | { sua: NguoiDungQt } | { mk: NguoiDungQt }>(null);
  const q = useQuery({ queryKey: ['qt', 'nguoi-dung', trang, tuKhoa], queryFn: () => api<DanhSach<NguoiDungQt>>('/quan-tri/nguoi-dung', { query: { trang, so_dong: 20, tu_khoa: tuKhoa } }) });
  return (
    <Card tieuDe="Tài khoản người dùng" hanhDong={<Button icon={<Plus className="size-4" />} onClick={() => setHop('tao')}>Thêm người dùng</Button>}>
      <Input aria-label="Tìm người dùng" placeholder="Tìm theo họ tên, tên đăng nhập…" className="mb-3" value={tuKhoa} onChange={(e) => { setTuKhoa(e.target.value); setTrang(1); }} />
      {q.isLoading ? <DangTai /> : q.isError ? <LoiKhung loi={q.error} thuLai={() => q.refetch()} /> : !q.data?.du_lieu.length ? <Trong tieuDe="Chưa có người dùng" /> : (
        <>
          <ul className="divide-y divide-slate-100">
            {q.data.du_lieu.map((n) => (
              <li key={n.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{n.ho_ten} <span className="font-normal text-slate-500">({n.ten_dang_nhap})</span></p>
                  <p className="text-sm text-slate-500">{n.chuc_vu ?? '—'} · Đăng nhập cuối: {ngayGioVN(n.dang_nhap_cuoi)}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {n.trang_thai === 'khoa' && <Badge mau="do">Đã khóa</Badge>}
                    {n.phai_doi_mat_khau && <Badge mau="vang">Chưa đổi mật khẩu tạm</Badge>}
                    {n.vai_tro.length ? n.vai_tro.map((v) => <Badge key={v.id} mau="xanh">{v.ten}</Badge>) : <Badge>Chưa có vai trò</Badge>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button bienThe="phu" icon={<Pencil className="size-4" />} onClick={() => setHop({ sua: n })}>Sửa</Button>
                  <Button bienThe="phu" icon={<KeyRound className="size-4" />} onClick={() => setHop({ mk: n })} disabled={n.id === toi?.id} title={n.id === toi?.id ? 'Dùng chức năng Đổi mật khẩu cho tài khoản của bạn' : undefined}>Đặt lại MK</Button>
                </div>
              </li>
            ))}
          </ul>
          <PhanTrang trang={trang} soDong={20} tong={q.data.tong} doiTrang={setTrang} />
        </>
      )}
      {hop === 'tao' && <NguoiDungModal dong={() => setHop(null)} />}
      {hop && typeof hop === 'object' && 'sua' in hop && <NguoiDungModal cu={hop.sua} dong={() => setHop(null)} />}
      {hop && typeof hop === 'object' && 'mk' in hop && <DatLaiMkModal nd={hop.mk} dong={() => setHop(null)} />}
    </Card>
  );
}

function NguoiDungModal({ cu, dong }: { cu?: NguoiDungQt; dong: () => void }) {
  const vt = useVaiTro();
  const [f, setF] = useState({
    ten_dang_nhap: cu?.ten_dang_nhap ?? '',
    ho_ten: cu?.ho_ten ?? '',
    email: cu?.email ?? '',
    chuc_vu: cu?.chuc_vu ?? '',
    mat_khau: '',
    vai_tro_ids: cu?.vai_tro.map((v) => v.id) ?? ([] as number[]),
    trang_thai: cu?.trang_thai ?? 'hoat_dong',
  });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac((body: unknown) => (cu ? api(`/quan-tri/nguoi-dung/${cu.id}`, { method: 'PUT', body }) : api('/quan-tri/nguoi-dung', { method: 'POST', body })), {
    thanhCong: cu ? 'Đã lưu tài khoản' : 'Đã tạo tài khoản. Người dùng phải đổi mật khẩu khi đăng nhập lần đầu',
    lamMoi: [['qt'], ['danh-ba']],
    sau: dong,
  });
  const gui = () => {
    const kq = cu ? nguoiDungSuaSchema.safeParse(f) : nguoiDungTaoSchema.safeParse(f);
    if (!kq.success) return setLoi(loiTruong(kq.error));
    setLoi({});
    luu.mutate(kq.data);
  };
  const o = (k: 'ten_dang_nhap' | 'ho_ten' | 'email' | 'chuc_vu' | 'mat_khau') => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return (
    <Modal mo tieuDe={cu ? `Sửa tài khoản ${cu.ten_dang_nhap}` : 'Thêm người dùng'} dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={gui}>Lưu</Button></>}>
      <div className="space-y-4">
        {!cu && <Field nhan="Tên đăng nhập" batBuoc loi={loi.ten_dang_nhap} goiY="Chữ thường không dấu, số, dấu chấm, gạch">{(id, a) => <Input id={id} {...a} {...o('ten_dang_nhap')} autoCapitalize="none" autoComplete="off" />}</Field>}
        <Field nhan="Họ tên" batBuoc loi={loi.ho_ten}>{(id, a) => <Input id={id} {...a} {...o('ho_ten')} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field nhan="Chức vụ" loi={loi.chuc_vu}>{(id, a) => <Input id={id} {...a} {...o('chuc_vu')} />}</Field>
          <Field nhan="Email" loi={loi.email}>{(id, a) => <Input id={id} {...a} type="email" {...o('email')} />}</Field>
        </div>
        {!cu && <Field nhan="Mật khẩu tạm" batBuoc loi={loi.mat_khau} goiY="≥ 10 ký tự, có chữ và số. Giao trực tiếp cho người dùng; họ phải đổi khi đăng nhập lần đầu">{(id, a) => <Input id={id} {...a} type="text" autoComplete="new-password" {...o('mat_khau')} />}</Field>}
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Vai trò</legend>
          <div className="mt-1 space-y-1">
            {(vt.data ?? []).map((v) => (
              <label key={v.id} className="cham flex items-start gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50">
                <input type="checkbox" className="mt-0.5 size-4" checked={f.vai_tro_ids.includes(v.id)} onChange={(e) => setF({ ...f, vai_tro_ids: e.target.checked ? [...f.vai_tro_ids, v.id] : f.vai_tro_ids.filter((x) => x !== v.id) })} />
                <span><span className="font-medium">{v.ten}</span>{v.mo_ta && <span className="block text-xs text-slate-500">{v.mo_ta}</span>}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {cu && (
          <Field nhan="Trạng thái" goiY="Khóa tài khoản sẽ đăng xuất người dùng khỏi mọi thiết bị ngay">
            {(id) => <Select id={id} value={f.trang_thai} onChange={(e) => setF({ ...f, trang_thai: e.target.value as 'hoat_dong' | 'khoa' })}><option value="hoat_dong">Hoạt động</option><option value="khoa">Khóa</option></Select>}
          </Field>
        )}
      </div>
    </Modal>
  );
}

function DatLaiMkModal({ nd, dong }: { nd: NguoiDungQt; dong: () => void }) {
  const [mk, setMk] = useState('');
  const [loi, setLoi] = useState<string>();
  const luu = useThaoTac((mat_khau_moi: string) => api(`/quan-tri/nguoi-dung/${nd.id}/dat-lai-mat-khau`, { method: 'POST', body: { mat_khau_moi } }), {
    thanhCong: 'Đã đặt lại mật khẩu. Người dùng phải đổi khi đăng nhập',
    lamMoi: [['qt']],
    sau: dong,
  });
  return (
    <Modal mo tieuDe={`Đặt lại mật khẩu – ${nd.ho_ten}`} dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={() => (mk.length >= 10 && /[a-zA-Z]/.test(mk) && /\d/.test(mk) ? luu.mutate(mk) : setLoi('Mật khẩu ≥ 10 ký tự, có cả chữ và số'))}>Đặt lại</Button></>}>
      <p className="mb-3 text-sm text-slate-600">Mọi phiên đăng nhập của người dùng sẽ bị thu hồi.</p>
      <Field nhan="Mật khẩu tạm mới" batBuoc loi={loi}>{(id, a) => <Input id={id} {...a} value={mk} autoComplete="new-password" onChange={(e) => setMk(e.target.value)} autoFocus />}</Field>
    </Modal>
  );
}

// ───────── Vai trò & quyền (ma trận) ─────────
function TabVaiTro() {
  const vt = useVaiTro();
  const dsQuyen = useQuery({ queryKey: ['qt', 'quyen'], queryFn: () => api<{ du_lieu: Array<{ ma: string; nhom: string; ten: string }> }>('/quan-tri/quyen').then((r) => r.du_lieu) });
  const { xacNhan } = usePhanHoi();
  const [hop, setHop] = useState<null | 'tao' | VaiTro>(null);
  const xoa = useThaoTac((id: number) => api(`/quan-tri/vai-tro/${id}`, { method: 'DELETE' }), { thanhCong: 'Đã xóa vai trò', lamMoi: [['qt']] });
  if (vt.isLoading || dsQuyen.isLoading) return <DangTai />;
  if (vt.isError) return <LoiKhung loi={vt.error} />;
  return (
    <Card tieuDe="Vai trò và quyền" hanhDong={<Button icon={<Plus className="size-4" />} onClick={() => setHop('tao')}>Thêm vai trò</Button>}>
      <p className="mb-3 text-sm text-slate-500">Vai trò mặc định là đề xuất ban đầu; Chủ tịch/quản trị điều chỉnh theo quy chế thực tế. Thay đổi quyền có hiệu lực ngay ở yêu cầu tiếp theo.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="py-2 pr-3 font-medium text-slate-500">Quyền</th>
              {vt.data!.map((v) => (
                <th key={v.id} className="px-2 py-2 text-center font-medium">
                  <button className="hover:underline" onClick={() => setHop(v)}>{v.ten}</button>
                  <span className="block text-xs font-normal text-slate-400">{v.so_nguoi_dung} người</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(dsQuyen.data ?? []).map((q, i, arr) => (
              <Fragment key={q.ma}>
                {(i === 0 || arr[i - 1]!.nhom !== q.nhom) && (
                  <tr><td colSpan={vt.data!.length + 1} className="bg-slate-50 py-1.5 pl-2 text-xs font-semibold uppercase text-slate-500">{q.nhom}</td></tr>
                )}
                <tr>
                  <td className="py-2 pr-3">{q.ten}</td>
                  {vt.data!.map((v) => (
                    <td key={v.id} className="text-center">{v.quyen.includes(q.ma) ? <span aria-label="Có">✓</span> : <span className="text-slate-300" aria-label="Không">–</span>}</td>
                  ))}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {hop && (
        <VaiTroModal
          cu={hop === 'tao' ? undefined : hop}
          dsQuyen={dsQuyen.data ?? []}
          dong={() => setHop(null)}
          xoa={
            hop !== 'tao' && hop.so_nguoi_dung === 0
              ? async () => {
                  const r = await xacNhan({ tieuDe: `Xóa vai trò "${hop.ten}"?`, nutDongY: 'Xóa', nguyHiem: true });
                  if (r.dongY) { xoa.mutate(hop.id); setHop(null); }
                }
              : undefined
          }
        />
      )}
    </Card>
  );
}

function VaiTroModal({ cu, dsQuyen, dong, xoa }: { cu?: VaiTro; dsQuyen: Array<{ ma: string; nhom: string; ten: string }>; dong: () => void; xoa?: () => void }) {
  const [f, setF] = useState({ ma: cu?.ma ?? '', ten: cu?.ten ?? '', mo_ta: cu?.mo_ta ?? '', quyen: cu?.quyen ?? ([] as string[]) });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac((body: unknown) => (cu ? api(`/quan-tri/vai-tro/${cu.id}`, { method: 'PUT', body }) : api('/quan-tri/vai-tro', { method: 'POST', body })), {
    thanhCong: 'Đã lưu vai trò',
    lamMoi: [['qt'], ['toi']],
    sau: dong,
  });
  const gui = () => {
    const kq = vaiTroSchema.safeParse(f);
    if (!kq.success) return setLoi(loiTruong(kq.error));
    luu.mutate(kq.data);
  };
  const nhom = [...new Set(dsQuyen.map((q) => q.nhom))];
  return (
    <Modal mo rong tieuDe={cu ? `Vai trò: ${cu.ten}` : 'Thêm vai trò'} dong={dong} chan={<>{xoa && <Button bienThe="nhat" className="mr-auto text-red-700" icon={<Trash2 className="size-4" />} onClick={xoa}>Xóa</Button>}<Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={gui}>Lưu</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field nhan="Mã" batBuoc loi={loi.ma}>{(id, a) => <Input id={id} {...a} value={f.ma} disabled={!!cu} onChange={(e) => setF({ ...f, ma: e.target.value })} />}</Field>
          <Field nhan="Tên vai trò" batBuoc loi={loi.ten}>{(id, a) => <Input id={id} {...a} value={f.ten} onChange={(e) => setF({ ...f, ten: e.target.value })} />}</Field>
        </div>
        <Field nhan="Mô tả" loi={loi.mo_ta}>{(id, a) => <Input id={id} {...a} value={f.mo_ta} onChange={(e) => setF({ ...f, mo_ta: e.target.value })} />}</Field>
        {nhom.map((n) => (
          <fieldset key={n} className="rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-700">{n}</legend>
            {dsQuyen.filter((q) => q.nhom === n).map((q) => (
              <label key={q.ma} className="cham flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" className="size-4" checked={f.quyen.includes(q.ma)} onChange={(e) => setF({ ...f, quyen: e.target.checked ? [...f.quyen, q.ma] : f.quyen.filter((x) => x !== q.ma) })} />
                {q.ten}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}

// ───────── Cấu hình ─────────
function TabCauHinh() {
  const q = useQuery({ queryKey: ['qt', 'cau-hinh'], queryFn: () => api<{ ten_don_vi: string | null; nguoi_duyet_mac_dinh: NguoiDungTomTat | null }>('/quan-tri/cau-hinh') });
  if (q.isLoading) return <DangTai />;
  if (q.isError || !q.data) return <LoiKhung loi={q.error} />;
  return <FormCauHinh key={JSON.stringify(q.data)} cu={q.data} />;
}

function FormCauHinh({ cu }: { cu: { ten_don_vi: string | null; nguoi_duyet_mac_dinh: NguoiDungTomTat | null } }) {
  const [ten, setTen] = useState(cu.ten_don_vi ?? '');
  const [duyet, setDuyet] = useState<number | ''>(cu.nguoi_duyet_mac_dinh?.id ?? '');
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac((body: unknown) => api('/quan-tri/cau-hinh', { method: 'PUT', body }), { thanhCong: 'Đã lưu cấu hình', lamMoi: [['qt', 'cau-hinh']] });
  return (
    <Card tieuDe="Cấu hình hệ thống">
      <div className="max-w-lg space-y-4">
        <Field nhan="Tên đơn vị" loi={loi.ten_don_vi}>{(id, a) => <Input id={id} {...a} value={ten} onChange={(e) => setTen(e.target.value)} placeholder="VD: Công đoàn Công ty CFC" />}</Field>
        <Field nhan="Người duyệt mặc định" loi={loi.nguoi_duyet_mac_dinh_id} goiY="Người nhận thông báo khi có hồ sơ/công việc trình duyệt. Phải có quyền duyệt. Để trống: báo cho mọi người có quyền duyệt">
          {(id, a) => <ChonNguoi id={id} aria={a} value={duyet} onChange={setDuyet} chuaChon="— Chưa cấu hình —" />}
        </Field>
        <Button
          dangXuLy={luu.isPending}
          onClick={() => {
            const kq = cauHinhSchema.safeParse({ ten_don_vi: ten, nguoi_duyet_mac_dinh_id: duyet || null });
            if (!kq.success) return setLoi(loiTruong(kq.error));
            setLoi({});
            luu.mutate(kq.data);
          }}
        >
          Lưu cấu hình
        </Button>
      </div>
    </Card>
  );
}

// ───────── Loại báo cáo ─────────
function TabLoaiBaoCao() {
  const q = useLoaiBaoCao();
  const [hop, setHop] = useState<null | 'tao' | LoaiBaoCao>(null);
  return (
    <Card tieuDe="Danh mục loại báo cáo chuyên đề" hanhDong={<Button icon={<Plus className="size-4" />} onClick={() => setHop('tao')}>Thêm loại</Button>}>
      {q.isLoading ? <DangTai /> : q.isError ? <LoiKhung loi={q.error} /> : (
        <ul className="divide-y divide-slate-100">
          {(q.data ?? []).map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2">
              <div className="flex-1">
                <p className="font-medium">{l.ten} {!l.dang_dung && <Badge>Ngừng dùng</Badge>}</p>
                {l.mo_ta && <p className="text-sm text-slate-500">{l.mo_ta}</p>}
                <p className="text-xs text-slate-400">Thứ tự {l.thu_tu} · {l.so_ho_so ?? 0} hồ sơ</p>
              </div>
              <Button bienThe="phu" icon={<Pencil className="size-4" />} onClick={() => setHop(l)}>Sửa</Button>
            </li>
          ))}
        </ul>
      )}
      {hop && <LoaiBaoCaoModal cu={hop === 'tao' ? undefined : hop} dong={() => setHop(null)} />}
    </Card>
  );
}

function LoaiBaoCaoModal({ cu, dong }: { cu?: LoaiBaoCao; dong: () => void }) {
  const [f, setF] = useState({ ten: cu?.ten ?? '', mo_ta: cu?.mo_ta ?? '', thu_tu: String(cu?.thu_tu ?? 50), dang_dung: cu?.dang_dung ?? true });
  const [loi, setLoi] = useState<Record<string, string>>({});
  const luu = useThaoTac((body: unknown) => (cu ? api(`/cong-van-di/loai-bao-cao/${cu.id}`, { method: 'PUT', body }) : api('/cong-van-di/loai-bao-cao', { method: 'POST', body })), {
    thanhCong: 'Đã lưu loại báo cáo',
    lamMoi: [['loai-bao-cao']],
    sau: dong,
  });
  const gui = () => {
    const kq = loaiBaoCaoSchema.safeParse(f);
    if (!kq.success) return setLoi(loiTruong(kq.error));
    luu.mutate(kq.data);
  };
  return (
    <Modal mo tieuDe={cu ? 'Sửa loại báo cáo' : 'Thêm loại báo cáo'} dong={dong} chan={<><Button bienThe="phu" onClick={dong}>Hủy</Button><Button dangXuLy={luu.isPending} onClick={gui}>Lưu</Button></>}>
      <div className="space-y-4">
        <Field nhan="Tên" batBuoc loi={loi.ten}>{(id, a) => <Input id={id} {...a} value={f.ten} onChange={(e) => setF({ ...f, ten: e.target.value })} autoFocus />}</Field>
        <Field nhan="Mô tả" loi={loi.mo_ta}>{(id, a) => <Textarea id={id} {...a} rows={2} value={f.mo_ta} onChange={(e) => setF({ ...f, mo_ta: e.target.value })} />}</Field>
        <Field nhan="Thứ tự hiển thị" loi={loi.thu_tu}>{(id, a) => <Input id={id} {...a} type="number" value={f.thu_tu} onChange={(e) => setF({ ...f, thu_tu: e.target.value })} />}</Field>
        <label className="cham flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={f.dang_dung} onChange={(e) => setF({ ...f, dang_dung: e.target.checked })} /> Đang sử dụng</label>
      </div>
    </Modal>
  );
}

// ───────── Nhật ký ─────────
function TabNhatKy() {
  const [trang, setTrang] = useState(1);
  const [tuKhoa, setTuKhoa] = useState('');
  const q = useQuery({
    queryKey: ['qt', 'nhat-ky', trang, tuKhoa],
    queryFn: () => api<DanhSach<{ id: number; hanh_dong: string; doi_tuong: string | null; doi_tuong_id: number | null; ly_do: string | null; ip: string | null; tao_luc: string; nguoi: NguoiDungTomTat | null }>>('/quan-tri/nhat-ky', { query: { trang, so_dong: 50, tu_khoa: tuKhoa } }),
  });
  return (
    <Card tieuDe="Nhật ký hệ thống">
      <Input aria-label="Lọc theo hành động" placeholder="Lọc theo hành động hoặc đối tượng (vd: dang_nhap, cong_van_di)…" className="mb-3" value={tuKhoa} onChange={(e) => { setTuKhoa(e.target.value); setTrang(1); }} />
      {q.isLoading ? <DangTai /> : q.isError ? <LoiKhung loi={q.error} /> : !q.data?.du_lieu.length ? <Trong tieuDe="Không có bản ghi" /> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-2 pr-3 font-medium">Thời điểm</th><th className="py-2 pr-3 font-medium">Người</th><th className="py-2 pr-3 font-medium">Hành động</th><th className="py-2 pr-3 font-medium">Đối tượng</th><th className="py-2 pr-3 font-medium">Ghi chú</th><th className="py-2 font-medium">IP</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {q.data.du_lieu.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap py-1.5 pr-3 tabular-nums">{ngayGioVN(r.tao_luc)}</td>
                    <td className="py-1.5 pr-3">{r.nguoi?.ho_ten ?? 'Hệ thống'}</td>
                    <td className="py-1.5 pr-3 font-mono text-xs">{r.hanh_dong}</td>
                    <td className="py-1.5 pr-3 text-xs">{r.doi_tuong ? `${r.doi_tuong} #${r.doi_tuong_id ?? ''}` : '—'}</td>
                    <td className="max-w-xs truncate py-1.5 pr-3 text-xs" title={r.ly_do ?? ''}>{r.ly_do ?? ''}</td>
                    <td className="py-1.5 font-mono text-xs">{r.ip ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PhanTrang trang={trang} soDong={50} tong={q.data.tong} doiTrang={setTrang} />
        </>
      )}
    </Card>
  );
}
