import { useEffect, useMemo, useState } from 'react';
import PartnerSidebar from '../components/PartnerSidebar';
import { api, Booking, GateScanResult, formatCurrency } from '../lib/api';

function parseLocalDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTime(value?: string | null) {
  const date = parseLocalDate(value);
  if (!date) return '-';
  return `${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
}

function statusClass(status?: string) {
  if (status === 'Selesai') return 'bg-green-50 text-green-700 border-green-200';
  if (status === 'Berjalan') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'Dipesan') return 'bg-yellow-50 text-yellow-700 border-yellow-200';
  return 'bg-surface-container text-on-surface-variant border-outline-variant/30';
}

export default function PartnerScanQrDummy() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [scanType, setScanType] = useState<'entry' | 'exit'>('entry');
  const [result, setResult] = useState<GateScanResult | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const selectedBooking = useMemo(
    () => bookings.find((booking) => booking.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.partnerScanBookings();
      setBookings(data);
      if (!selectedBookingId && data.length > 0) setSelectedBookingId(data[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data booking.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    const interval = window.setInterval(loadBookings, 5000);
    return () => window.clearInterval(interval);
  }, []);

  const handleDummyScan = async () => {
    setError('');
    setMessage('');
    setProcessing(true);
    try {
      const scan = await api.gateDummyScan({
        bookingId: selectedBookingId || undefined,
        qrValue: qrInput || undefined,
        type: scanType,
      });
      setResult(scan);
      setMessage(scan.message);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Scan QR dummy gagal.');
    } finally {
      setProcessing(false);
    }
  };

  const confirmEntry = async () => {
    if (!result?.booking?.id) return;
    setProcessing(true);
    setError('');
    try {
      const response = await api.gateConfirmEntry(result.booking.id);
      setResult({ ...result, booking: response.booking, canConfirmEntry: false, message: response.message });
      setMessage(`${response.message} Arahkan user ke slot ${response.booking.slotCode}.`);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Konfirmasi masuk gagal.');
    } finally {
      setProcessing(false);
    }
  };

  const confirmExit = async () => {
    if (!result?.booking?.id) return;
    setProcessing(true);
    setError('');
    try {
      const response = await api.gateConfirmExit(result.booking.id);
      setResult({ ...result, booking: response.booking, canConfirmExit: false, message: response.message });
      setMessage(response.message);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Konfirmasi keluar gagal.');
    } finally {
      setProcessing(false);
    }
  };

  const fillQrFromSelected = (type: 'entry' | 'exit') => {
    if (!selectedBooking) return;
    setScanType(type);
    setQrInput(type === 'entry' ? selectedBooking.entryQrValue || '' : selectedBooking.exitQrValue || '');
  };

  return (
    <div className="bg-background text-on-surface antialiased min-h-screen flex">
      <PartnerSidebar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
              Scan Dummy Tanpa Kamera
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Scan QR Parkir Dummy</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1 max-w-3xl">
              Mitra memilih booking atau menempelkan isi QR user. Sistem akan menampilkan slot yang dipesan, lalu mitra bisa konfirmasi masuk/keluar.
            </p>
          </div>
          <button onClick={loadBookings} className="px-4 py-3 rounded-xl bg-surface border border-outline-variant/40 text-sm font-semibold hover:bg-surface-container flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Refresh
          </button>
        </div>

        {message && <div className="p-4 rounded-2xl bg-green-50 text-green-700 border border-green-200 text-sm font-semibold">{message}</div>}
        {error && <div className="p-4 rounded-2xl bg-error/10 text-error border border-error/20 text-sm font-semibold">{error}</div>}

        <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-6">
          <section className="bg-surface rounded-3xl border border-outline-variant/30 p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-bold text-on-surface">Input Scan Dummy</h2>
              <p className="text-sm text-on-surface-variant mt-1">Pilih booking aktif atau tempel kode QR dari halaman user.</p>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2 block">Pilih Booking</label>
              <select value={selectedBookingId} onChange={(e) => setSelectedBookingId(e.target.value)} className="w-full bg-surface-container/30 border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-primary">
                {bookings.length === 0 && <option value="">Belum ada booking aktif</option>}
                {bookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>
                    {booking.userName || 'User'} | {booking.locationName} | Slot {booking.slotCode} | {booking.status}
                  </option>
                ))}
              </select>
            </div>

            {selectedBooking && (
              <div className="rounded-2xl bg-surface-container/30 border border-outline-variant/30 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-on-surface-variant">User</span><span className="font-semibold">{selectedBooking.userName || '-'}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Lokasi</span><span className="font-semibold text-right">{selectedBooking.locationName}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Slot</span><span className="font-bold text-[#0F172A]">{selectedBooking.slotCode}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Status Bayar</span><span className={selectedBooking.paymentStatus === 'Selesai' ? 'text-green-600 font-semibold' : 'text-yellow-600 font-semibold'}>{selectedBooking.paymentStatus || 'Belum Bayar'}</span></div>
              </div>
            )}

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2 block">Mode Scan</label>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => fillQrFromSelected('entry')} className={`py-3 rounded-2xl text-sm font-bold border ${scanType === 'entry' ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-surface border-outline-variant/40'}`}>QR Masuk</button>
                <button onClick={() => fillQrFromSelected('exit')} className={`py-3 rounded-2xl text-sm font-bold border ${scanType === 'exit' ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-surface border-outline-variant/40'}`}>QR Keluar</button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2 block">Kode QR Manual</label>
              <textarea value={qrInput} onChange={(e) => setQrInput(e.target.value)} placeholder="Boleh kosong kalau sudah memilih booking. Bisa juga tempel isi QR di sini." rows={4} className="w-full bg-surface-container/30 border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-primary" />
            </div>

            <button onClick={handleDummyScan} disabled={processing || (!selectedBookingId && !qrInput)} className="w-full bg-[#0F172A] text-white py-4 rounded-2xl font-bold text-sm shadow-md hover:bg-black disabled:opacity-60 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
              {processing ? 'Memproses...' : 'Scan QR Dummy'}
            </button>
          </section>

          <section className="bg-surface rounded-3xl border border-outline-variant/30 p-6 shadow-sm min-h-[420px]">
            {!result ? (
              <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center text-on-surface-variant">
                <span className="material-symbols-outlined text-6xl mb-3 opacity-50">qr_code_2</span>
                <h2 className="text-lg font-bold text-on-surface">Belum Ada Hasil Scan</h2>
                <p className="text-sm mt-1 max-w-sm">Pilih booking lalu klik Scan QR Dummy untuk melihat detail slot yang harus diarahkan ke user.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-green-600">QR Valid</span>
                    <h2 className="text-2xl font-bold mt-1">{result.type === 'exit' ? 'Scan Keluar' : 'Scan Masuk'}</h2>
                    <p className="text-sm text-on-surface-variant mt-1">{result.message}</p>
                  </div>
                  <span className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${statusClass(result.booking.status)}`}>{result.booking.status}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-surface-container/30 border border-outline-variant/30 p-4">
                    <p className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-1">Nama User</p>
                    <p className="text-lg font-bold">{result.booking.userName || '-'}</p>
                    <p className="text-sm text-on-surface-variant mt-1">{result.booking.userEmail || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-surface-container/30 border border-outline-variant/30 p-4">
                    <p className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-1">Plat Nomor</p>
                    <p className="text-lg font-bold">{result.booking.vehiclePlate || '-'}</p>
                  </div>
                </div>

                <div className="rounded-[28px] bg-[#0F172A] text-white p-6 shadow-lg">
                  <p className="text-xs uppercase tracking-widest opacity-70 font-bold">Letak Booking Slot Parkir</p>
                  <h3 className="text-3xl font-black mt-2">Slot {result.booking.slotCode}</h3>
                  <p className="text-sm opacity-80 mt-1">{result.booking.locationName}</p>
                  <p className="text-xs opacity-70 mt-3">Sampaikan ke user: “Silakan parkir di slot {result.booking.slotCode}.”</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-2xl border border-outline-variant/30 p-4"><p className="text-on-surface-variant">Jam Booking</p><p className="font-bold mt-1">{formatTime(result.booking.startTime)}</p></div>
                  <div className="rounded-2xl border border-outline-variant/30 p-4"><p className="text-on-surface-variant">Batas Masuk</p><p className="font-bold mt-1">{formatTime(result.booking.bookingExpiredAt)}</p></div>
                  <div className="rounded-2xl border border-outline-variant/30 p-4"><p className="text-on-surface-variant">Status Pembayaran</p><p className={`font-bold mt-1 ${result.booking.paymentStatus === 'Selesai' ? 'text-green-600' : 'text-yellow-600'}`}>{result.booking.paymentStatus || 'Belum Bayar'}</p></div>
                  <div className="rounded-2xl border border-outline-variant/30 p-4"><p className="text-on-surface-variant">Total</p><p className="font-bold mt-1">{formatCurrency(result.booking.amount || result.booking.estimatedAmount || 0)}</p></div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  {result.type === 'entry' && (
                    <button onClick={confirmEntry} disabled={processing || !result.canConfirmEntry} className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-bold text-sm shadow-md hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">login</span>
                      Konfirmasi Masuk
                    </button>
                  )}
                  {result.type === 'exit' && (
                    <button onClick={confirmExit} disabled={processing || !result.canConfirmExit} className="flex-1 bg-[#0F172A] text-white py-4 rounded-2xl font-bold text-sm shadow-md hover:bg-black disabled:opacity-50 flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      Konfirmasi Keluar
                    </button>
                  )}
                  <button onClick={() => { setResult(null); setQrInput(''); }} className="px-5 py-4 rounded-2xl border border-outline-variant/40 text-sm font-bold hover:bg-surface-container">
                    Scan Ulang
                  </button>
                </div>

                {result.type === 'exit' && !result.canConfirmExit && result.booking.paymentStatus !== 'Selesai' && (
                  <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 p-4 text-sm font-semibold">
                    Pembayaran belum lunas, mitra belum bisa mengonfirmasi keluar.
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        <section className="bg-surface rounded-3xl border border-outline-variant/30 p-6 shadow-sm">
          <h2 className="text-lg font-bold mb-4">Booking Aktif</h2>
          {loading ? (
            <p className="text-sm text-on-surface-variant">Memuat booking...</p>
          ) : bookings.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Belum ada booking aktif untuk discan.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="text-left text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline-variant/30">
                  <tr><th className="py-3">User</th><th>Lokasi</th><th>Slot</th><th>Status</th><th>Bayar</th><th>Jam Booking</th><th>Aksi</th></tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-surface-container/30">
                      <td className="py-3 font-semibold">{booking.userName || '-'}</td>
                      <td>{booking.locationName}</td>
                      <td className="font-bold">{booking.slotCode}</td>
                      <td><span className={`px-2 py-1 rounded-lg border text-xs font-bold ${statusClass(booking.status)}`}>{booking.status}</span></td>
                      <td className={booking.paymentStatus === 'Selesai' ? 'text-green-600 font-semibold' : 'text-yellow-600 font-semibold'}>{booking.paymentStatus || 'Belum Bayar'}</td>
                      <td>{formatTime(booking.startTime)}</td>
                      <td><button onClick={() => { setSelectedBookingId(booking.id); setResult(null); }} className="text-primary font-bold hover:underline">Pilih</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
