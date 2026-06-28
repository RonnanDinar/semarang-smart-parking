import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import { LocalQrCode } from '../components/LocalCodes';
import {
  api,
  Booking,
  formatCurrency,
  getCurrentUser,
  getLastBookingId,
  MidtransDummyPayment,
  minutesToDuration,
} from '../lib/api';

const paymentOptions = [
  { key: 'qris', title: 'QRIS', subtitle: 'Scan QRIS seperti Midtrans Snap', icon: 'qr_code_2' },
  { key: 'gopay', title: 'GoPay', subtitle: 'E-wallet dummy', icon: 'account_balance_wallet' },
  { key: 'dana', title: 'DANA', subtitle: 'E-wallet dummy', icon: 'account_balance_wallet' },
  { key: 'shopeepay', title: 'ShopeePay', subtitle: 'E-wallet dummy', icon: 'account_balance_wallet' },
  { key: 'bca_va', title: 'BCA Virtual Account', subtitle: 'Nomor VA dummy', icon: 'account_balance' },
  { key: 'mandiri_va', title: 'Mandiri Virtual Account', subtitle: 'Nomor VA dummy', icon: 'account_balance' },
];

function parseLocalDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatClock(value?: string | null) {
  const date = parseLocalDate(value);
  if (!date) return '-';
  return `${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
}

function paymentTitle(method?: string | null) {
  return paymentOptions.find((item) => item.key === method)?.title || 'QRIS';
}

export default function UserStatus() {
  const [searchParams] = useSearchParams();
  const [showPaymentDrawer, setShowPaymentDrawer] = useState(false);
  const [showSnapModal, setShowSnapModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState('qris');
  const [snapPayment, setSnapPayment] = useState<MidtransDummyPayment | null>(null);
  const [snapLoading, setSnapLoading] = useState(false);
  const [showExitQr, setShowExitQr] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  const loadBooking = useCallback(async (silent = false) => {
    const user = getCurrentUser();
    const urlBookingId = searchParams.get('bookingId');
    const lastBookingId = getLastBookingId();

    if (!silent) setLoading(true);

    try {
      let data: Booking | null = null;

      if (urlBookingId) {
        data = await api.booking(urlBookingId);
      } else if (lastBookingId) {
        try {
          data = await api.booking(lastBookingId);
          if (data?.status === 'Dibatalkan') data = null;
        } catch {
          data = null;
        }
      }

      if (!data) {
        data = await api.activeBooking(user.id);
      }

      setBooking(data && data.status !== 'Dibatalkan' ? data : null);
      setShowExitQr(Boolean(data && (data.paymentStatus === 'Selesai' || Number(data.amount || 0) > 0)));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal memuat status parkir.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadBooking(false);
    const reload = window.setInterval(() => loadBooking(true), 5000);
    return () => window.clearInterval(reload);
  }, [loadBooking]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const bookingStatus = (booking?.status || '').toLowerCase();
  const paymentStatus = (booking?.paymentStatus || '').toLowerCase();
  const hasEntered = bookingStatus === 'berjalan' || bookingStatus === 'selesai' || Boolean(booking?.checkedInAt);
  const isPaid = Boolean(
    booking &&
      (
        paymentStatus === 'selesai' ||
        ['sudah bayar', 'dibayar', 'lunas', 'paid', 'settlement'].includes(paymentStatus) ||
        Number(booking.amount || 0) > 0
      )
  );
  const isFinished = bookingStatus === 'selesai';
  const canCancel = Boolean(booking && !hasEntered && !isPaid && ['dipesan', 'belum bayar'].includes(bookingStatus));
  const canPay = Boolean(booking && hasEntered && !isPaid && !isFinished);

  const realtimeDurationMinutes = useMemo(() => {
    if (!booking || !hasEntered) return 0;
    const startValue = booking.checkedInAt || booking.startTime;
    const start = parseLocalDate(startValue)?.getTime();
    const current = now.getTime();
    if (!start || current < start) return booking.durationMinutes || 0;
    return Math.max(0, Math.floor((current - start) / 60000));
  }, [booking, hasEntered, now]);

  const expiredAt = parseLocalDate(booking?.bookingExpiredAt || null);
  const remainingEntrySeconds = expiredAt ? Math.max(0, Math.floor((expiredAt.getTime() - now.getTime()) / 1000)) : 0;
  const remainingEntryLabel = remainingEntrySeconds > 0
    ? `${Math.floor(remainingEntrySeconds / 60)} menit ${remainingEntrySeconds % 60} detik`
    : booking?.status === 'Dipesan'
      ? 'Waktu masuk habis'
      : '-';

  const statusLabel = (() => {
    if (!booking) return 'Belum Ada Booking';
    if (booking.status === 'Dipesan') return 'Menunggu Masuk';
    if (booking.status === 'Berjalan') return isPaid ? 'Sudah Bayar' : 'Sedang Parkir';
    if (booking.status === 'Belum Bayar') return 'Menunggu Pembayaran';
    if (booking.status === 'Selesai') return 'Parkir Selesai';
    return booking.status;
  })();

  const durationLabel = booking?.status === 'Dipesan'
    ? 'Belum dikonfirmasi admin'
    : `Durasi: ${minutesToDuration(realtimeDurationMinutes)}`;

  const hourlyRate = Number(booking?.hourlyRate || 5000);
  const liveAmount = hasEntered
    ? Math.max(1, Math.ceil(Math.max(1, realtimeDurationMinutes) / 60)) * hourlyRate
    : 0;
  const payableAmount = isPaid ? Number(booking?.amount || booking?.estimatedAmount || 0) : liveAmount;
  const entryQr = booking?.entryQrValue || (booking ? `PARKSMART_ENTRY|booking=${booking.id}|token=${booking.entryQrToken || booking.id}` : 'PARKSMART_ENTRY');
  const exitQr = booking?.exitQrValue || (booking ? `PARKSMART_EXIT|booking=${booking.id}|token=${booking.exitQrToken || booking.id}` : 'PARKSMART_EXIT');
  const selectedOption = paymentOptions.find((option) => option.key === selectedPayment) || paymentOptions[0];

  const createSnapPayment = async () => {
    if (!booking) return;

    try {
      setSnapLoading(true);
      const result = await api.createMidtransDummyPayment(booking.id, selectedPayment);
      setBooking(result.booking);
      setSnapPayment(result.payment);
      setShowPaymentDrawer(false);
      setShowSnapModal(true);
      setMessage('Transaksi Midtrans Dummy berhasil dibuat. Silakan selesaikan pembayaran simulasi.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal membuat transaksi Midtrans dummy.');
    } finally {
      setSnapLoading(false);
    }
  };

  const settleSnapPayment = async () => {
    if (!booking) return;

    try {
      setSnapLoading(true);
      const result = await api.settleMidtransDummyPayment(booking.id);
      setBooking(result.booking);
      setSnapPayment(result.payment);
      setShowSnapModal(false);
      setShowExitQr(true);
      setMessage(`Pembayaran berhasil: ${formatCurrency(result.payment.amount)}. QR keluar sudah aktif dan siap discan admin.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menyelesaikan pembayaran dummy.');
    } finally {
      setSnapLoading(false);
    }
  };

  const cancelBooking = async () => {
    if (!booking) return;

    const confirmed = window.confirm('Batalkan pesanan parkir ini? Slot akan kembali kosong dan bisa dipesan pengguna lain.');
    if (!confirmed) return;

    try {
      await api.cancelBooking(booking.id);
      setShowPaymentDrawer(false);
      setShowSnapModal(false);
      setShowExitQr(false);
      setBooking(null);
      setMessage('Pesanan berhasil dibatalkan. Slot sudah dikosongkan kembali.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal membatalkan pesanan.');
    }
  };

  return (
    <div className="antialiased min-h-screen mb-16 pb-safe bg-background text-on-background relative">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-transparent transition-all">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-md mx-auto">
          <Link to="/home" className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container transition-colors rounded-full active:scale-95 duration-200">
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <h1 className="text-base font-semibold text-on-surface tracking-wide">Status Parkir</h1>
          <button onClick={() => loadBooking(false)} className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container transition-colors rounded-full active:scale-95 duration-200">
            <span className="material-symbols-outlined text-[20px]">refresh</span>
          </button>
        </div>
      </header>

      <main className="pt-20 px-6 max-w-md mx-auto pb-24 h-full flex flex-col justify-center">
        {message && <div className="mb-4 p-3 bg-primary/10 text-primary rounded-xl text-sm font-medium">{message}</div>}

        {loading ? (
          <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 p-8 text-center text-sm text-on-surface-variant">Memuat status dari database...</div>
        ) : !booking ? (
          <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 p-8 text-center">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">local_parking</span>
            <h2 className="text-lg font-bold text-on-surface">Belum ada parkir aktif</h2>
            <p className="text-sm text-on-surface-variant mt-1 mb-5">Silakan booking slot parkir terlebih dahulu.</p>
            <Link to="/home" className="inline-flex bg-[#0F172A] text-white rounded-2xl px-5 py-3 text-sm font-semibold">Cari Parkir</Link>
          </div>
        ) : (
          <div className="bg-surface rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden">
            <div className="p-6 border-b border-outline-variant/30 bg-[#0F172A]/5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-[10px] text-[#FF9800] uppercase font-bold tracking-widest mb-1 block">{statusLabel}</span>
                  <h2 className="text-xl font-bold tracking-tight text-on-surface">{booking.locationName || 'Smart Parking'}</h2>
                  <p className="text-xs text-on-surface-variant mt-1">Booking #{booking.id}</p>
                </div>
                <div className="bg-[#0F172A]/10 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 text-[#0F172A] font-bold">{booking.slotCode || '-'}</div>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">schedule</span>
                <span className="text-sm font-medium">{durationLabel}</span>
              </div>
            </div>

            <div className="p-6 space-y-4 bg-surface relative">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-outline-variant/30 p-3 bg-surface-container/20">
                  <p className="text-[11px] text-on-surface-variant mb-1">Jam Sekarang</p>
                  <p className="text-sm font-bold text-on-surface">{now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB</p>
                </div>
                <div className="rounded-2xl border border-outline-variant/30 p-3 bg-surface-container/20">
                  <p className="text-[11px] text-on-surface-variant mb-1">Jam Booking</p>
                  <p className="text-sm font-bold text-on-surface">{formatClock(booking.startTime)}</p>
                </div>
              </div>

              <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                <span className="text-sm text-on-surface-variant">Batas Masuk</span>
                <span className="text-on-surface font-semibold text-sm">{formatClock(booking.bookingExpiredAt)}</span>
              </div>

              {booking.status === 'Dipesan' && (
                <div className={`rounded-2xl p-3 text-sm border ${remainingEntrySeconds > 0 ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                  <b>Sisa waktu masuk:</b> {remainingEntryLabel}. Jika belum dikonfirmasi admin dalam 15 menit, booking otomatis dibatalkan.
                </div>
              )}

              <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                <span className="text-sm text-on-surface-variant">{isPaid ? 'Total Dibayar' : hasEntered ? 'Tarif Berjalan' : 'Tarif'}</span>
                <span className="text-on-surface font-bold text-lg">{formatCurrency(payableAmount)}</span>
              </div>

              <div className="flex justify-between items-center border-b border-outline-variant/30 pb-4">
                <span className="text-sm text-on-surface-variant">Status Bayar</span>
                <span className={`font-semibold text-sm ${isPaid ? 'text-green-600' : 'text-yellow-600'}`}>{isPaid ? 'Sudah Bayar' : 'Belum Bayar'}</span>
              </div>

              <div className="pt-2 flex flex-col items-center gap-4">
                {!hasEntered && !isFinished && (
                  <div className="w-full flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-outline-variant/30 flex justify-center mb-3 w-full">
                      <LocalQrCode value={entryQr} label="QR Masuk" className="w-48 h-48" />
                    </div>
                    <p className="text-center text-sm font-bold text-on-surface">QR Masuk</p>
                    <p className="text-center text-xs text-on-surface-variant mt-1">Tunjukkan QR ini ke admin parkir. Admin akan memberi tahu letak slot {booking.slotCode}.</p>
                  </div>
                )}

                {showExitQr && isPaid && !isFinished ? (
                  <div className="w-full flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-outline-variant/30 flex justify-center mb-3 w-full">
                      <LocalQrCode value={exitQr} label="QR Keluar" className="w-48 h-48" />
                    </div>
                    <p className="text-center text-sm font-bold text-on-surface">QR Keluar</p>
                    <p className="text-center text-xs text-on-surface-variant mt-1">Tunjukkan QR ini ke admin saat keluar parkiran.</p>
                  </div>
                ) : (
                  <>
                    {!hasEntered && !isFinished && (
                      <div className="w-full rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-700">
                        Tunjukkan QR Masuk ke admin terlebih dahulu. Tombol pembayaran baru muncul setelah admin mengonfirmasi kendaraan sudah masuk parkiran.
                      </div>
                    )}

                    {canPay && (
                      <button onClick={() => setShowPaymentDrawer(true)} className="w-full bg-[#0F172A] text-white font-medium tracking-wide text-sm py-4 rounded-2xl shadow-md hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                        Bayar dengan Midtrans Dummy
                        <span className="material-symbols-outlined text-[18px]">payment</span>
                      </button>
                    )}
                    {canCancel && (
                      <button onClick={cancelBooking} className="w-full bg-red-50 border border-red-200 text-red-600 font-semibold text-sm py-3.5 rounded-2xl hover:bg-red-100 transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-[18px]">cancel</span>
                        Batalkan Pesanan
                      </button>
                    )}
                    {isPaid && !isFinished && (
                      <button onClick={() => setShowExitQr(true)} className="w-full bg-[#0F172A] text-white font-medium text-sm py-4 rounded-2xl shadow-md hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
                        Tampilkan QR Keluar
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {showPaymentDrawer && booking && (
        <div className="fixed inset-0 z-[100] flex animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-on-surface/20 backdrop-blur-sm" onClick={() => setShowPaymentDrawer(false)}></div>
          <div className="absolute bottom-0 left-0 right-0 max-w-md mx-auto bg-surface rounded-t-[32px] shadow-2xl flex flex-col animate-in slide-in-from-bottom-8 duration-300 pointer-events-auto border-t border-outline-variant/30">
            <div className="flex justify-center pt-4 pb-2"><div className="w-12 h-1.5 bg-outline-variant/40 rounded-full"></div></div>
            <div className="px-6 pb-4 pt-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-xl text-on-surface tracking-tight">ParkSmart Snap</h2>
                  <p className="text-sm text-on-surface-variant">Tampilan dummy dibuat mirip Midtrans.</p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-[#0F172A] text-white text-[10px] font-bold uppercase tracking-wider">Midtrans Dummy</div>
              </div>
            </div>
            <div className="px-6 overflow-y-auto max-h-[68vh] space-y-4 pb-6">
              <div className="rounded-2xl bg-surface-container/30 border border-outline-variant/30 p-4">
                <div className="flex justify-between text-sm mb-2"><span className="text-on-surface-variant">Order</span><span className="font-mono font-bold text-on-surface">{booking.id}</span></div>
                <div className="flex justify-between text-sm mb-2"><span className="text-on-surface-variant">Durasi Real</span><span className="font-semibold text-on-surface">{minutesToDuration(realtimeDurationMinutes)}</span></div>
                <div className="flex justify-between text-sm mb-2"><span className="text-on-surface-variant">Tarif/Jam</span><span className="font-semibold text-on-surface">{formatCurrency(hourlyRate)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-on-surface-variant">Total Tagihan</span><span className="font-bold text-lg text-on-surface">{formatCurrency(payableAmount)}</span></div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">Pilih Metode Pembayaran</p>
                <div className="space-y-3">
                  {paymentOptions.map((option) => (
                    <button key={option.key} type="button" className={`w-full p-4 border ${selectedPayment === option.key ? 'border-[#0F172A] bg-[#0F172A]/5' : 'border-outline-variant/30 hover:bg-surface-container/50'} rounded-2xl cursor-pointer flex items-center justify-between transition-all text-left`} onClick={() => setSelectedPayment(option.key)}>
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 bg-white border border-outline-variant/50 rounded-xl shadow-sm flex items-center justify-center text-[#0F172A]"><span className="material-symbols-outlined text-[22px]">{option.icon}</span></div>
                        <div><p className="font-semibold text-sm text-on-surface">{option.title}</p><p className="text-xs text-on-surface-variant">{option.subtitle}</p></div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${selectedPayment === option.key ? 'border-[#0F172A] bg-[#0F172A]' : 'border-outline-variant'}`}>{selectedPayment === option.key && <div className="w-2 h-2 bg-white rounded-full animate-in zoom-in"></div>}</div>
                    </button>
                  ))}
                </div>
              </div>
              <button className="w-full bg-[#0F172A] text-white font-semibold text-sm py-4 rounded-2xl shadow-md hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60" onClick={createSnapPayment} disabled={snapLoading || !canPay}>
                {!canPay ? 'Belum Bisa Bayar' : snapLoading ? 'Membuat Snap Token...' : `Bayar via ${selectedOption.title}`}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showSnapModal && snapPayment && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center px-5 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowSnapModal(false)}></div>
          <div className="relative w-full max-w-md bg-white rounded-[28px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-[#0F172A] text-white p-5">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[11px] uppercase tracking-[0.2em] opacity-80 font-bold">Midtrans Snap Dummy</p><h2 className="text-xl font-bold mt-1">ParkSmart Payment</h2></div>
                <button onClick={() => setShowSnapModal(false)} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center active:scale-95"><span className="material-symbols-outlined text-[20px]">close</span></button>
              </div>
            </div>
            <div className="p-5 space-y-4 text-[#0F172A]">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-gray-500">Order ID</span><span className="font-mono font-bold text-xs text-right">{snapPayment.orderId}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">Metode</span><span className="font-bold">{paymentTitle(snapPayment.paymentMethod)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">Status</span><span className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase bg-yellow-100 text-yellow-700">pending</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">Total</span><span className="font-bold text-lg">{formatCurrency(snapPayment.amount)}</span></div>
              </div>
              {snapPayment.paymentType === 'qris' || snapPayment.paymentType === 'e_wallet' ? (
                <div className="text-center">
                  <div className="bg-white p-4 rounded-2xl border border-gray-200 inline-flex justify-center"><LocalQrCode value={snapPayment.qrisPayload} label="QRIS Midtrans Dummy" className="w-52 h-52" /></div>
                  <p className="mt-3 text-sm font-bold">Scan QR Dummy</p>
                  <p className="text-xs text-gray-500 mt-1">QR ini bisa discan dan berisi data transaksi dummy, bukan pembayaran asli.</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-gray-200 p-4 text-center"><p className="text-xs text-gray-500 mb-2">Nomor Virtual Account Dummy</p><p className="font-mono text-2xl font-bold tracking-wide">{snapPayment.paymentCode}</p><p className="text-xs text-gray-500 mt-2">Gunakan tombol simulasi untuk membuat status settlement.</p></div>
              )}
              <div className="rounded-2xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-700 leading-relaxed">Ini bukan Midtrans asli. Tombol di bawah mensimulasikan notifikasi <b>settlement</b> dari Midtrans.</div>
              <button onClick={settleSnapPayment} disabled={snapLoading} className="w-full bg-[#0F172A] text-white font-bold text-sm py-4 rounded-2xl shadow-md active:scale-[0.98] transition-all disabled:opacity-60">
                {snapLoading ? 'Memproses Settlement...' : 'Saya Sudah Bayar / Simulasi Settlement'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
