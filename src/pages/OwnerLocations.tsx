import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OwnerSidebar from '../components/OwnerSidebar';
import { api, formatCurrency, OwnerLocationSummary } from '../lib/api';

export default function OwnerLocations() {
  const [locations, setLocations] = useState<OwnerLocationSummary[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.ownerLocations()
      .then(setLocations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = locations.filter((loc) =>
    `${loc.locationName} ${loc.partnerName} ${loc.address || ''}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <OwnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Laporan Setiap Lokasi</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1">Owner dapat membuka detail slot, transaksi, dan pendapatan per lokasi.</p>
          </div>
          <div className="w-full lg:w-80 bg-surface shadow-sm rounded-2xl flex items-center px-4 py-3 gap-3 border border-outline-variant/30">
            <span className="material-symbols-outlined text-outline text-[22px]">search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent border-none focus:outline-none text-sm font-medium text-on-surface placeholder:text-on-surface-variant/60"
              placeholder="Cari lokasi atau mitra..."
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-surface rounded-3xl p-8 border border-outline-variant/30 shadow-sm text-sm font-semibold text-on-surface-variant">Memuat lokasi...</div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {filtered.map((loc) => {
              const density = loc.totalSlots ? Math.round(((loc.occupiedSlots + loc.bookedSlots) / loc.totalSlots) * 100) : 0;
              return (
                <Link key={loc.locationId} to={`/owner/locations/${loc.locationId}`} className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden hover:shadow-md transition-all group">
                  <div className="h-40 bg-surface-container relative overflow-hidden">
                    {loc.image ? <img src={loc.image} alt={loc.locationName} className="w-full h-full object-cover group-hover:scale-105 transition-transform" /> : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h2 className="text-xl font-extrabold tracking-tight">{loc.locationName}</h2>
                      <p className="text-xs text-white/80 font-semibold mt-1">{loc.address || loc.partnerName}</p>
                    </div>
                    <div className="absolute top-4 right-4 bg-white/90 text-[#0F172A] rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-sm">{density}% padat</div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-4 gap-2">
                      <div className="bg-surface-container/50 rounded-xl p-3"><p className="text-[10px] font-bold text-on-surface-variant uppercase">Total</p><p className="text-lg font-extrabold">{loc.totalSlots}</p></div>
                      <div className="bg-[#10B981]/10 rounded-xl p-3"><p className="text-[10px] font-bold text-[#10B981] uppercase">Kosong</p><p className="text-lg font-extrabold text-[#10B981]">{loc.availableSlots}</p></div>
                      <div className="bg-error/10 rounded-xl p-3"><p className="text-[10px] font-bold text-error uppercase">Terisi</p><p className="text-lg font-extrabold text-error">{loc.occupiedSlots}</p></div>
                      <div className="bg-[#F59E0B]/10 rounded-xl p-3"><p className="text-[10px] font-bold text-[#F59E0B] uppercase">Pesan</p><p className="text-lg font-extrabold text-[#F59E0B]">{loc.bookedSlots}</p></div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-outline-variant/30 pt-4">
                      <div><p className="text-xs font-semibold text-on-surface-variant">Mitra</p><p className="text-sm font-bold truncate">{loc.partnerName}</p></div>
                      <div><p className="text-xs font-semibold text-on-surface-variant">Tarif</p><p className="text-sm font-bold">{formatCurrency(loc.hourlyRate)}/jam</p></div>
                      <div><p className="text-xs font-semibold text-on-surface-variant">Pendapatan</p><p className="text-sm font-bold text-[#10B981]">{formatCurrency(loc.totalRevenue)}</p></div>
                    </div>
                  </div>
                </Link>
              );
            })}
            {filtered.length === 0 && (
              <div className="xl:col-span-2 bg-surface rounded-3xl p-10 border border-outline-variant/30 text-center text-sm font-semibold text-on-surface-variant">Lokasi tidak ditemukan.</div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
