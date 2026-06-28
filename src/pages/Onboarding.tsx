import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setCurrentUser } from '../lib/api';

export default function Onboarding() {
  const [view, setView] = useState<'splash' | 'login' | 'register'>('splash');
  const [loginEmail, setLoginEmail] = useState('user@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const goByRole = (role: string) => {
    if (role === 'owner') navigate('/owner');
    else if (role === 'partner') navigate('/partner');
    else if (role === 'admin') navigate('/admin');
    else navigate('/home');
  };

  const openRegister = () => {
    setError('');
    setRegisterName('');
    setRegisterEmail('');
    setRegisterPhone('');
    setRegisterPassword('');
    setView('register');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { user } = await api.login(loginEmail, loginPassword);
      setCurrentUser(user);
      goByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { user } = await api.register({ name: registerName, email: registerEmail, phone: registerPhone, password: registerPassword });
      setCurrentUser(user);
      navigate('/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran gagal.');
    } finally {
      setLoading(false);
    }
  };

  const DemoAccounts = () => (
    <div className="mt-4 p-3 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 text-xs text-on-surface-variant leading-relaxed">
      <p className="font-bold text-on-surface mb-1">Akun demo:</p>
      <p>User: user@gmail.com / 123456</p>
      <p>Admin: admin@gmail.com / 123456</p>
      <p>Mitra: partner@gmail.com / 123456</p>
      <p>Owner: owner@gmail.com / 123456</p>
    </div>
  );

  if (view === 'login') {
    return (
      <div className="flex flex-col min-h-screen bg-background text-on-surface antialiased pt-16 px-6">
        <button onClick={() => setView('splash')} className="absolute top-6 left-6 w-10 h-10 flex items-center justify-center bg-surface border border-outline-variant/30 rounded-full hover:bg-surface-container active:scale-95 transition-all text-on-surface-variant shadow-sm z-10">
           <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full pb-20 mt-4">
          <h1 className="text-3xl font-bold text-on-surface mb-2 tracking-tight">Selamat Datang 👋</h1>
          <p className="text-sm font-medium text-on-surface-variant mb-8">Silakan masuk menggunakan akun yang sudah tersimpan di database.</p>
          {error && <div className="mb-4 p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Email</label>
              <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Masukkan email" />
            </div>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Katasandi</label>
              <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Masukkan katasandi" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-[#0F172A] text-white font-medium tracking-wide text-sm py-4 rounded-2xl shadow-md hover:bg-black active:scale-[0.98] transition-all mt-6 disabled:opacity-60">
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
          <DemoAccounts />
          <div className="text-center mt-8">
            <span className="text-xs text-on-surface-variant font-medium">Belum punya akun? </span>
            <button type="button" onClick={openRegister} className="text-xs font-bold text-primary hover:underline">Daftar sekarang</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div className="flex flex-col min-h-screen bg-background text-on-surface antialiased pt-16 px-6 relative">
        <button onClick={() => setView('splash')} className="absolute top-6 left-6 z-10 w-10 h-10 flex items-center justify-center bg-surface border border-outline-variant/30 rounded-full hover:bg-surface-container active:scale-95 transition-all text-on-surface-variant shadow-sm">
           <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full py-8 mt-2">
          <h1 className="text-3xl font-bold text-on-surface mb-2 tracking-tight">Buat Akun Baru ✨</h1>
          <p className="text-sm font-medium text-on-surface-variant mb-8">Gunakan email baru yang belum pernah terdaftar. Data akan langsung masuk ke tabel users.</p>
          {error && <div className="mb-4 p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Nama Lengkap</label>
              <input type="text" value={registerName} onChange={(e) => setRegisterName(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Masukkan nama lengkap" />
            </div>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Email</label>
              <input type="email" value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Masukkan email" />
            </div>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">No. Handphone</label>
              <input type="tel" value={registerPhone} onChange={(e) => setRegisterPhone(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Contoh: 081234567890" />
            </div>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">Katasandi</label>
              <input type="password" value={registerPassword} onChange={(e) => setRegisterPassword(e.target.value)} required className="w-full bg-surface border border-outline-variant/50 rounded-2xl px-4 py-3.5 text-sm text-on-surface focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]/20 transition-all placeholder:text-on-surface-variant/50 shadow-sm" placeholder="Minimal 6 karakter" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-[#0F172A] text-white font-medium tracking-wide text-sm py-4 rounded-2xl shadow-md hover:bg-black active:scale-[0.98] transition-all mt-6 mb-2 disabled:opacity-60">
              {loading ? 'Menyimpan...' : 'Daftar Sekarang'}
            </button>
          </form>
          <div className="text-center mt-6 pb-6">
            <span className="text-xs text-on-surface-variant font-medium">Sudah punya akun? </span>
            <button type="button" onClick={() => setView('login')} className="text-xs font-bold text-primary hover:underline">Masuk di sini</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface antialiased overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[50%] bg-primary/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[40%] bg-secondary/5 rounded-full blur-[100px] pointer-events-none"></div>
      <main className="flex-grow flex flex-col items-center justify-center px-6 relative z-10 w-full max-w-md mx-auto">
        <div className="w-full flex flex-col items-center gap-10">
          <div className="w-32 h-32 bg-white rounded-[32px] shadow-sm border border-outline-variant/40 flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.04)] rotate-3">
             <span className="material-symbols-outlined text-[64px] text-primary">local_parking</span>
          </div>
          <div className="flex flex-col text-center space-y-3 px-4">
            <h1 className="text-[28px] font-bold text-on-surface leading-tight tracking-tight">Smart Parking Semarang</h1>
            <p className="text-[15px] font-medium text-on-surface-variant leading-relaxed">Temukan slot parkir kosong, booking tempat, dan bayar dengan mudah.</p>
          </div>
        </div>
      </main>
      <footer className="px-6 pb-12 pt-6 w-full max-w-md mx-auto relative z-10">
        <div className="flex flex-col gap-4">
          <button onClick={openRegister} className="w-full h-14 bg-[#0F172A] text-white font-semibold text-[15px] rounded-2xl shadow-md hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center tracking-wide">Mulai Daftar</button>
          <button onClick={() => setView('login')} className="w-full h-14 bg-surface border border-outline-variant/50 text-on-surface font-semibold text-[15px] rounded-2xl hover:bg-surface-container active:scale-[0.98] transition-all flex items-center justify-center tracking-wide shadow-sm">Masuk</button>
        </div>
      </footer>
    </div>
  );
}
