import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { api, getCurrentUser, ParkingLocation, ParkingSlot, formatCurrency, setLastBookingId } from '../lib/api';

export default function GarageDetails() {
  const { id = 'simpang-lima' } = useParams();
  const navigate = useNavigate();
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [location, setLocation] = useState<ParkingLocation | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDetailRealtime = async (silent = false) => {
      try {
        if (!silent) setLoading(true);

        const [loc, data] = await Promise.all([api.location(id), api.slots(id)]);

        if (!active) return;

        setLocation(loc);
        setSlots(data);
        setSelectedSlot((current) => {
          const selectedStillEmpty = current
            ? data.some((slot) => slot.code === current && slot.status === 'Kosong')
            : false;

          if (selectedStillEmpty) return current;

          return data.find((slot) => slot.status === 'Kosong')?.code || null;
        });
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat detail parkir.');
      } finally {
        if (active && !silent) setLoading(false);
      }
    };

    loadDetailRealtime(false);

    const interval = window.setInterval(() => {
      loadDetailRealtime(true);
    }, 2000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [id]);

  const zones = useMemo(() => {
    return slots.reduce<Record<string, ParkingSlot[]>>((acc, slot) => {
      acc[slot.zone] = acc[slot.zone] || [];
      acc[slot.zone].push(slot);
      return acc;
    }, {});
  }, [slots]);

  const handleBooking = async () => {
    if (!location || !selectedSlot) return;

    const confirmed = window.confirm(
      `Konfirmasi pemesanan slot ${selectedSlot} di ${location.name}?\n\nQR masuk akan aktif selama 15 menit. Jika belum dikonfirmasi admin parkir dalam 15 menit, booking otomatis dibatalkan.`
    );
    if (!confirmed) return;

    setBooking(true);
    setError('');
    try {
      const user = getCurrentUser();
      const result = await api.createBooking({ userId: user.id, locationId: location.id, slotCode: selectedSlot });
      setLastBookingId(result.id);
      navigate(`/user-status?bookingId=${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking gagal.');
    } finally {
      setBooking(false);
    }
  };

  const renderSlot = (slot: ParkingSlot) => {
    const isSelected = selectedSlot === slot.code;
    const isAvailable = slot.status === 'Kosong';

    if (isSelected) {
      return (
        <div key={slot.id} className="bg-primary text-on-primary border-2 border-primary rounded-xl h-14 flex flex-col items-center justify-center font-bold text-sm shadow-md transition-all relative ring-4 ring-primary/20">
          <span className="text-[9px] flex items-center gap-0.5 uppercase tracking-tighter opacity-90"><span className="material-symbols-outlined text-[10px]">push_pin</span></span>
          {slot.code}
        </div>
      );
    }

    if (!isAvailable) {
      return (
        <div key={slot.id} className="bg-surface-container-high border border-outline-variant/30 rounded-xl h-14 flex items-center justify-center text-on-surface-variant font-medium text-sm opacity-60">
          {slot.code}
        </div>
      );
    }

    return (
      <div key={slot.id} onClick={() => setSelectedSlot(slot.code)} className="bg-surface border border-outline-variant text-on-surface rounded-xl h-14 flex items-center justify-center font-medium text-sm cursor-pointer hover:border-primary/50 hover:bg-primary/5 hover:text-primary active:scale-95 transition-all shadow-sm">
        {slot.code}
      </div>
    );
  };

  return (
    <div className="bg-background text-on-surface antialiased min-h-screen pb-safe">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-transparent transition-all">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-md mx-auto">
          <Link to="/home" className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/30 shadow-sm transition-colors rounded-full active:scale-95 duration-200">
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <h1 className="text-base font-semibold text-on-surface tracking-wide">{location?.name || 'Detail Parkir'}</h1>
          <button className="w-10 h-10 flex items-center justify-center text-on-surface-variant bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/30 shadow-sm transition-colors rounded-full active:scale-95 duration-200">
            <span className="material-symbols-outlined text-[20px]">notifications</span>
          </button>
        </div>
      </header>

      <main className="pt-16 pb-32 max-w-md mx-auto">
        {loading && <div className="p-6 text-center text-sm text-on-surface-variant">Memuat data slot dari database...</div>}
        {error && <div className="mx-6 mt-4 p-3 bg-error/10 text-error rounded-xl text-sm font-medium">{error}</div>}
        {location && (
          <>
            <section className="relative w-full h-64 overflow-hidden rounded-b-[32px] shadow-sm mb-6">
              <img alt={location.name} className="w-full h-full object-cover" src={location.image || 'https://images.unsplash.com/photo-1549646467-3e11739c3629?auto=format&fit=crop&q=80'} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-md text-white px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase border border-white/10 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> Live Database
              </div>
              <div className="absolute bottom-6 left-6 flex gap-2">
                <span className="bg-white text-on-surface px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm"><span className="material-symbols-outlined text-[16px] text-green-600">check_circle</span>{location.isOpen24h ? 'Buka 24 Jam' : 'Terjadwal'}</span>
                <span className="bg-white text-on-surface px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm"><span className="material-symbols-outlined text-[16px] text-yellow-500">star</span>{location.rating}</span>
              </div>
            </section>

            <section className="px-6 mb-8">
              <div className="flex gap-4">
                <div className="flex-1 bg-surface border border-outline-variant/40 rounded-2xl p-4 shadow-sm"><p className="text-xs text-on-surface-variant font-medium mb-1">Tersedia</p><div className="flex items-baseline gap-1"><h2 className="text-2xl font-bold text-primary">{location.slots}</h2><span className="text-xs text-on-surface-variant">/ {location.totalSlots}</span></div></div>
                <div className="flex-1 bg-surface border border-outline-variant/40 rounded-2xl p-4 shadow-sm"><p className="text-xs text-on-surface-variant font-medium mb-1">Tarif</p><div className="flex items-baseline gap-1"><h2 className="text-2xl font-bold text-on-surface">{location.hourlyRate / 1000}k</h2><span className="text-xs text-on-surface-variant">/ jam</span></div></div>
                <div className="flex-1 bg-surface border border-outline-variant/40 rounded-2xl p-4 shadow-sm"><p className="text-xs text-on-surface-variant font-medium mb-1">Jarak</p><div className="flex items-baseline gap-1"><h2 className="text-2xl font-bold text-on-surface">{location.distance}</h2><span className="text-xs text-on-surface-variant">km</span></div></div>
              </div>
            </section>

            <section className="px-6 mb-8">
              <h3 className="text-lg font-bold text-on-surface mb-3">Pilih Slot Parkir</h3>
              <div className="bg-surface rounded-3xl border border-outline-variant/50 shadow-sm p-4">
                <div className="flex justify-between items-center mb-4 text-xs font-medium text-on-surface-variant">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-surface border border-outline-variant"></div> Kosong</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-surface-container-high border border-outline-variant/30"></div> Terisi</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-primary ring-2 ring-primary/20"></div> Pilihanmu</div>
                </div>
                <div className="relative space-y-3">
                  {(Object.entries(zones) as [string, ParkingSlot[]][]).map(([zone, zoneSlots], idx) => (
                    <div key={zone}>
                      <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">Zona {zone}</div>
                      <div className="grid grid-cols-6 gap-2 relative z-10">{zoneSlots.map(renderSlot)}</div>
                      {idx < Object.keys(zones).length - 1 && <div className="h-10 w-full flex items-center justify-center my-1"><div className="w-full h-0 border-t-2 border-dashed border-outline-variant/40"></div><div className="absolute bg-surface px-4 text-[10px] uppercase font-bold tracking-widest text-on-surface-variant/50 rounded-full">Jalan Masuk</div></div>}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-6 mb-8 mt-2">
              <h3 className="text-lg font-bold text-on-surface mb-3">Lokasi</h3>
              <div className="w-full bg-surface border border-outline-variant/40 p-1.5 rounded-2xl shadow-sm">
                <div className="relative h-40 w-full rounded-xl overflow-hidden mb-2"><img alt="Location Map" className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80" /><div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="bg-primary/20 p-4 rounded-full animate-pulse"><div className="bg-primary text-on-primary w-8 h-8 rounded-full shadow-lg flex items-center justify-center border-2 border-white"><div className="w-2.5 h-2.5 bg-white rounded-full"></div></div></div></div></div>
                <button className="w-full bg-surface text-primary font-semibold text-sm py-2.5 rounded-xl hover:bg-surface-container transition-colors flex items-center justify-center gap-2" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`, '_blank')}><span className="material-symbols-outlined text-[18px]">map</span>Buka di Google Maps</button>
              </div>
            </section>

            <section className="px-6 mb-8">
              <h3 className="text-lg font-bold text-on-surface mb-3">Fasilitas</h3>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 p-3 bg-surface border border-outline-variant/40 rounded-xl shadow-sm"><div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><span className="material-symbols-outlined text-[20px]">videocam</span></div><div><h4 className="text-sm font-semibold text-on-surface">Kamera Plat Nomor</h4><p className="text-[11px] text-on-surface-variant mt-0.5">Data kendaraan masuk tersimpan pada database transaksi.</p></div></div>
                <div className="flex items-center gap-3 p-3 bg-surface border border-outline-variant/40 rounded-xl shadow-sm"><div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary"><span className="material-symbols-outlined text-[20px]">sensors</span></div><div><h4 className="text-sm font-semibold text-on-surface">Sensor IoT Slot</h4><p className="text-[11px] text-on-surface-variant mt-0.5">Status slot kosong atau terisi dibaca dari tabel parking_slots.</p></div></div>
              </div>
            </section>
          </>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-outline-variant/30 pb-safe">
        <div className="max-w-md mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] text-on-surface-variant font-medium">Tarif / Jam</span>
            <div className="flex items-baseline gap-1 truncate"><span className="text-xl font-bold text-on-surface">{formatCurrency(location?.hourlyRate || 0)}</span></div>
            {selectedSlot && <span className="text-[10px] text-primary font-semibold mt-0.5">Slot {selectedSlot} terpilih</span>}
          </div>
          <button onClick={handleBooking} disabled={!selectedSlot || booking} className={`flex-1 ${selectedSlot ? 'bg-primary shadow-lg hover:bg-primary/90 shadow-primary/20' : 'bg-surface-variant text-on-surface-variant cursor-not-allowed'} text-on-primary h-12 rounded-2xl flex items-center justify-center font-semibold text-sm transition-all active:scale-[0.98] px-4 disabled:opacity-60`}>
            {booking ? 'Menyimpan...' : selectedSlot ? 'Pesan Sekarang' : 'Pilih Slot Dulu'}
          </button>
        </div>
      </div>
    </div>
  );
}
