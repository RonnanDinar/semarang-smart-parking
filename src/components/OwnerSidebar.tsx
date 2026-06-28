import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { clearCurrentUser } from '../lib/api';

export default function OwnerSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const menus = [
    { to: '/owner/dashboard', icon: 'show_chart', label: 'Ringkasan', mobile: 'Ringkasan' },
    { to: '/owner/locations', icon: 'map', label: 'Lokasi', mobile: 'Lokasi' },
    { to: '/owner/partners', icon: 'handshake', label: 'Mitra', mobile: 'Mitra' },
    { to: '/owner/finance', icon: 'account_balance', label: 'Keuangan', mobile: 'Keuangan' },
  ];

  const handleLogout = () => {
    clearCurrentUser();
    navigate('/onboarding');
  };

  return (
    <>
      <aside className="hidden md:flex flex-col w-80 h-[calc(100vh-64px)] top-16 left-0 bg-surface shadow-sm border-r border-outline-variant/30 fixed overflow-y-auto z-40">
        <div className="p-5 flex flex-col space-y-2 flex-1 mt-4">
          <div className="mb-4 px-4 py-4 rounded-2xl bg-surface-container border border-outline-variant/40 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-[21px]">local_parking</span>
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-on-surface tracking-tight whitespace-nowrap">ParkSmart Owner</h2>
                <p className="text-xs text-on-surface-variant mt-0.5 whitespace-nowrap">Panel pemilik dan laporan</p>
              </div>
            </div>
          </div>
          {menus.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                (path === item.to || (item.to === '/owner/locations' && path.startsWith('/owner/locations/')))
                  ? 'bg-[#0F172A] text-white font-semibold shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container font-medium'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${(path === item.to || (item.to === '/owner/locations' && path.startsWith('/owner/locations/'))) ? 'fill' : ''}`}>{item.icon}</span>
              <span className="text-sm whitespace-nowrap">{item.label}</span>
            </Link>
          ))}
        </div>
        <div className="p-5 border-t border-outline-variant/30 mt-auto space-y-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-error hover:bg-error/10 font-semibold transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span className="text-sm whitespace-nowrap">Logout</span>
          </button>
          <div>
            <h3 className="text-[10px] font-bold text-on-surface-variant tracking-wider uppercase mb-2">Tampilan</h3>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-md border-b border-outline-variant/30 flex items-center justify-between px-6 h-16 transition-all md:ml-80 md:w-[calc(100%-320px)]">
        <div className="flex items-center gap-4">
          <button className="md:hidden w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container rounded-full active:scale-[0.98] transition-all">
            <span className="material-symbols-outlined text-[20px]">menu</span>
          </button>
          <h1 className="text-xl font-bold text-on-surface tracking-tight">ParkSmart Owner</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 flex items-center justify-center text-on-surface-variant hover:bg-surface-container rounded-full active:scale-[0.98] transition-all relative">
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-error rounded-full border-2 border-surface"></span>
          </button>
          <div className="w-9 h-9 rounded-full bg-secondary/10 text-secondary border border-secondary/20 flex items-center justify-center text-sm font-bold shadow-sm">
            O
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 w-full z-50 rounded-t-2xl bg-surface/90 backdrop-blur-md shadow-[0_-4px_12px_rgba(0,0,0,0.05)] border-t border-outline-variant/30 flex justify-around items-center px-3 py-2 pb-safe">
        {menus.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl active:scale-90 transition-all ${
              (path === item.to || (item.to === '/owner/locations' && path.startsWith('/owner/locations/')))
                ? 'text-[#0F172A] font-bold'
                : 'text-on-surface-variant font-medium hover:text-on-surface'
            }`}
          >
            <span className={`material-symbols-outlined text-[20px] ${(path === item.to || (item.to === '/owner/locations' && path.startsWith('/owner/locations/'))) ? 'fill' : ''}`}>{item.icon}</span>
            <span className="text-[10px] mt-1 tracking-wide">{item.mobile}</span>
          </Link>
        ))}
        <button onClick={handleLogout} className="flex flex-col items-center justify-center px-3 py-2 rounded-xl active:scale-90 transition-all text-error font-medium">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span className="text-[10px] mt-1 tracking-wide">Keluar</span>
        </button>
      </nav>
    </>
  );
}
