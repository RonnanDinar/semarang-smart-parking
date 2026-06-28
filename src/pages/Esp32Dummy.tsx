import { useEffect, useMemo, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { api, ParkingLocation, ParkingSlot } from '../lib/api';

type SlotStatus = 'Kosong' | 'Terisi' | 'Dipesan' | 'Rusak';

const statusOptions: { value: SlotStatus; label: string; icon: string; className: string }[] = [
  { value: 'Kosong', label: 'Kosong', icon: 'local_parking', className: 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100' },
  { value: 'Terisi', label: 'Terisi', icon: 'directions_car', className: 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100' },
  { value: 'Dipesan', label: 'Dipesan', icon: 'event_available', className: 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' },
  { value: 'Rusak', label: 'Rusak', icon: 'build_circle', className: 'bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100' },
];

function statusBadge(status: ParkingSlot['status']) {
  if (status === 'Kosong') return 'bg-green-50 text-green-700 border-green-200';
  if (status === 'Terisi') return 'bg-red-50 text-red-700 border-red-200';
  if (status === 'Dipesan') return 'bg-blue-50 text-blue-700 border-blue-200';
  return 'bg-yellow-50 text-yellow-700 border-yellow-200';
}

export default function Esp32Dummy() {
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedSlotCode, setSelectedSlotCode] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<SlotStatus>('Kosong');
  const [battery, setBattery] = useState(100);
  const [signalStrength, setSignalStrength] = useState(95);
  const [deviceId, setDeviceId] = useState('ESP32-DUMMY-01');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [autoMode, setAutoMode] = useState(false);

  const selectedLocation = useMemo(
    () => locations.find((loc) => loc.id === selectedLocationId),
    [locations, selectedLocationId]
  );

  const selectedSlot = useMemo(
    () => slots.find((slot) => slot.code === selectedSlotCode),
    [slots, selectedSlotCode]
  );

  const loadLocations = async () => {
    const data = await api.locations();
    setLocations(data);
    if (!selectedLocationId && data.length > 0) {
      setSelectedLocationId(data[0].id);
    }
  };

  const loadSlots = async (locationId: string) => {
    if (!locationId) return;
    const data = await api.slots(locationId);
    setSlots(data);
    if (data.length > 0 && !data.some((slot) => slot.code === selectedSlotCode)) {
      setSelectedSlotCode(data[0].code);
      setDeviceId(`ESP32-DUMMY-${data[0].code}`);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadLocations()
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat lokasi.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedLocationId) return;
    loadSlots(selectedLocationId).catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat slot.'));
  }, [selectedLocationId]);

  useEffect(() => {
    if (!autoMode || !selectedSlotCode || !selectedLocationId) return;

    const interval = window.setInterval(() => {
      const randomStatus: SlotStatus = Math.random() > 0.5 ? 'Terisi' : 'Kosong';
      setSelectedStatus(randomStatus);
      sendDummyStatus(randomStatus, true);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [autoMode, selectedSlotCode, selectedLocationId, deviceId, battery, signalStrength]);

  const sendDummyStatus = async (status = selectedStatus, silent = false) => {
    if (!selectedLocationId || !selectedSlotCode) {
      setError('Pilih lokasi dan slot terlebih dahulu.');
      return;
    }

    setError('');
    if (!silent) setMessage('');
    setSending(true);

    try {
      const result = await api.updateDummySlotStatus({
        deviceId,
        locationId: selectedLocationId,
        slotCode: selectedSlotCode,
        status,
        battery,
        signalStrength,
      });

      if (!silent) {
        setMessage(result.message || `ESP32 dummy mengirim status ${status}.`);
      } else {
        setMessage(`Mode otomatis: slot ${selectedSlotCode} berubah menjadi ${status}.`);
      }

      await loadSlots(selectedLocationId);
      await loadLocations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim data dummy ESP32.');
    } finally {
      setSending(false);
    }
  };

  const handleSlotChange = (code: string) => {
    setSelectedSlotCode(code);
    setDeviceId(`ESP32-DUMMY-${code}`);
  };

  const emptyCount = slots.filter((slot) => slot.status === 'Kosong').length;
  const occupiedCount = slots.filter((slot) => slot.status === 'Terisi').length;
  const bookedCount = slots.filter((slot) => slot.status === 'Dipesan').length;
  const brokenCount = slots.filter((slot) => slot.status === 'Rusak').length;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex flex-col md:flex-row">
      <AdminSidebar />

      <main className="flex-1 min-w-0 w-full md:w-[calc(100%-320px)] px-4 sm:px-6 lg:px-8 md:ml-80 py-8 mt-16 space-y-6 pb-24 md:pb-8 overflow-x-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[16px]">developer_board</span>
              Mode Simulasi
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">ESP32 Dummy</h1>
            <p className="text-sm font-medium text-on-surface-variant mt-1 max-w-2xl">
              Halaman ini menggantikan ESP32 asli untuk sementara. Kamu bisa mengirim status slot ke database tanpa memakai board ESP32 dan tanpa sensor.
            </p>
          </div>

          <button
            onClick={() => {
              if (selectedLocationId) loadSlots(selectedLocationId);
              loadLocations();
            }}
            className="px-4 py-3 rounded-xl bg-surface border border-outline-variant/40 text-sm font-semibold text-on-surface hover:bg-surface-container transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Refresh Data
          </button>
        </div>

        {message && (
          <div className="p-4 rounded-2xl bg-green-50 text-green-700 border border-green-200 text-sm font-semibold">
            {message}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-error/10 text-error border border-error/20 text-sm font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5 shadow-sm">
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Kosong</p>
            <h2 className="text-3xl font-bold text-green-600 mt-1">{emptyCount}</h2>
          </div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5 shadow-sm">
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Terisi</p>
            <h2 className="text-3xl font-bold text-red-600 mt-1">{occupiedCount}</h2>
          </div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5 shadow-sm">
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Dipesan</p>
            <h2 className="text-3xl font-bold text-blue-600 mt-1">{bookedCount}</h2>
          </div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5 shadow-sm">
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Rusak</p>
            <h2 className="text-3xl font-bold text-yellow-600 mt-1">{brokenCount}</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-6">
          <section className="bg-surface rounded-3xl border border-outline-variant/30 p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-bold text-on-surface">Kontrol ESP32 Dummy</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Pilih lokasi, slot, lalu tekan status yang ingin dikirim ke backend.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Device ID</label>
              <input
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                className="w-full bg-background border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#0F172A]"
                placeholder="ESP32-DUMMY-01"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Lokasi Parkir</label>
              <select
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="w-full bg-background border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#0F172A]"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>{loc.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Slot Parkir</label>
              <select
                value={selectedSlotCode}
                onChange={(e) => handleSlotChange(e.target.value)}
                className="w-full bg-background border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#0F172A]"
              >
                {slots.map((slot) => (
                  <option key={slot.id} value={slot.code}>{slot.code} - Zona {slot.zone} - {slot.status}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Baterai</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={battery}
                  onChange={(e) => setBattery(Number(e.target.value))}
                  className="w-full bg-background border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#0F172A]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Sinyal</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={signalStrength}
                  onChange={(e) => setSignalStrength(Number(e.target.value))}
                  className="w-full bg-background border border-outline-variant/40 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#0F172A]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Kirim Status</label>
              <div className="grid grid-cols-2 gap-3">
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    disabled={sending || loading || !selectedSlotCode}
                    onClick={() => {
                      setSelectedStatus(option.value);
                      sendDummyStatus(option.value);
                    }}
                    className={`border rounded-2xl px-4 py-4 font-bold text-sm transition-all disabled:opacity-50 flex flex-col items-center gap-2 ${option.className}`}
                  >
                    <span className="material-symbols-outlined text-[24px]">{option.icon}</span>
                    {sending && selectedStatus === option.value ? 'Mengirim...' : option.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setAutoMode((value) => !value)}
              className={`w-full rounded-2xl px-4 py-4 text-sm font-bold transition-all flex items-center justify-center gap-2 ${autoMode ? 'bg-red-600 text-white' : 'bg-[#0F172A] text-white'}`}
            >
              <span className="material-symbols-outlined text-[18px]">{autoMode ? 'pause_circle' : 'play_circle'}</span>
              {autoMode ? 'Matikan Simulasi Otomatis' : 'Aktifkan Simulasi Otomatis'}
            </button>

            <div className="bg-background rounded-2xl border border-outline-variant/30 p-4 text-xs text-on-surface-variant leading-relaxed">
              <p className="font-bold text-on-surface mb-1">Data yang dikirim:</p>
              <p>Endpoint: <span className="font-mono">/api/dummy/slot-status</span></p>
              <p>Lokasi: <span className="font-mono">{selectedLocationId || '-'}</span></p>
              <p>Slot: <span className="font-mono">{selectedSlotCode || '-'}</span></p>
              <p>Status dipilih: <span className="font-mono">{selectedStatus}</span></p>
            </div>
          </section>

          <section className="bg-surface rounded-3xl border border-outline-variant/30 p-6 shadow-sm min-w-0">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-on-surface">Slot pada {selectedLocation?.name || 'Lokasi'}</h2>
                <p className="text-sm text-on-surface-variant mt-1">Klik salah satu slot untuk memilih target dummy ESP32.</p>
              </div>
              <div className="text-xs font-bold px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30">
                Total {slots.length} slot
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">Memuat data...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                {slots.map((slot) => (
                  <button
                    key={slot.id}
                    onClick={() => handleSlotChange(slot.code)}
                    className={`text-left rounded-2xl border p-4 transition-all hover:scale-[1.02] ${selectedSlotCode === slot.code ? 'ring-2 ring-[#0F172A] border-[#0F172A]' : 'border-outline-variant/30'} bg-background`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-mono text-lg font-extrabold text-on-surface">{slot.code}</p>
                        <p className="text-xs text-on-surface-variant">Zona {slot.zone}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-lg border text-[10px] font-bold uppercase ${statusBadge(slot.status)}`}>
                        {slot.status}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between text-xs text-on-surface-variant">
                      <span>Plat</span>
                      <span className="font-semibold text-on-surface">{slot.plateNumber || '-'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
