import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import BottomNav from '../components/BottomNav';
import { api, formatCurrency, getCurrentUser, Transaction } from '../lib/api';

export default function PaymentHistory() {
  const [filter, setFilter] = useState('Semua');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const user = getCurrentUser();
    api.transactions({ userId: user.id })
      .then(setTransactions)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat riwayat.'));
  }, []);

  const filteredTransactions = transactions.filter(t => filter === 'Semua' ? true : t.status === filter);
  const finished = transactions.filter((t) => t.status === 'Selesai' && t.amount > 0);
  const total = finished.reduce((sum, trx) => sum + trx.amount, 0);
  const average = finished.length ? Math.round(total / finished.length) : 0;

  const filters = useMemo(() => ['Semua', 'Selesai', 'Diproses', 'Belum Bayar', 'Berlangsung', 'Dibatalkan'], []);

  return (
    <div className="antialiased min-h-screen pb-safe bg-background text-on-background">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-transparent transition-all">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-md mx-auto">
          <Link to="/home" className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container transition-colors rounded-full active:scale-95 duration-200"><span className="material-symbols-outlined text-[20px]">arrow_back</span></Link>
          <h1 className="text-base font-semibold text-on-surface tracking-wide">Riwayat</h1>
          <div className="w-10"></div>
        </div>
      </header>

      <main className="pt-20 px-6 max-w-md mx-auto pb-24 space-y-6">
        {error && <div className="p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}
        <section className="bg-surface rounded-[24px] border border-outline-variant/30 shadow-sm p-6 text-center">
          <h2 className="text-sm font-medium text-on-surface-variant mb-1">Pengeluaran Bulan Ini</h2>
          <div className="text-3xl font-bold tracking-tight text-primary mb-4">{formatCurrency(total)}</div>
          <div className="flex justify-center gap-6">
            <div><p className="text-[11px] text-on-surface-variant mb-0.5">Total Parkir</p><p className="font-semibold text-sm text-on-surface">{finished.length} Kali</p></div>
            <div className="w-px bg-outline-variant/30"></div>
            <div><p className="text-[11px] text-on-surface-variant mb-0.5">Rata-rata</p><p className="font-semibold text-sm text-on-surface">{formatCurrency(average)}/hari</p></div>
          </div>
        </section>

        <nav className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {filters.map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f ? 'bg-primary text-on-primary shadow-md' : 'bg-surface border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'}`}>{f}</button>
          ))}
        </nav>

        <section className="space-y-3">
          {filteredTransactions.map(trx => (
            <article key={trx.id} className="bg-surface rounded-2xl p-4 shadow-sm border border-outline-variant/30 flex items-center justify-between cursor-pointer hover:border-primary/30 transition-all active:scale-[0.98]">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trx.status === 'Selesai' ? 'bg-primary/10 text-primary' : ['Berlangsung','Diproses','Belum Bayar'].includes(trx.status) ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'bg-error/10 text-error'}`}>
                  <span className="material-symbols-outlined text-[20px]">{trx.status === 'Selesai' ? 'local_parking' : ['Berlangsung','Diproses','Belum Bayar'].includes(trx.status) ? 'timer' : 'cancel'}</span>
                </div>
                <div><h3 className="font-semibold text-sm text-on-surface">{trx.location}</h3><p className="text-xs text-on-surface-variant mt-0.5">{trx.date} • {trx.timeIn} • Slot {trx.slot}</p></div>
              </div>
              <div className="text-right">
                <span className="font-bold text-on-surface text-sm">{formatCurrency(trx.amount)}</span>
                <p className={`text-[10px] font-semibold mt-0.5 ${trx.status === 'Selesai' ? 'text-secondary' : ['Berlangsung','Diproses','Belum Bayar'].includes(trx.status) ? 'text-[#FF9800]' : 'text-error'}`}>{trx.status}</p>
              </div>
            </article>
          ))}
          {filteredTransactions.length === 0 && (
            <div className="text-center py-10 bg-surface rounded-2xl border border-outline-variant/30 border-dashed"><span className="material-symbols-outlined text-3xl text-outline mb-2">receipt_long</span><p className="text-on-surface-variant text-sm font-medium">Tidak ada transaksi ditemukan.</p></div>
          )}
        </section>
      </main>
      <BottomNav />
    </div>
  );
}
