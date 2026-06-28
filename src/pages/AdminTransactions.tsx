import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { api, formatCurrency, shortCurrency, Transaction } from '../lib/api';

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => { api.transactions().then(setTransactions).catch(console.error); }, []);

  const filtered = transactions.filter((t) => [t.id, t.user, t.location, t.partner].join(' ').toLowerCase().includes(search.toLowerCase()));
  const total = transactions.reduce((sum, t) => sum + Math.max(0, t.amount), 0);
  const average = transactions.filter((t) => t.amount > 0).length ? Math.round(total / transactions.filter((t) => t.amount > 0).length) : 0;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex"><AdminSidebar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:ml-80 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"><div><h2 className="text-2xl font-bold tracking-tight text-on-surface">Transaksi & Pendapatan</h2><p className="text-sm font-medium text-on-surface-variant mt-1">Pantau dan kelola transaksi parkir di seluruh sistem.</p></div><div className="flex items-center gap-3 w-full sm:w-auto"><button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-surface text-on-surface font-semibold text-sm py-2.5 px-4 rounded-xl border border-outline-variant/50 hover:bg-surface-container transition-colors shadow-sm active:scale-[0.98]"><span className="material-symbols-outlined text-[18px]">calendar_month</span>Semua Data</button></div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[['Total Pendapatan', shortCurrency(total), 'payments'], ['Rata-rata Tiket', shortCurrency(average), 'confirmation_number'], ['Total Transaksi', String(transactions.length), 'receipt_long']].map(([label, val, icon]) => <div key={label} className="bg-surface rounded-2xl p-6 shadow-sm border border-outline-variant/30 hover:shadow-md transition-shadow"><div className="flex items-center gap-3 mb-4"><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[20px]">{icon}</span></div><h3 className="font-semibold text-sm text-on-surface-variant">{label}</h3></div><div className="text-3xl font-bold text-on-surface tracking-tight">{val}</div></div>)}
        </div>
        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-outline-variant/30 bg-surface-container-lowest flex flex-col sm:flex-row justify-between items-center gap-4"><div className="relative w-full sm:w-96"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span><input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-surface-container/30 border border-outline-variant/50 rounded-xl text-sm focus:outline-none focus:border-[#0F172A] transition-colors" placeholder="Cari ID Transaksi, User, atau Lokasi..." type="text" /></div></div>
          <div className="overflow-x-auto no-scrollbar"><table className="w-full text-left border-collapse min-w-[900px]"><thead className="bg-surface-container/30 border-b border-outline-variant/30"><tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider"><th className="px-5 py-4 whitespace-nowrap">ID Transaksi</th><th className="px-5 py-4 whitespace-nowrap">User</th><th className="px-5 py-4 whitespace-nowrap">Garasi & Area</th><th className="px-5 py-4 whitespace-nowrap">Tanggal & Waktu</th><th className="px-5 py-4 whitespace-nowrap text-right">Nominal</th><th className="px-5 py-4 whitespace-nowrap text-center">Status</th></tr></thead><tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">{filtered.map((trx) => <tr key={trx.id} className="hover:bg-surface-container/50 transition-colors group"><td className="px-5 py-4 font-mono text-xs font-bold text-on-surface-variant group-hover:text-[#0F172A]">{trx.id}</td><td className="px-5 py-4"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">{(trx.user || 'SP').slice(0,2).toUpperCase()}</div><div className="flex flex-col"><span className="font-bold text-on-surface">{trx.user}</span><span className="text-xs font-medium text-on-surface-variant">{trx.userEmail}</span></div></div></td><td className="px-5 py-4"><div className="flex flex-col"><span className="font-bold text-on-surface">{trx.location}</span><span className="text-xs font-medium text-on-surface-variant mt-0.5">Slot {trx.slot}</span></div></td><td className="px-5 py-4"><div className="flex flex-col"><span className="font-medium text-on-surface">{trx.date}</span><span className="text-xs text-on-surface-variant mt-0.5">{trx.timeIn} - {trx.timeOut}</span></div></td><td className="px-5 py-4 text-right font-bold">{formatCurrency(trx.amount)}</td><td className="px-5 py-4 text-center"><span className={`inline-block px-3 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md ${trx.status === 'Selesai' ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-[#F59E0B]/10 text-[#F59E0B]'}`}>{trx.status}</span></td></tr>)}</tbody></table></div>
        </div>
      </main>
    </div>
  );
}
