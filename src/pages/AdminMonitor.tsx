import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { api, ParkingLocation } from '../lib/api';

export default function AdminMonitor() {
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  useEffect(() => { api.locations().then(setLocations).catch(console.error); }, []);
  const total = locations.reduce((s, l) => s + l.totalSlots, 0);
  const empty = locations.reduce((s, l) => s + l.slots, 0);
  const occupied = locations.reduce((s, l) => s + l.occupiedSlots, 0);

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex"><AdminSidebar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:ml-80 py-8 mt-16 md:mt-16 space-y-6 pb-24 md:pb-8">
        <div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Live Map & Monitoring</h1><p className="text-sm font-medium text-on-surface-variant mt-1">Pantau lokasi parkir dari tabel parking_locations dan parking_slots.</p></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Total Slot</p><h2 className="text-3xl font-bold">{total}</h2></div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Slot Kosong</p><h2 className="text-3xl font-bold text-[#10B981]">{empty}</h2></div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Slot Terisi</p><h2 className="text-3xl font-bold text-error">{occupied}</h2></div>
        </div>
        <section className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="p-5 border-b border-outline-variant/30 bg-surface-container-lowest"><h3 className="text-lg font-bold">Status Lokasi Parkir</h3></div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 p-5">
            {locations.map((loc) => (
              <div key={loc.id} className="rounded-2xl border border-outline-variant/30 bg-surface-container/20 overflow-hidden shadow-sm">
                <img src={loc.image} alt={loc.name} className="h-32 w-full object-cover" />
                <div className="p-4"><div className="flex justify-between gap-3 mb-2"><h4 className="font-bold text-on-surface">{loc.name}</h4><span className={`text-[10px] font-bold px-2 py-1 rounded-md ${loc.status === 'Tersedia' ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-error/10 text-error'}`}>{loc.status}</span></div><p className="text-xs text-on-surface-variant mb-3">{loc.address}</p><div className="w-full bg-outline-variant/30 rounded-full h-2"><div className="h-2 rounded-full bg-primary" style={{ width: `${loc.totalSlots ? (loc.occupiedSlots / loc.totalSlots) * 100 : 0}%` }} /></div><div className="mt-2 text-xs font-semibold text-on-surface-variant">{loc.slots} kosong dari {loc.totalSlots} slot</div></div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
