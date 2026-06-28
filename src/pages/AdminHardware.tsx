import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import { api, HardwareDevice } from '../lib/api';

export default function AdminHardware() {
  const [devices, setDevices] = useState<HardwareDevice[]>([]);
  useEffect(() => { api.hardware().then(setDevices).catch(console.error); }, []);
  const online = devices.filter((d) => d.status === 'Online').length;
  const offline = devices.filter((d) => d.status !== 'Online').length;

  return (
    <div className="bg-background text-on-surface min-h-screen antialiased flex"><AdminSidebar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:ml-80 py-8 mt-16 md:mt-16 space-y-6 pb-24 md:pb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-on-surface">Hardware IoT</h1><p className="text-sm font-medium text-on-surface-variant mt-1">Pantau perangkat ESP32, sensor ultrasonik, kamera, dan gate scanner dari database.</p></div><Link to="/admin/esp32-dummy" className="inline-flex items-center gap-2 bg-[#0F172A] text-white px-4 py-3 rounded-xl text-sm font-semibold shadow-sm hover:bg-black transition-all"><span className="material-symbols-outlined text-[18px]">developer_board</span>Buka ESP32 Dummy</Link></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Total Perangkat</p><h2 className="text-3xl font-bold">{devices.length}</h2></div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Online</p><h2 className="text-3xl font-bold text-[#10B981]">{online}</h2></div>
          <div className="bg-surface rounded-2xl border border-outline-variant/30 p-5"><p className="text-sm text-on-surface-variant">Offline / Maintenance</p><h2 className="text-3xl font-bold text-error">{offline}</h2></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {devices.map((device) => (
            <div key={device.id} className="bg-surface rounded-2xl border border-outline-variant/30 p-5 shadow-sm relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-1.5 h-full ${device.status === 'Online' ? 'bg-[#10B981]' : device.status === 'Maintenance' ? 'bg-[#F59E0B]' : 'bg-error'}`}></div>
              <div className="flex justify-between items-start mb-2.5"><span className="font-bold text-sm text-on-surface">{device.id}</span><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${device.status === 'Online' ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-error/10 text-error'}`}>{device.status}</span></div>
              <div className="text-sm font-bold text-on-surface mb-1">{device.deviceName}</div>
              <div className="text-xs font-medium text-on-surface-variant mb-4">{device.locationName} • {device.type}</div>
              <div className="flex justify-between items-center text-xs font-medium"><div className="flex items-center gap-1.5 text-on-surface-variant"><span className="material-symbols-outlined text-[16px]">battery_full</span><span>{device.battery}%</span></div><div className="flex items-center gap-1.5 text-on-surface-variant"><span className="material-symbols-outlined text-[16px]">network_cell</span><span>{device.signalStrength}%</span></div></div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
