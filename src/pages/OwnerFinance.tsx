import { useEffect, useMemo, useState } from 'react';
import OwnerSidebar from '../components/OwnerSidebar';
import { api, formatCurrency, OwnerLocationSummary, Transaction } from '../lib/api';

export default function OwnerFinance() {
  const [locations, setLocations] = useState<OwnerLocationSummary[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedId, setSelectedId] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.ownerLocations(), api.transactions()])
      .then(([locs, tx]) => {
        setLocations(locs);
        setTransactions(tx);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const selectedLocation = locations.find((loc) => loc.locationId === selectedId);
  const selectedLocations = selectedId === 'all' ? locations : selectedLocation ? [selectedLocation] : [];
  const filteredTransactions = selectedId === 'all'
    ? transactions
    : transactions.filter((tx) => tx.location === selectedLocation?.locationName);

  const totals = useMemo(() => {
    return selectedLocations.reduce(
      (acc, loc) => ({
        totalRevenue: acc.totalRevenue + loc.totalRevenue,
        todayRevenue: acc.todayRevenue + loc.todayRevenue,
        monthRevenue: acc.monthRevenue + loc.monthRevenue,
        ownerShare: acc.ownerShare + loc.ownerShare,
        partnerShare: acc.partnerShare + loc.partnerShare,
        paidTransactions: acc.paidTransactions + loc.paidTransactions,
      }),
      { totalRevenue: 0, todayRevenue: 0, monthRevenue: 0, ownerShare: 0, partnerShare: 0, paidTransactions: 0 }
    );
  }, [selectedLocations]);

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <OwnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Keuangan Per Lokasi</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1">Pendapatan owner, mitra, dan transaksi dipisah berdasarkan lokasi parkir.</p>
          </div>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full lg:w-72 bg-surface border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold text-on-surface shadow-sm focus:outline-none focus:border-[#0F172A]"
          >
            <option value="all">Semua Lokasi</option>
            {locations.map((loc) => <option key={loc.locationId} value={loc.locationId}>{loc.locationName}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="bg-surface rounded-3xl p-8 border border-outline-variant/30 shadow-sm text-sm font-semibold text-on-surface-variant">Memuat data keuangan...</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                ['Total Pendapatan', formatCurrency(totals.totalRevenue), 'payments'],
                ['Pendapatan Hari Ini', formatCurrency(totals.todayRevenue), 'today'],
                ['Bagian Owner', formatCurrency(totals.ownerShare), 'savings'],
                ['Bagian Mitra', formatCurrency(totals.partnerShare), 'handshake'],
              ].map(([label, value, icon]) => (
                <div key={label} className="bg-surface rounded-2xl p-5 shadow-sm border border-outline-variant/30">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[20px]">{icon}</span></div>
                    <h2 className="text-sm font-semibold text-on-surface-variant">{label}</h2>
                  </div>
                  <div className="text-2xl font-bold text-on-surface tracking-tight">{value}</div>
                </div>
              ))}
            </div>

            <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
              <div className="p-6 border-b border-outline-variant/30 bg-surface-container-lowest flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-on-surface tracking-tight">Rekap Pendapatan Lokasi</h3>
                  <p className="text-xs text-on-surface-variant font-medium mt-1">Setiap lokasi dihitung terpisah dari transaksi parkir selesai.</p>
                </div>
                <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full">{selectedLocations.length} lokasi</span>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead className="bg-surface-container/30 border-b border-outline-variant/30">
                    <tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">Lokasi</th>
                      <th className="px-6 py-4">Mitra</th>
                      <th className="px-6 py-4 text-right">Transaksi</th>
                      <th className="px-6 py-4 text-right">Hari Ini</th>
                      <th className="px-6 py-4 text-right">Bulan Ini</th>
                      <th className="px-6 py-4 text-right">Total</th>
                      <th className="px-6 py-4 text-right">Bagian Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">
                    {selectedLocations.map((loc) => (
                      <tr key={loc.locationId} className="hover:bg-surface-container/50 transition-colors">
                        <td className="px-6 py-4"><div className="font-bold">{loc.locationName}</div><div className="text-xs text-on-surface-variant font-mono">{loc.locationId}</div></td>
                        <td className="px-6 py-4 text-on-surface-variant font-semibold">{loc.partnerName}</td>
                        <td className="px-6 py-4 text-right font-bold">{loc.paidTransactions}</td>
                        <td className="px-6 py-4 text-right font-semibold">{formatCurrency(loc.todayRevenue)}</td>
                        <td className="px-6 py-4 text-right font-semibold">{formatCurrency(loc.monthRevenue)}</td>
                        <td className="px-6 py-4 text-right font-semibold">{formatCurrency(loc.totalRevenue)}</td>
                        <td className="px-6 py-4 text-right font-bold text-[#10B981]">{formatCurrency(loc.ownerShare)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
              <div className="p-6 border-b border-outline-variant/30 bg-surface-container-lowest">
                <h3 className="text-lg font-bold text-on-surface tracking-tight">Riwayat Transaksi</h3>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead className="bg-surface-container/30 border-b border-outline-variant/30">
                    <tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">ID</th>
                      <th className="px-6 py-4">Tanggal</th>
                      <th className="px-6 py-4">Lokasi</th>
                      <th className="px-6 py-4">User</th>
                      <th className="px-6 py-4">Slot</th>
                      <th className="px-6 py-4 text-right">Nominal</th>
                      <th className="px-6 py-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface-container/50 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs font-bold text-on-surface-variant">{tx.id}</td>
                        <td className="px-6 py-4 font-medium">{tx.date}</td>
                        <td className="px-6 py-4 font-semibold">{tx.location}</td>
                        <td className="px-6 py-4 text-on-surface-variant">{tx.user}</td>
                        <td className="px-6 py-4 font-bold">{tx.slot}</td>
                        <td className="px-6 py-4 text-right font-bold">{formatCurrency(tx.amount)}</td>
                        <td className="px-6 py-4 text-center"><span className="inline-block px-3 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md bg-[#10B981]/10 text-[#10B981]">{tx.status}</span></td>
                      </tr>
                    ))}
                    {filteredTransactions.length === 0 && (
                      <tr><td colSpan={7} className="px-6 py-10 text-center text-sm text-on-surface-variant font-semibold">Belum ada transaksi untuk filter ini.</td></tr>
                    )}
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
