import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import { LocalQrCode } from '../components/LocalCodes';
import { api, Booking, formatCurrency, getCurrentUser } from '../lib/api';

export default function BookingConfirmed() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const user = getCurrentUser();

    setLoading(true);

    api
      .activeBooking(user.id)
      .then(setBooking)
      .catch((err) =>
        setMessage(
          err instanceof Error ? err.message : 'Gagal memuat data pesanan.'
        )
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const qrMasukValue = booking
    ? `PARKSMART_ENTRY|booking=${booking.id || bookingId}|slot=${
        booking.slotCode || '-'
      }|location=${booking.locationName || 'Smart Parking'}|time=${now.toISOString()}`
    : `PARKSMART_ENTRY|booking=${bookingId || 'PARKSMART'}|time=${now.toISOString()}`;

  return (
    <div className="antialiased min-h-screen mb-16 pb-safe bg-background text-on-background relative">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-transparent transition-all">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-md mx-auto">
          <Link
            to="/home"
            className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container transition-colors rounded-full active:scale-95 duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">
              arrow_back
            </span>
          </Link>

          <h1 className="text-base font-semibold text-on-surface tracking-wide">
            Pesanan Berhasil
          </h1>

          <div className="w-10"></div>
        </div>
      </header>

      <main className="pt-20 px-6 max-w-md mx-auto pb-24">
        {message && (
          <div className="mb-4 p-3 bg-primary/10 text-primary rounded-xl text-sm font-medium">
            {message}
          </div>
        )}

        {loading ? (
          <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 p-8 text-center text-sm text-on-surface-variant">
            Memuat data pesanan dari database...
          </div>
        ) : !booking ? (
          <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 p-8 text-center">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">
              receipt_long
            </span>

            <h2 className="text-lg font-bold text-on-surface">
              Pesanan tidak ditemukan
            </h2>

            <p className="text-sm text-on-surface-variant mt-1 mb-5">
              Silakan cek kembali riwayat atau buat pesanan baru.
            </p>

            <Link
              to="/home"
              className="inline-flex bg-[#0F172A] text-white rounded-2xl px-5 py-3 text-sm font-semibold"
            >
              Kembali ke Beranda
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 mx-auto flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-green-600 text-4xl">
                  check_circle
                </span>
              </div>

              <h2 className="text-xl font-bold text-on-surface">
                Pesanan Parkir Berhasil
              </h2>

              <p className="text-sm text-on-surface-variant mt-2">
                Gunakan QR masuk ini saat tiba di gerbang parkiran.
              </p>
            </div>

            <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden">
              <div className="p-6 border-b border-outline-variant/30 bg-[#0F172A]/5">
                <span className="text-[10px] text-[#FF9800] uppercase font-bold tracking-widest mb-1 block">
                  Menunggu Masuk
                </span>

                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-xl font-bold tracking-tight text-on-surface">
                      {booking.locationName || 'Smart Parking'}
                    </h3>

                    <p className="text-sm text-on-surface-variant mt-1">
                      Kode booking: #{booking.id || bookingId}
                    </p>
                  </div>

                  <div className="bg-[#0F172A]/10 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 text-[#0F172A] font-bold">
                    {booking.slotCode || '-'}
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                  <span className="text-sm text-on-surface-variant">
                    Jam Sekarang
                  </span>
                  <span className="text-on-surface font-semibold text-sm">
                    {now.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}{' '}
                    WIB
                  </span>
                </div>

                <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                  <span className="text-sm text-on-surface-variant">
                    Status
                  </span>
                  <span className="text-on-surface font-semibold text-sm">
                    {booking.status || 'Dipesan'}
                  </span>
                </div>

                <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                  <span className="text-sm text-on-surface-variant">
                    Estimasi Tarif
                  </span>
                  <span className="text-on-surface font-bold text-lg">
                    {formatCurrency(booking.estimatedAmount || booking.amount || 0)}
                  </span>
                </div>

                <div className="pt-2">
                  <div className="bg-white p-4 rounded-2xl shadow-sm border border-outline-variant/30 flex justify-center mb-3">
                    <LocalQrCode
                      value={qrMasukValue}
                      label="QR Masuk"
                      className="w-48 h-48"
                    />
                  </div>

                  <p className="text-center text-sm font-medium text-on-surface">
                    QR Masuk
                  </p>

                  <p className="text-center text-xs text-on-surface-variant mt-1">
                    Scan QR ini saat masuk ke area parkir.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <Link
                to="/status"
                className="w-full bg-[#0F172A] text-white font-medium tracking-wide text-sm py-4 rounded-2xl shadow-md hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                Lihat Status Parkir
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </Link>

              <Link
                to="/home"
                className="w-full bg-surface border border-outline-variant/30 text-on-surface font-medium text-sm py-3.5 rounded-2xl hover:bg-surface-container/50 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
