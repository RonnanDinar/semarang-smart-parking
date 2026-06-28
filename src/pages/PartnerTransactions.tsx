import { useEffect, useState } from 'react';
import PartnerSidebar from '../components/PartnerSidebar';
import { api, formatCurrency, getCurrentUser, Transaction } from '../lib/api';

export default function PartnerTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    const user = getCurrentUser();
    api.transactions({ partnerId: user.partnerId || 'P-001' })
      .then(setTransactions)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat transaksi mitra.'));
  };

  useEffect(load, []);

  const handleCancel = async (id: string) => {
    await api.cancelTransaction(id);
    load();
  };

  const filtered = transactions.filter((txn) =>
    [txn.id, txn.user, txn.slot, txn.location].join(' ').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <PartnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Kelola Transaksi</h1><p className="text-sm font-medium text-on-surface-variant mt-1">Data transaksi diambil langsung dari tabel transactions.</p></div>
          <div className="relative w-full sm:w-auto"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span><input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full sm:w-64 pl-10 pr-4 py-2 bg-surface-container/30 border border-outline-variant/50 rounded-xl text-sm focus:outline-none focus:border-[#0F172A] transition-colors" placeholder="Cari ID/User..." type="text" /></div>
        </div>
        {error && <div className="p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}
        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="bg-surface-container/30 border-b border-outline-variant/30"><tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider"><th className="px-5 py-4 whitespace-nowrap">ID Transaksi</th><th className="px-5 py-4 whitespace-nowrap">Pengguna</th><th className="px-5 py-4 whitespace-nowrap">Slot</th><th className="px-5 py-4 whitespace-nowrap">Masuk - Keluar</th><th className="px-5 py-4 whitespace-nowrap text-right">Biaya</th><th className="px-5 py-4 whitespace-nowrap text-center">Status</th><th className="px-5 py-4 whitespace-nowrap text-center">Aksi</th></tr></thead>
              <tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-surface-container/50 transition-colors group">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-on-surface-variant group-hover:text-[#0F172A]">{txn.id}</td>
                    <td className="px-5 py-4 font-bold">{txn.user}</td>
                    <td className="px-5 py-4 font-bold text-primary">{txn.slot}</td>
                    <td className="px-5 py-4 text-xs font-medium text-on-surface-variant">{txn.timeIn} - {txn.timeOut}</td>
                    <td className="px-5 py-4 text-right font-bold">{txn.amount > 0 ? formatCurrency(txn.amount) : '-'}</td>
                    <td className="px-5 py-4 text-center"><span className={`px-3 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md ${txn.status === 'Selesai' ? 'bg-[#10B981]/10 text-[#10B981]' : txn.status === 'Dibatalkan' ? 'bg-surface-container text-on-surface-variant' : 'bg-error/10 text-error'}`}>{txn.status}</span></td>
                    <td className="px-5 py-4 text-center">{(txn.status === 'Berlangsung' || txn.status === 'Belum Bayar') ? <button onClick={() => handleCancel(txn.id)} className="px-3 py-1.5 bg-error/10 hover:bg-error/20 text-error font-semibold text-xs rounded-lg transition-colors active:scale-95">Batalkan</button> : <span className="text-xs text-on-surface-variant opacity-50 block">-</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
