import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useAuth } from '../../app/auth';
import { MODULES } from '../../app/modules';
import { Badge, cx } from '../../components/ui';
import { api } from '../../services/api';

interface ThongKe {
  cv: { dang_mo: number; qua_han: number; sap_han: number; cho_duyet: number };
  cvd: { tiep_nhan: number; dang_xu_ly: number; qua_han: number };
  cvdi: { cua_toi_dang_soan: number; cho_duyet: number; cho_phat_hanh: number };
}

function OSo({ nhan, so, to, mau = 'text-slate-900' }: { nhan: string; so: number | undefined; to: string; mau?: string }) {
  return (
    <Link to={to} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-brand-600">
      <p className={cx('text-2xl font-semibold tabular-nums', mau)}>{so ?? '–'}</p>
      <p className="mt-1 text-sm text-slate-600">{nhan}</p>
    </Link>
  );
}

export default function TrangChu() {
  const { nguoiDung, co } = useAuth();
  const tk = useQuery({
    queryKey: ['trang-chu', 'thong-ke'],
    queryFn: async (): Promise<ThongKe> => {
      const [cv, cvd, cvdi] = await Promise.all([
        api<ThongKe['cv']>('/cong-viec/thong-ke'),
        api<ThongKe['cvd']>('/cong-van-den/thong-ke'),
        api<ThongKe['cvdi']>('/cong-van-di/thong-ke'),
      ]);
      return { cv, cvd, cvdi };
    },
  });
  const d = tk.data;
  const gio = new Date().getHours();
  const chao = gio < 11 ? 'Chào buổi sáng' : gio < 14 ? 'Chào buổi trưa' : gio < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">
          {chao}, {nguoiDung?.ho_ten}
        </h1>
        <p className="text-sm text-slate-500">Việc cần chú ý hôm nay</p>
      </div>

      {tk.isError ? (
        <p className="text-sm text-red-700">Không tải được số liệu tổng quan.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <OSo nhan="Việc đang xử lý" so={d?.cv.dang_mo} to="/cong-viec" />
          <OSo nhan="Việc quá hạn" so={d?.cv.qua_han} to="/cong-viec?han=qua_han" mau={d?.cv.qua_han ? 'text-red-700' : undefined} />
          <OSo nhan="Sắp đến hạn (3 ngày)" so={d?.cv.sap_han} to="/cong-viec?han=sap_han" mau={d?.cv.sap_han ? 'text-amber-700' : undefined} />
          {co('cong_viec.duyet') && <OSo nhan="Việc chờ tôi duyệt" so={d?.cv.cho_duyet} to="/cong-viec?pham_vi=cho_duyet" />}
          {co('cong_van_den.tiep_nhan', 'cong_van_den.phan_cong', 'cong_van_den.xem_tat_ca') && (
            <>
              <OSo nhan="Công văn chưa phân công" so={d?.cvd.tiep_nhan} to="/cong-van-den?trang_thai=tiep_nhan" />
              <OSo nhan="Công văn quá hạn" so={d?.cvd.qua_han} to="/cong-van-den?qua_han=1" mau={d?.cvd.qua_han ? 'text-red-700' : undefined} />
            </>
          )}
          {co('cong_van_di.duyet') && <OSo nhan="Báo cáo chờ duyệt" so={d?.cvdi.cho_duyet} to="/cong-van-di?trang_thai=cho_duyet" />}
          {co('cong_van_di.phat_hanh') && <OSo nhan="Chờ phát hành" so={d?.cvdi.cho_phat_hanh} to="/cong-van-di?trang_thai=da_duyet" />}
          {co('cong_van_di.lap') && <OSo nhan="Báo cáo tôi đang soạn" so={d?.cvdi.cua_toi_dang_soan} to="/cong-van-di?cua_toi=1" />}
        </div>
      )}

      <section>
        <h2 className="mb-3 text-base font-semibold text-slate-800">Chức năng</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {MODULES.filter((m) => m.hien(co)).map((m) =>
            m.sapCo ? (
              <div key={m.ma} className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-slate-400" aria-disabled>
                <m.icon className="size-7" aria-hidden />
                <span className="font-medium">{m.ten}</span>
                <Badge>Đang phát triển</Badge>
              </div>
            ) : (
              <Link key={m.ma} to={m.duongDan} className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-600 hover:shadow">
                <m.icon className="size-7 text-brand-700" aria-hidden />
                <span className="font-medium text-slate-900">{m.ten}</span>
                <span className="text-xs text-slate-500">{m.moTa}</span>
              </Link>
            ),
          )}
        </div>
      </section>
    </div>
  );
}
