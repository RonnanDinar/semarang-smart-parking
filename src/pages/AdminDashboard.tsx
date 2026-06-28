import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { api, AdminSummary, formatCurrency, shortCurrency, Transaction } from '../lib/api';

export default function AdminDashboard() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.adminSummary(), api.transactions()])
      .then(([sum, tx]) => { setSummary(sum); setTransactions(tx.slice(0, 6)); })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.'));
  }, []);

  return (
    <div className="bg-background text-on-surface antialiased min-h-screen flex">
      <AdminSidebar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:ml-80 py-8 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Ringkasan Dashboard</h1><p className="text-sm font-medium text-on-surface-variant mt-1">Pantau performa sistem, pendapatan, dan perangkat keras IoT secara real-time dari database.</p></div>
        </div>
        {error && <div className="p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Penghasilan Bulan Ini', shortCurrency(summary?.totalRevenue || 0), 'payments', '+ dari transaksi selesai'],
            ['IoT Aktif (Sensor)', `${summary?.onlineHardware || 0}`, 'sensors', `${summary?.offlineHardware || 0} tidak aktif`],
            ['Total Transaksi', `${summary?.totalTransactions || 0}`, 'receipt_long', 'Data tabel transactions'],
            ['Rata-rata Kepadatan', `${summary?.density || 0}%`, 'directions_car', `${summary?.occupiedSlots || 0}/${summary?.totalSlots || 0} slot terpakai`],
          ].map(([title, value, icon, note]) => (
            <div key={title} className="bg-surface rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4"><div><p className="text-sm font-medium text-on-surface-variant mb-1">{title}</p><h2 className="text-3xl font-bold text-on-surface tracking-tight">{value}</h2></div><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[20px]">{icon}</span></div></div>
              <div className="flex items-center space-x-1.5 text-[#10B981]"><span className="material-symbols-outlined text-[16px]">database</span><span className="text-xs font-semibold">{note}</span></div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-6 flex flex-col">
            <div className="flex justify-between items-center mb-6"><h3 className="text-lg font-bold text-on-surface tracking-tight">Tren Kepadatan Parkir (24 Jam)</h3><button className="text-primary text-sm font-semibold hover:underline flex items-center">Laporan Detail<span className="material-symbols-outlined ml-1 text-[16px]">arrow_forward</span></button></div>
            <div className="flex-1 min-h-[300px] w-full bg-surface-container-lowest rounded-xl border border-outline-variant/30 relative overflow-hidden flex items-end">
              <div className="absolute inset-0 flex flex-col justify-between p-4 opacity-50 pointer-events-none"><div className="border-b border-outline-variant/40 border-dashed w-full"></div><div className="border-b border-outline-variant/40 border-dashed w-full"></div><div className="border-b border-outline-variant/40 border-dashed w-full"></div><div className="border-b border-outline-variant/40 border-dashed w-full"></div><div className="border-b border-outline-variant/40 border-dashed w-full"></div></div>
              <svg className="w-full h-full absolute inset-0 z-10" preserveAspectRatio="none" viewBox="0 0 100 100"><path className="text-primary stroke-current border-2" d="M0,80 L10,75 L20,60 L30,65 L40,40 L50,45 L60,20 L70,30 L80,10 L90,25 L100,15" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path><path className="text-primary/10 fill-current" d="M0,100 L0,80 L10,75 L20,60 L30,65 L40,40 L50,45 L60,20 L70,30 L80,10 L90,25 L100,15 L100,100 Z"></path></svg>
              <div className="absolute bottom-0 w-full flex justify-between px-4 py-2 text-on-surface-variant text-xs font-medium z-20 bg-surface/80 backdrop-blur-md border-t border-outline-variant/30"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span></div>
            </div>
          </div>
          <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-6 flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-6"><h3 className="text-lg font-bold text-on-surface tracking-tight">Data Transaksi User</h3></div>
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 no-scrollbar">
              {transactions.map((trx) => (
                <div key={trx.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 text-xs font-bold font-mono">{(trx.user || 'SP').slice(0, 2).toUpperCase()}</div>
                  <div><p className="text-sm text-on-surface font-medium">{trx.user}</p><p className="text-xs text-on-surface-variant mt-0.5"><span className="font-semibold text-primary">{trx.location}</span> • {trx.timeIn} • {formatCurrency(trx.amount)}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
