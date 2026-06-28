import { useEffect, useState } from 'react';
import PartnerSidebar from '../components/PartnerSidebar';
import { api, formatCurrency, getCurrentUser, ParkingLocation, Transaction } from '../lib/api';

export default function PartnerDashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const user = getCurrentUser();
  const partnerId = user.partnerId || 'P-001';

  useEffect(() => {
    Promise.all([api.transactions({ partnerId }), api.locations()]).then(([tx, locs]) => {
      setTransactions(tx);
      setLocations(locs.filter((loc) => loc.partnerId === partnerId));
    }).catch(console.error);
  }, [partnerId]);

  const todayRevenue = transactions.filter((t) => t.status === 'Selesai').reduce((sum, t) => sum + Math.max(0, t.amount), 0);
  const active = transactions.filter((t) => t.status === 'Berlangsung').length;
  const totalSlots = locations.reduce((sum, l) => sum + l.totalSlots, 0);
  const occupied = locations.reduce((sum, l) => sum + l.occupiedSlots, 0);
  const empty = locations.reduce((sum, l) => sum + l.slots, 0);
  const problem = transactions.filter((t) => ['Belum Bayar', 'Dibatalkan'].includes(t.status)).length;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row"><PartnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Dashboard Mitra</h1><p className="text-sm font-medium text-on-surface-variant mt-1">{locations.map((l) => l.name).join(', ') || 'Simpang Lima Parking'} - Performa & Pemasukan</p></div><div className="bg-surface-container/30 px-3 py-1.5 rounded-lg border border-outline-variant/30 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span><span className="text-xs font-semibold">Terkoneksi ({totalSlots} Slot)</span></div></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Pendapatan Hari Ini', formatCurrency(todayRevenue), 'account_balance_wallet', '+ dari database'],
            ['Slot Kosong', String(empty), 'savings', `${totalSlots} total slot`],
            ['Kendaraan Masuk', String(transactions.length), 'directions_car', `${active} sedang parkir`],
            ['Batal/Belum Bayar', String(problem), 'cancel', 'Perlu tinjauan'],
          ].map(([title, value, icon, note]) => <div key={title} className="bg-surface rounded-2xl p-5 shadow-sm border border-outline-variant/30 hover:shadow-md transition-shadow relative overflow-hidden"><div className="flex items-center gap-3 mb-3 relative z-10"><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[20px]">{icon}</span></div><h2 className="text-sm font-semibold text-on-surface-variant">{title}</h2></div><div className="text-3xl font-bold text-on-surface tracking-tight mb-2 relative z-10">{value}</div><div className="flex items-center space-x-1.5 text-on-surface-variant relative z-10"><span className="text-xs font-semibold">{note}</span></div></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-6 flex flex-col"><div className="flex justify-between items-center mb-6"><h3 className="text-lg font-bold text-on-surface tracking-tight">Grafik Kepadatan (Hari Ini)</h3></div><div className="flex-1 flex items-end justify-between gap-2 h-48 mt-4 pt-4 border-t border-outline-variant/30">{[20, 35, 48, 70, 85, 55, 40, 60, 90, 75, 55, occupied && totalSlots ? Math.round((occupied / totalSlots) * 100) : 40].map((val, i) => <div key={i} className="w-full bg-surface-container relative rounded-t-sm group" style={{ height: '100%' }}><div className={`absolute bottom-0 w-full rounded-t-sm transition-all duration-500 ${val > 80 ? 'bg-error/80' : val > 50 ? 'bg-primary/80' : 'bg-tertiary/80'}`} style={{ height: `${val}%` }}></div></div>)}</div><div className="flex justify-between mt-2 text-xs text-on-surface-variant font-medium"><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span></div></div>
          <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 flex flex-col overflow-hidden"><div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-lowest"><h3 className="text-lg font-bold text-on-surface tracking-tight">Aktivitas Terkini</h3></div><div className="p-0 flex-1 overflow-y-auto max-h-[300px]"><div className="divide-y divide-outline-variant/30">{transactions.slice(0, 5).map((tx) => <div key={tx.id} className="p-4 hover:bg-surface-container/30 transition-colors flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">{(tx.user || 'SP').slice(0, 2).toUpperCase()}</div><div><p className="text-sm font-bold text-on-surface">{tx.user}</p><p className="text-xs font-medium text-on-surface-variant mt-0.5">{tx.status} • Slot {tx.slot}</p></div></div><div className="text-right"><span className="text-xs font-bold text-[#10B981] block">{tx.status}</span><span className="text-sm font-bold text-on-surface block mt-0.5">{formatCurrency(tx.amount)}</span></div></div>)}</div></div></div>
        </div>
      </main>
    </div>
  );
}
