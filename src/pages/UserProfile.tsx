import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import { ThemeToggle } from '../components/ThemeToggle';
import { api, clearCurrentUser, getCurrentUser, setCurrentUser, User } from '../lib/api';

export default function UserProfile() {
  const navigate = useNavigate();
  const [activeDrawer, setActiveDrawer] = useState<'profile' | 'vehicles' | 'payments' | 'support' | null>(null);
  const [user, setUser] = useState<User>(getCurrentUser());
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [editPlate, setEditPlate] = useState(user.vehiclePlate || 'H 1234 RD');
  const [message, setMessage] = useState('');

  const closeDrawer = () => setActiveDrawer(null);
  const openProfile = () => {
    setEditName(user.name);
    setEditPhone(user.phone || '');
    setEditPlate(user.vehiclePlate || 'H 1234 RD');
    setActiveDrawer('profile');
  };

  const saveProfile = async () => {
    const { user: updated } = await api.updateUser(user.id, { name: editName, phone: editPhone, vehiclePlate: editPlate });
    setUser(updated);
    setCurrentUser(updated);
    setMessage('Profil berhasil disimpan ke database.');
    closeDrawer();
  };

  const logout = () => {
    clearCurrentUser();
    navigate('/onboarding');
  };

  return (
    <div className="antialiased min-h-screen mb-16 pb-safe bg-background text-on-background relative">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-transparent transition-all">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-md mx-auto">
          <Link to="/home" className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container transition-colors rounded-full active:scale-95 duration-200"><span className="material-symbols-outlined text-[20px]">arrow_back</span></Link>
          <h1 className="text-base font-semibold text-on-surface tracking-wide">Profil</h1>
          <div className="w-10"></div>
        </div>
      </header>

      <main className="pt-20 px-6 max-w-md mx-auto pb-24 space-y-6">
        {message && <div className="p-3 rounded-xl bg-primary/10 text-primary text-sm font-medium">{message}</div>}
        <section className="bg-surface rounded-[24px] p-6 shadow-sm border border-outline-variant/30 flex flex-col items-center">
          <div className="relative mb-3"><div className="w-20 h-20 bg-[#0F172A]/5 text-[#0F172A] rounded-full flex items-center justify-center text-3xl font-bold">{user.name.charAt(0)}</div></div>
          <h2 className="text-lg font-bold text-on-surface">{user.name}</h2>
          <p className="text-xs text-on-surface-variant mt-0.5">{user.email}</p>
          <p className="text-xs text-on-surface-variant mt-0.5">{user.phone || '-'} • {user.vehiclePlate}</p>
          <button onClick={openProfile} className="mt-4 px-4 py-1.5 border border-outline-variant/50 rounded-full text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition-colors">Edit Profil</button>
        </section>

        <section className="space-y-3"><h3 className="text-xs font-semibold text-on-surface-variant tracking-wider uppercase ml-2">Tampilan Aplikasi</h3><ThemeToggle /></section>

        <section className="space-y-3">
          <div className="bg-surface border border-outline-variant/30 rounded-2xl overflow-hidden shadow-sm">
            {[
              ['vehicles', 'directions_car', 'Kendaraan Tersimpan'],
              ['payments', 'credit_card', 'Metode Pembayaran'],
              ['support', 'support_agent', 'Bantuan & Dukungan'],
            ].map(([key, icon, label], idx) => (
              <div key={key} onClick={() => setActiveDrawer(key as any)} className={`p-4 flex items-center justify-between cursor-pointer hover:bg-surface-container/50 transition-all ${idx < 2 ? 'border-b border-outline-variant/30' : ''} active:bg-surface-container`}>
                <div className="flex items-center gap-3"><div className="w-8 h-8 bg-[#0F172A]/5 rounded-full flex items-center justify-center text-[#0F172A]"><span className="material-symbols-outlined text-[18px]">{icon}</span></div><div className="text-sm font-medium text-on-surface">{label}</div></div><span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
              </div>
            ))}
            <Link to="/payment-history" className="p-4 flex items-center justify-between cursor-pointer hover:bg-surface-container/50 transition-all border-t border-outline-variant/30 active:bg-surface-container"><div className="flex items-center gap-3"><div className="w-8 h-8 bg-[#0F172A]/5 rounded-full flex items-center justify-center text-[#0F172A]"><span className="material-symbols-outlined text-[18px]">history</span></div><div className="text-sm font-medium text-on-surface">Riwayat Transaksi</div></div><span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span></Link>
          </div>
          <button onClick={logout} className="w-full bg-surface border border-outline-variant/30 hover:bg-error/10 text-error font-medium py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-colors active:scale-[0.98] shadow-sm text-sm"><span className="material-symbols-outlined text-[18px]">logout</span>Keluar Akun</button>
        </section>
      </main>

      {activeDrawer && (
        <div className="fixed inset-0 z-[100] flex animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-on-surface/20 backdrop-blur-sm" onClick={closeDrawer}></div>
          <div className="absolute bottom-0 left-0 right-0 max-w-md mx-auto bg-surface rounded-t-[32px] shadow-2xl flex flex-col h-[75vh] animate-in slide-in-from-bottom-8 duration-300 pointer-events-auto border-t border-outline-variant/30">
            <div className="flex justify-center pt-4 pb-2"><div className="w-12 h-1.5 bg-outline-variant/40 rounded-full"></div></div>
            <div className="px-6 pb-2 pt-2 flex items-center justify-between"><h2 className="font-bold text-xl text-on-surface tracking-tight">{activeDrawer === 'profile' ? 'Edit Profil' : activeDrawer === 'vehicles' ? 'Kendaraan' : activeDrawer === 'payments' ? 'Pembayaran' : 'Bantuan & Dukungan'}</h2><button onClick={closeDrawer} className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface-variant"><span className="material-symbols-outlined text-[20px]">close</span></button></div>
            <div className="px-6 py-4 overflow-y-auto flex-1 pb-10">
              {activeDrawer === 'profile' && <div className="space-y-6"><div className="flex flex-col items-center"><div className="w-24 h-24 bg-[#0F172A]/5 text-[#0F172A] rounded-full flex items-center justify-center text-4xl font-bold border-2 border-dashed border-outline-variant/50">{editName.charAt(0)}</div><p className="text-xs text-on-surface-variant mt-3 font-medium">Data akun dari tabel users</p></div><div className="space-y-4"><div><label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Nama Lengkap</label><input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-surface border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] transition-colors" /></div><div><label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Nomor HP</label><input type="text" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full bg-surface border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] transition-colors" /></div><div><label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Plat Kendaraan</label><input type="text" value={editPlate} onChange={(e) => setEditPlate(e.target.value.toUpperCase())} className="w-full bg-surface border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] transition-colors" /></div><div><label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Email</label><input type="text" disabled value={user.email} className="w-full bg-surface-container/50 border border-outline-variant/30 rounded-xl px-4 py-3 text-sm text-on-surface-variant opacity-70" /></div></div><button onClick={saveProfile} className="w-full bg-[#0F172A] text-white font-medium text-sm py-4 rounded-2xl shadow-md hover:bg-black active:scale-[0.98] transition-all mt-4">Simpan Perubahan</button></div>}
              {activeDrawer === 'vehicles' && <div className="space-y-4"><div className="bg-surface border border-outline-variant/30 rounded-2xl p-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-surface-container rounded-xl flex items-center justify-center text-on-surface-variant"><span className="material-symbols-outlined text-[20px]">directions_car</span></div><div><p className="font-semibold text-sm text-on-surface">Kendaraan Utama</p><p className="text-xs text-on-surface-variant font-mono mt-0.5">{user.vehiclePlate}</p></div></div><span className="text-xs font-medium text-primary">Aktif</span></div><button onClick={openProfile} className="w-full bg-surface border-2 border-dashed border-outline-variant/50 text-primary font-medium text-sm py-4 rounded-2xl hover:bg-primary/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"><span className="material-symbols-outlined text-[18px]">edit</span>Ubah Plat Kendaraan</button></div>}
              {activeDrawer === 'payments' && <div className="space-y-4"><h3 className="text-xs font-semibold text-on-surface-variant tracking-wider uppercase mb-2">E-Wallet Tersambung</h3><div className="bg-surface border border-outline-variant/30 rounded-2xl p-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-12 h-8 bg-[#00A1E0] rounded shadow-sm flex items-center justify-center text-white text-[11px] font-bold">GOPAY</div><div><p className="font-semibold text-sm text-on-surface">GoPay</p><p className="text-xs text-on-surface-variant font-mono mt-0.5">{user.phone || '0812-****-7890'}</p></div></div><span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span></div><div className="bg-surface border border-outline-variant/30 rounded-2xl p-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-12 h-8 bg-surface border border-outline-variant/50 rounded shadow-sm flex items-center justify-center text-[#0F172A] text-[11px] font-bold">QRIS</div><div><p className="font-semibold text-sm text-on-surface">QRIS / e-Wallet Lain</p><p className="text-xs text-on-surface-variant mt-0.5">Bayar dengan memindai kode</p></div></div><span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span></div></div>}
              {activeDrawer === 'support' && <div className="space-y-4"><div className="bg-surface-container/30 border border-outline-variant/30 rounded-2xl p-5 text-center mb-6"><div className="w-14 h-14 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-3"><span className="material-symbols-outlined text-2xl">help_center</span></div><h3 className="font-bold text-on-surface mb-1">Ada yang bisa kami bantu?</h3><p className="text-xs text-on-surface-variant">Tim Customer Service siap membantu Anda.</p></div>{['Live Chat', 'Hubungi Kami (021-123456)', 'Pertanyaan Umum (FAQ)'].map((item) => <div key={item} className="border border-outline-variant/30 rounded-xl p-4 flex justify-between items-center cursor-pointer hover:bg-surface-container/50 transition-colors"><div className="flex items-center gap-3"><span className="material-symbols-outlined text-on-surface-variant">support_agent</span><span className="text-sm font-medium text-on-surface">{item}</span></div><span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span></div>)}</div>}
            </div>
          </div>
        </div>
      )}
      <BottomNav />
    </div>
  );
}
