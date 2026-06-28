import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import OwnerSidebar from '../components/OwnerSidebar';
import { api, formatCurrency } from '../lib/api';
import type { OwnerLocationDetail as OwnerLocationDetailData } from '../lib/api';

export default function OwnerLocationDetail() {
  const { id = '' } = useParams();
  const [detail, setDetail] = useState<OwnerLocationDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.ownerLocation(id)
      .then(setDetail)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat detail lokasi.'))
      .finally(() => setLoading(false));
  }, [id]);

  const summary = detail?.summary;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <OwnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex items-center gap-3">
          <Link to="/owner/locations" className="w-10 h-10 rounded-full bg-surface border border-outline-variant/30 flex items-center justify-center hover:bg-surface-container">
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Detail Lokasi</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1">Slot, transaksi, dan laporan lokasi tertentu.</p>
          </div>
        </div>

        {loading && <div className="bg-surface rounded-3xl p-8 border border-outline-variant/30 shadow-sm text-sm font-semibold text-on-surface-variant">Memuat detail lokasi...</div>}
        {error && <div className="bg-error/10 text-error rounded-2xl p-4 border border-error/20 text-sm font-semibold">{error}</div>}

        {summary && detail && (
          <>
            <div className="bg-surface rounded-3xl overflow-hidden border border-outline-variant/30 shadow-sm">
              <div className="h-56 bg-surface-container relative overflow-hidden">
                {summary.image ? <img src={summary.image} alt={summary.locationName} className="w-full h-full object-cover" /> : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                <div className="absolute bottom-6 left-6 right-6 text-white">
                  <h2 className="text-3xl font-extrabold tracking-tight">{summary.locationName}</h2>
                  <p className="text-sm text-white/80 font-semibold mt-2">{summary.address || '-'} • {summary.partnerName}</p>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  ['Total Pendapatan', formatCurrency(summary.totalRevenue), 'payments'],
                  ['Bulan Ini', formatCurrency(summary.monthRevenue), 'calendar_month'],
                  ['Bagian Owner', formatCurrency(summary.ownerShare), 'savings'],
                  ['Tarif per Jam', formatCurrency(summary.hourlyRate), 'sell'],
                ].map(([label, value, icon]) => (
                  <div key={label} className="bg-surface-container/40 rounded-2xl p-4 border border-outline-variant/30">
                    <div className="flex items-center gap-2 text-on-surface-variant mb-2"><span className="material-symbols-outlined text-[18px]">{icon}</span><p className="text-xs font-bold uppercase">{label}</p></div>
                    <p className="text-xl font-extrabold text-on-surface">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-1 bg-surface rounded-2xl border border-outline-variant/30 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-outline-variant/30 bg-surface-container-lowest">
                  <h3 className="font-extrabold text-lg">Status Slot</h3>
                </div>
                <div className="p-5 grid grid-cols-2 gap-3">
                  {[
                    ['Kosong', summary.availableSlots, 'bg-[#10B981]/10 text-[#10B981]'],
                    ['Terisi', summary.occupiedSlots, 'bg-error/10 text-error'],
                    ['Dipesan', summary.bookedSlots, 'bg-[#F59E0B]/10 text-[#F59E0B]'],
                    ['Rusak', summary.brokenSlots, 'bg-on-surface/10 text-on-surface'],
                  ].map(([label, value, cls]) => (
                    <div key={label} className={`${cls} rounded-2xl p-4`}><p className="text-xs font-bold uppercase">{label}</p><p className="text-2xl font-extrabold mt-1">{value}</p></div>
                  ))}
                </div>
              </div>

              <div className="xl:col-span-2 bg-surface rounded-2xl border border-outline-variant/30 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-outline-variant/30 bg-surface-container-lowest">
                  <h3 className="font-extrabold text-lg">Daftar Slot</h3>
                </div>
                <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {detail.slots.map((slot) => (
                    <div key={slot.id} className={`rounded-2xl p-4 border text-center ${slot.status === 'Kosong' ? 'bg-[#10B981]/10 border-[#10B981]/20 text-[#10B981]' : slot.status === 'Terisi' ? 'bg-error/10 border-error/20 text-error' : slot.status === 'Dipesan' ? 'bg-[#F59E0B]/10 border-[#F59E0B]/20 text-[#F59E0B]' : 'bg-surface-container border-outline-variant/30 text-on-surface-variant'}`}>
                      <p className="text-lg font-extrabold">{slot.code}</p>
                      <p className="text-[10px] font-bold uppercase mt-1">{slot.status}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
              <div className="p-6 border-b border-outline-variant/30 bg-surface-container-lowest">
                <h3 className="text-lg font-bold text-on-surface tracking-tight">Riwayat Transaksi Lokasi</h3>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[850px]">
                  <thead className="bg-surface-container/30 border-b border-outline-variant/30">
                    <tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">ID</th>
                      <th className="px-6 py-4">Tanggal</th>
                      <th className="px-6 py-4">User</th>
                      <th className="px-6 py-4">Slot</th>
                      <th className="px-6 py-4">Tipe</th>
                      <th className="px-6 py-4 text-right">Nominal</th>
                      <th className="px-6 py-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">
                    {detail.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface-container/50 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs font-bold text-on-surface-variant">{tx.id}</td>
                        <td className="px-6 py-4 font-medium">{tx.date}</td>
                        <td className="px-6 py-4 text-on-surface-variant">{tx.user}</td>
                        <td className="px-6 py-4 font-bold">{tx.slot}</td>
                        <td className="px-6 py-4 font-semibold">{tx.type}</td>
                        <td className="px-6 py-4 text-right font-bold">{formatCurrency(tx.amount)}</td>
                        <td className="px-6 py-4 text-center"><span className="inline-block px-3 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md bg-surface-container text-on-surface-variant">{tx.status}</span></td>
                      </tr>
                    ))}
                    {detail.transactions.length === 0 && <tr><td colSpan={7} className="px-6 py-10 text-center text-sm text-on-surface-variant font-semibold">Belum ada transaksi pada lokasi ini.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
