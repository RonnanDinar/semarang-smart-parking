import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerSidebar from '../components/OwnerSidebar';
import { api, formatCurrency, OwnerLocationSummary, shortCurrency } from '../lib/api';

export default function OwnerDashboard() {
  const [locations, setLocations] = useState<OwnerLocationSummary[]>([]);
  const [selectedId, setSelectedId] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.ownerLocations()
      .then(setLocations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const selectedLocations = selectedId === 'all'
    ? locations
    : locations.filter((loc) => loc.locationId === selectedId);

  const totals = useMemo(() => {
    return selectedLocations.reduce(
      (acc, loc) => ({
        totalRevenue: acc.totalRevenue + loc.totalRevenue,
        monthRevenue: acc.monthRevenue + loc.monthRevenue,
        todayRevenue: acc.todayRevenue + loc.todayRevenue,
        ownerShare: acc.ownerShare + loc.ownerShare,
        partnerShare: acc.partnerShare + loc.partnerShare,
        totalSlots: acc.totalSlots + loc.totalSlots,
        availableSlots: acc.availableSlots + loc.availableSlots,
        occupiedSlots: acc.occupiedSlots + loc.occupiedSlots,
        bookedSlots: acc.bookedSlots + loc.bookedSlots,
        paidTransactions: acc.paidTransactions + loc.paidTransactions,
      }),
      {
        totalRevenue: 0,
        monthRevenue: 0,
        todayRevenue: 0,
        ownerShare: 0,
        partnerShare: 0,
        totalSlots: 0,
        availableSlots: 0,
        occupiedSlots: 0,
        bookedSlots: 0,
        paidTransactions: 0,
      }
    );
  }, [selectedLocations]);

  const density = totals.totalSlots
    ? Math.round(((totals.occupiedSlots + totals.bookedSlots) / totals.totalSlots) * 100)
    : 0;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <OwnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Owner Dashboard</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1">
              Ringkasan pendapatan dan slot dipisah berdasarkan lokasi parkir.
            </p>
          </div>
          <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full sm:w-64 bg-surface border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold text-on-surface shadow-sm focus:outline-none focus:border-[#0F172A]"
            >
              <option value="all">Semua Lokasi</option>
              {locations.map((loc) => (
                <option key={loc.locationId} value={loc.locationId}>{loc.locationName}</option>
              ))}
            </select>
            <Link to="/owner/locations" className="bg-[#0F172A] text-white rounded-2xl px-4 py-3 text-sm font-semibold shadow-sm flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">map</span>
              Detail Lokasi
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="bg-surface rounded-3xl p-8 border border-outline-variant/30 shadow-sm text-sm font-semibold text-on-surface-variant">
            Memuat laporan lokasi owner...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                ['Pendapatan Total', shortCurrency(totals.totalRevenue), 'payments', 'Transaksi parkir selesai'],
                ['Pendapatan Bulan Ini', shortCurrency(totals.monthRevenue), 'calendar_month', 'Bulan berjalan'],
                ['Bagian Owner', shortCurrency(totals.ownerShare), 'savings', 'Setelah bagi hasil mitra'],
                ['Kepadatan Slot', `${density}%`, 'local_parking', `${totals.availableSlots} kosong dari ${totals.totalSlots}`],
              ].map(([label, value, icon, note]) => (
                <div key={label} className="bg-surface rounded-2xl p-5 shadow-sm border border-outline-variant/30 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">{icon}</span>
                    </div>
                    <h2 className="text-sm font-semibold text-on-surface-variant">{label}</h2>
                  </div>
                  <div className="text-3xl font-bold text-on-surface tracking-tight mb-2">{value}</div>
                  <div className="text-xs font-semibold text-on-surface-variant">{note}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {selectedLocations.map((loc) => {
                const locDensity = loc.totalSlots ? Math.round(((loc.occupiedSlots + loc.bookedSlots) / loc.totalSlots) * 100) : 0;
                return (
                  <Link
                    key={loc.locationId}
                    to={`/owner/locations/${loc.locationId}`}
                    className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden hover:shadow-md transition-all group"
                  >
                    <div className="p-5 flex gap-4">
                      <div className="w-24 h-24 rounded-2xl bg-surface-container overflow-hidden flex-shrink-0">
                        {loc.image ? <img src={loc.image} alt={loc.locationName} className="w-full h-full object-cover group-hover:scale-105 transition-transform" /> : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-extrabold text-lg text-on-surface truncate">{loc.locationName}</h3>
                            <p className="text-xs text-on-surface-variant font-semibold mt-1 truncate">{loc.partnerName} • {loc.address || '-'}</p>
                          </div>
                          <span className="material-symbols-outlined text-on-surface-variant group-hover:text-[#0F172A]">chevron_right</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                          <div className="bg-surface-container/40 rounded-xl p-3"><p className="text-[10px] text-on-surface-variant font-bold uppercase">Kosong</p><p className="font-extrabold text-lg text-[#10B981]">{loc.availableSlots}</p></div>
                          <div className="bg-surface-container/40 rounded-xl p-3"><p className="text-[10px] text-on-surface-variant font-bold uppercase">Terisi</p><p className="font-extrabold text-lg text-error">{loc.occupiedSlots}</p></div>
                          <div className="bg-surface-container/40 rounded-xl p-3"><p className="text-[10px] text-on-surface-variant font-bold uppercase">Dipesan</p><p className="font-extrabold text-lg text-[#F59E0B]">{loc.bookedSlots}</p></div>
                          <div className="bg-surface-container/40 rounded-xl p-3"><p className="text-[10px] text-on-surface-variant font-bold uppercase">Padat</p><p className="font-extrabold text-lg">{locDensity}%</p></div>
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-outline-variant/30 px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container-lowest">
                      <div><p className="text-xs text-on-surface-variant font-semibold">Pendapatan Hari Ini</p><p className="font-bold text-on-surface">{formatCurrency(loc.todayRevenue)}</p></div>
                      <div><p className="text-xs text-on-surface-variant font-semibold">Pendapatan Bulan Ini</p><p className="font-bold text-on-surface">{formatCurrency(loc.monthRevenue)}</p></div>
                      <div><p className="text-xs text-on-surface-variant font-semibold">Bagian Owner</p><p className="font-bold text-[#10B981]">{formatCurrency(loc.ownerShare)}</p></div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
