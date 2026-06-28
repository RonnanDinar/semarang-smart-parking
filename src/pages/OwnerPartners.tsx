import { useEffect, useState } from 'react';
import OwnerSidebar from '../components/OwnerSidebar';
import { api, formatCurrency, Partner } from '../lib/api';

export default function OwnerPartners() {
  const [partnerData, setPartnerData] = useState<Partner[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '', split: 20, slots: 20, status: 'Aktif' });

  const load = () => api.partners().then(setPartnerData).catch(console.error);
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!form.name || !form.contact) return;
    await api.addPartner(form);
    setForm({ name: '', contact: '', split: 20, slots: 20, status: 'Aktif' });
    setShowForm(false);
    load();
  };

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row"><OwnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Manajemen Mitra</h1><p className="text-sm font-medium text-on-surface-variant mt-1">Kelola mitra parkir yang tersimpan pada tabel partners.</p></div><button onClick={() => setShowForm(!showForm)} className="bg-[#0F172A] text-white font-semibold text-sm py-2.5 px-4 rounded-xl hover:bg-black transition-all shadow-sm active:scale-[0.98] flex items-center gap-2"><span className="material-symbols-outlined text-[18px]">add</span>Tambah Mitra</button></div>
        {showForm && <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-5 grid grid-cols-1 md:grid-cols-5 gap-3"><input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} className="px-4 py-2.5 border border-outline-variant/50 rounded-xl bg-surface-container/30 text-sm" placeholder="Nama mitra" /><input value={form.contact} onChange={(e)=>setForm({...form,contact:e.target.value})} className="px-4 py-2.5 border border-outline-variant/50 rounded-xl bg-surface-container/30 text-sm" placeholder="Kontak" /><input type="number" value={form.split} onChange={(e)=>setForm({...form,split:Number(e.target.value)})} className="px-4 py-2.5 border border-outline-variant/50 rounded-xl bg-surface-container/30 text-sm" placeholder="Bagi hasil" /><input type="number" value={form.slots} onChange={(e)=>setForm({...form,slots:Number(e.target.value)})} className="px-4 py-2.5 border border-outline-variant/50 rounded-xl bg-surface-container/30 text-sm" placeholder="Slot" /><button onClick={add} className="bg-primary text-on-primary rounded-xl font-semibold text-sm">Simpan</button></div>}
        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden"><div className="overflow-x-auto no-scrollbar"><table className="w-full text-left border-collapse min-w-[800px]"><thead className="bg-surface-container/30 border-b border-outline-variant/30"><tr className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider"><th className="px-6 py-4">Mitra</th><th className="px-6 py-4">Kontak</th><th className="px-6 py-4 text-right">Pendapatan</th><th className="px-6 py-4 text-center">Bagi Hasil</th><th className="px-6 py-4 text-center">Slot</th><th className="px-6 py-4 text-center">Status</th></tr></thead><tbody className="divide-y divide-outline-variant/30 text-sm text-on-surface">{partnerData.map((p) => <tr key={p.id} className="hover:bg-surface-container/50 transition-colors"><td className="px-6 py-4"><div className="font-bold text-on-surface">{p.name}</div><div className="text-xs text-on-surface-variant font-mono">{p.id}</div></td><td className="px-6 py-4 text-on-surface-variant">{p.contact}</td><td className="px-6 py-4 text-right font-semibold">{formatCurrency(p.revenue)}</td><td className="px-6 py-4 text-center"><span className="bg-surface-container text-on-surface-variant font-bold text-xs px-2 py-1 rounded-md">{p.split}%</span></td><td className="px-6 py-4 text-center font-bold">{p.slots}</td><td className="px-6 py-4 text-center"><span className={`inline-block px-3 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md ${p.status === 'Aktif' ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-error/10 text-error'}`}>{p.status}</span></td></tr>)}</tbody></table></div></div>
      </main>
    </div>
  );
}
