import { Link, useLocation } from 'react-router-dom';

export default function BottomNav() {
  const location = useLocation();
  const path = location.pathname;

  return (
    <nav className="fixed bottom-0 w-full z-50 rounded-t-xl bg-surface shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.04)] border-t border-outline-variant">
      <div className="flex justify-around items-center px-4 py-2 w-full h-20 safe-area-bottom">
        <Link
          to="/home"
          className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 active:scale-90 transition-all duration-150 ${
            path === '/home'
              ? 'text-primary bg-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          <span className={`material-symbols-outlined text-xl ${path === '/home' ? 'fill' : ''}`}>map</span>
          <span className="font-label-sm text-label-sm mt-1">Cari</span>
        </Link>
        <Link
          to="/payment-history"
          className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 active:scale-90 transition-all duration-150 ${
            path === '/payment-history'
              ? 'text-primary bg-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          <span className={`material-symbols-outlined text-xl ${path === '/payment-history' ? 'fill' : ''}`}>receipt_long</span>
          <span className="font-label-sm text-label-sm mt-1">Riwayat</span>
        </Link>
        <Link
          to="/user-status"
          className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 active:scale-90 transition-all duration-150 ${
            path === '/user-status'
              ? 'text-primary bg-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          <span className={`material-symbols-outlined text-xl ${path === '/user-status' ? 'fill' : ''}`}>timer</span>
          <span className="font-label-sm text-label-sm mt-1">Status</span>
        </Link>
        <Link
          to="/user-profile"
          className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 active:scale-90 transition-all duration-150 ${
            path === '/user-profile'
              ? 'text-primary bg-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          <span className={`material-symbols-outlined text-xl ${path === '/user-profile' ? 'fill' : ''}`}>person</span>
          <span className="font-label-sm text-label-sm mt-1">Profil</span>
        </Link>
      </div>
    </nav>
  );
}
