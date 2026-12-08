import type { DanhSach, ThongBao as TB } from '@cfc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, Card, DangTai, LoiKhung, PhanTrang, TieuDeTrang, Trong, cx, ngayGioVN } from '../../components/ui';
import { api } from '../../services/api';

export default function ThongBao() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [trang, setTrang] = useState(1);
  const [chuaDoc, setChuaDoc] = useState(false);
  const q = useQuery({
    queryKey: ['thong-bao', 'ds', trang, chuaDoc],
    queryFn: () => api<DanhSach<TB>>('/thong-bao', { query: { trang, so_dong: 20, chua_doc: chuaDoc ? '1' : undefined } }),
  });
  const danhDau = useMutation({
    mutationFn: (body: { ids?: number[]; tat_ca?: boolean }) => api('/thong-bao/da-doc', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['thong-bao'] }),
  });

  return (
    <div>
      <TieuDeTrang
        tieuDe="Thông báo"
        hanhDong={
          <>
            <Button bienThe="phu" onClick={() => { setChuaDoc((v) => !v); setTrang(1); }}>
              {chuaDoc ? 'Xem tất cả' : 'Chỉ chưa đọc'}
            </Button>
            <Button bienThe="phu" dangXuLy={danhDau.isPending} onClick={() => danhDau.mutate({ tat_ca: true })}>
              Đánh dấu đã đọc hết
            </Button>
          </>
        }
      />
      <Card>
        {q.isLoading ? (
          <DangTai />
        ) : q.isError ? (
          <LoiKhung loi={q.error} thuLai={() => q.refetch()} />
        ) : !q.data?.du_lieu.length ? (
          <Trong tieuDe="Không có thông báo" />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {q.data.du_lieu.map((t) => (
                <li key={t.id}>
                  <button
                    className={cx('cham flex w-full gap-3 px-1 py-3 text-left hover:bg-slate-50', !t.da_doc && 'font-medium')}
                    onClick={() => {
                      if (!t.da_doc) danhDau.mutate({ ids: [t.id] });
                      if (t.lien_ket) nav(t.lien_ket);
                    }}
                  >
                    <span className={cx('mt-2 size-2 shrink-0 rounded-full', t.da_doc ? 'bg-transparent' : 'bg-brand-600')} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-900">{t.tieu_de}</span>
                      {t.noi_dung && <span className="block truncate text-sm font-normal text-slate-500">{t.noi_dung}</span>}
                      <span className="block text-xs font-normal text-slate-400">{ngayGioVN(t.tao_luc)}{!t.da_doc && <span className="sr-only"> – chưa đọc</span>}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <PhanTrang trang={trang} soDong={20} tong={q.data.tong} doiTrang={setTrang} />
          </>
        )}
      </Card>
    </div>
  );
}
