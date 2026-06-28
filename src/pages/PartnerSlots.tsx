import { useEffect, useState } from 'react';
import PartnerSidebar from '../components/PartnerSidebar';
import { api, getCurrentUser, ParkingLocation, ParkingSlot } from '../lib/api';

type SlotStatus = 'Kosong' | 'Terisi' | 'Dipesan' | 'Rusak';

export default function PartnerSlots() {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [selectedZone, setSelectedZone] = useState('Semua');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingSlot, setUpdatingSlot] = useState<number | null>(null);

  const loadSlots = async () => {
    const user = getCurrentUser();
    const locs = await api.locations();
    const mine = locs.filter((loc) => loc.partnerId === (user.partnerId || 'P-001'));
    const used = mine.length ? mine : locs.slice(0, 1);
    setLocations(used);
    const allSlots = (await Promise.all(used.map((loc) => api.slots(loc.id)))).flat();
    setSlots(allSlots);
  };

  useEffect(() => {
    const loadRealtime = () => {
      loadSlots().catch((err) =>
        setError(err instanceof Error ? err.message : 'Gagal memuat slot.')
      );
    };

    loadRealtime();

    const interval = window.setInterval(loadRealtime, 2000);

    return () => window.clearInterval(interval);
  }, []);

  const updateStatus = async (slot: ParkingSlot, status: SlotStatus) => {
    setError('');
    setMessage('');
    setUpdatingSlot(slot.id);

    try {
      const result = await api.updateDummySlotStatus({
        deviceId: `WEB-MITRA-${slot.code}`,
        locationId: slot.locationId,
        slotCode: slot.code,
        status,
      });

      setMessage(result.message);
      await loadSlots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status slot.');
    } finally {
      setUpdatingSlot(null);
    }
  };

  const filteredSlots = selectedZone === 'Semua' ? slots : slots.filter(s => s.zone === selectedZone);
  const occupiedCount = slots.filter(s => s.status !== 'Kosong').length;
  const emptyCount = slots.length - occupiedCount;
  const zones = ['Semua', ...Array.from(new Set(slots.map((slot) => slot.zone)))];

  const statusClass = (status: ParkingSlot['status']) => {
    if (status === 'Kosong') return 'bg-[#10B981]/5 border-[#10B981]/30 hover:border-[#10B981]';
    if (status === 'Rusak') return 'bg-yellow-50 border-yellow-300 hover:border-yellow-500';
    if (status === 'Dipesan') return 'bg-blue-50 border-blue-300 hover:border-blue-500';
    return 'bg-error/5 border-error/30 hover:border-error';
  };

  const statusTextClass = (status: ParkingSlot['status']) => {
    if (status === 'Kosong') return 'text-[#10B981]';
    if (status === 'Rusak') return 'text-yellow-700';
    if (status === 'Dipesan') return 'text-blue-700';
    return 'text-error';
  };

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <PartnerSidebar />
      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">Manajemen Slot Parkir</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1">
              {locations.map((loc) => loc.name).join(', ') || 'Data slot parkir'} tersambung ke tabel parking_slots. Status bisa diatur manual untuk demo ESP32 tanpa sensor.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-surface px-4 py-2 rounded-xl shadow-sm border border-outline-variant/30">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#10B981]"></span><span className="text-xs font-bold text-on-surface">Kosong ({emptyCount})</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-error"></span><span className="text-xs font-bold text-on-surface">Tidak Kosong ({occupiedCount})</span></div>
          </div>
        </div>

        {message && <div className="p-3 rounded-xl bg-green-50 text-green-700 border border-green-200 text-sm font-medium">{message}</div>}
        {error && <div className="p-3 rounded-xl bg-error/10 text-error text-sm font-medium">{error}</div>}

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          {zones.map(zone => (
            <button
              key={zone}
              onClick={() => setSelectedZone(zone)}
              className={`px-5 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all ${selectedZone === zone ? 'bg-[#0F172A] text-white shadow-sm' : 'bg-surface border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container'}`}
            >
              {zone === 'Semua' ? 'Semua Zona' : `Zona ${zone}`}
            </button>
          ))}
        </div>

        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredSlots.map(slot => (
              <div key={slot.id} className={`relative flex flex-col rounded-xl border p-4 transition-transform hover:scale-[1.02] ${statusClass(slot.status)}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-lg text-on-surface">{slot.code}</span>
                    <p className="text-xs text-on-surface-variant">Zona {slot.zone}</p>
                  </div>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${statusTextClass(slot.status)}`}>{slot.status}</span>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center py-5 opacity-90">
                  <span className={`material-symbols-outlined text-[32px] mb-1 ${statusTextClass(slot.status)}`}>
                    {slot.status === 'Kosong' ? 'local_parking' : slot.status === 'Rusak' ? 'build_circle' : 'directions_car'}
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${statusTextClass(slot.status)}`}>
                    {slot.plateNumber || slot.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-outline-variant/30">
                  {(['Kosong', 'Terisi', 'Dipesan', 'Rusak'] as SlotStatus[]).map((status) => (
                    <button
                      key={status}
                      disabled={updatingSlot === slot.id}
                      onClick={() => updateStatus(slot, status)}
                      className={`px-2 py-2 rounded-lg text-[11px] font-bold border transition-all disabled:opacity-50 ${
                        status === 'Kosong'
                          ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                          : status === 'Terisi'
                          ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          : status === 'Dipesan'
                          ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                          : 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100'
                      }`}
                    >
                      {updatingSlot === slot.id ? '...' : status}
                    </button>
                  ))}
                </div>

                <div className={`absolute top-0 left-0 w-full h-1 rounded-t-xl ${slot.status === 'Kosong' ? 'bg-[#10B981]' : slot.status === 'Rusak' ? 'bg-yellow-500' : slot.status === 'Dipesan' ? 'bg-blue-500' : 'bg-error'}`}></div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
