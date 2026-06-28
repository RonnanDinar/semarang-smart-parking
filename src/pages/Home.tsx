import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import BottomNav from '../components/BottomNav';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { api, ParkingLocation } from '../lib/api';

type UserPosition = {
  lat: number;
  lng: number;
  accuracy?: number;
};

const DEFAULT_LOCATION: ParkingLocation = {
  id: 'simpang-lima',
  partnerId: 'P-001',
  name: 'Parkir Simpang Lima',
  status: 'Tersedia',
  slots: 0,
  totalSlots: 0,
  occupiedSlots: 0,
  distance: 0.8,
  lat: -6.9904,
  lng: 110.4229,
  image: '',
  hourlyRate: 5000,
  rating: 4.8,
  isOpen24h: true,
};

const calculateDistanceKm = (
  userLat: number,
  userLng: number,
  placeLat: number,
  placeLng: number
) => {
  const earthRadius = 6371;
  const dLat = ((placeLat - userLat) * Math.PI) / 180;
  const dLng = ((placeLng - userLng) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((userLat * Math.PI) / 180) *
      Math.cos((placeLat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Number((earthRadius * c).toFixed(2));
};

const updateDistanceByUserLocation = (
  locs: ParkingLocation[],
  userPosition: UserPosition
) => {
  return [...locs]
    .map((loc) => ({
      ...loc,
      distance: calculateDistanceKm(
        userPosition.lat,
        userPosition.lng,
        loc.lat,
        loc.lng
      ),
    }))
    .sort((a, b) => a.distance - b.distance);
};

const createIcon = (loc: ParkingLocation, isSelected: boolean) => {
  const isAvailable = loc.status === 'Tersedia';

  const html = `
    <div class="flex flex-col items-center cursor-pointer transition-transform duration-300 ${
      isSelected ? 'scale-110 z-20' : 'opacity-90'
    }" style="min-width: max-content; transform: translate(-50%, -100%); padding-bottom: 2px;">
      <div class="${
        isAvailable ? 'bg-secondary text-on-secondary' : 'bg-error text-on-error'
      } px-3 py-1 rounded-full text-xs font-bold shadow-lg ${
        isAvailable && isSelected ? 'marker-pulse' : ''
      }">
        ${isAvailable ? `${loc.slots} Slot` : 'Penuh'}
      </div>
      <span class="material-symbols-outlined ${
        isAvailable ? 'text-secondary' : 'text-error'
      } text-4xl drop-shadow-md mt-0.5" style="font-variation-settings: 'FILL' 1">
        location_on
      </span>
      ${
        isSelected
          ? `<span class="text-[10px] font-bold bg-surface px-1.5 py-0.5 rounded shadow whitespace-nowrap text-on-surface mt-0.5 border border-outline-variant/30">${loc.name}</span>`
          : ''
      }
    </div>
  `;

  return L.divIcon({
    className: 'bg-transparent border-none outline-none',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
};

const userLocationIcon = L.divIcon({
  className: 'bg-transparent border-none outline-none',
  html: `
    <div style="transform: translate(-50%, -50%);" class="relative flex items-center justify-center">
      <div class="absolute w-14 h-14 rounded-full bg-blue-500/20 animate-ping"></div>
      <div class="absolute w-9 h-9 rounded-full bg-blue-500/20"></div>
      <div class="w-5 h-5 rounded-full bg-blue-600 border-4 border-white shadow-lg"></div>
    </div>
  `,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

function MapView({
  selectedLocation,
  userPosition,
}: {
  selectedLocation: ParkingLocation;
  userPosition: UserPosition | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (userPosition) {
      map.fitBounds(
        [
          [userPosition.lat, userPosition.lng],
          [selectedLocation.lat, selectedLocation.lng],
        ],
        {
          padding: [80, 80],
          maxZoom: 16,
          animate: true,
        }
      );
    } else {
      map.setView([selectedLocation.lat, selectedLocation.lng], 15, {
        animate: true,
      });
    }
  }, [selectedLocation.id, selectedLocation.lat, selectedLocation.lng, userPosition, map]);

  return null;
}

export default function Home() {
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] =
    useState<ParkingLocation>(DEFAULT_LOCATION);

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<
    { id: number; title: string; message: string }[]
  >([]);

  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterDistance, setFilterDistance] = useState('Semua');
  const [showList, setShowList] = useState(false);

  const [loading, setLoading] = useState(true);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [userPosition, setUserPosition] = useState<UserPosition | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadLocationsRealtime = async (silent = false) => {
      try {
        if (!silent) setLoading(true);

        const locs = await api.locations();
        const nextLocations = userPosition
          ? updateDistanceByUserLocation(locs, userPosition)
          : locs;

        if (!active) return;

        setLocations(nextLocations);
        setSelectedLocation((current) => {
          const stillExists = nextLocations.find((loc) => loc.id === current.id);
          return stillExists || nextLocations[0] || DEFAULT_LOCATION;
        });
        setError('');
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Gagal memuat data parkir.'
        );
      } finally {
        if (active && !silent) setLoading(false);
      }
    };

    loadLocationsRealtime(false);

    const interval = window.setInterval(() => {
      loadLocationsRealtime(true);
    }, 2000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [userPosition]);

  useEffect(() => {
    api.notifications()
      .then(setNotifications)
      .catch(() => {
        // Notifikasi tidak wajib untuk realtime slot.
      });
  }, []);

  const detectUserLocation = () => {
    setError('');

    if (!navigator.geolocation) {
      setError('Browser kamu belum mendukung deteksi lokasi.');
      return;
    }

    setDetectingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const currentPosition: UserPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        setUserPosition(currentPosition);

        const updatedLocations = updateDistanceByUserLocation(
          locations,
          currentPosition
        );

        setLocations(updatedLocations);

        const nearestAvailable =
          updatedLocations.find((loc) => loc.status === 'Tersedia') ||
          updatedLocations[0];

        if (nearestAvailable) {
          setSelectedLocation(nearestAvailable);
        }

        setShowList(false);
        setDetectingLocation(false);
      },
      (geoError) => {
        let message = 'Gagal mendeteksi lokasi.';

        if (geoError.code === geoError.PERMISSION_DENIED) {
          message =
            'Izin lokasi ditolak. Aktifkan izin lokasi di browser agar aplikasi bisa mendeteksi posisi kamu.';
        }

        if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          message =
            'Lokasi tidak tersedia. Pastikan GPS atau lokasi perangkat aktif.';
        }

        if (geoError.code === geoError.TIMEOUT) {
          message = 'Deteksi lokasi terlalu lama. Coba tekan tombol lokasi lagi.';
        }

        setError(message);
        setDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  const filteredLocations = locations.filter((loc) => {
    const matchSearch = loc.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchStatus =
      filterStatus === 'Semua' ? true : loc.status === filterStatus;

    let matchDistance = true;

    if (filterDistance === '<1km') {
      matchDistance = loc.distance < 1;
    }

    if (filterDistance === '<2km') {
      matchDistance = loc.distance < 2;
    }

    return matchSearch && matchStatus && matchDistance;
  });

  return (
    <div className="bg-background text-on-surface antialiased min-h-screen relative pb-20">
      <header className="absolute top-0 w-full z-10 bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
        <div className="flex items-center justify-between px-6 pt-12 pb-4 w-full max-w-md mx-auto relative pointer-events-auto">
          <h1 className="text-xl font-bold text-white tracking-wide drop-shadow-md">
            Smart Parking
          </h1>

          <div className="flex items-center">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white relative active:scale-95 transition-all border border-white/30 shadow-sm"
            >
              <span className="material-symbols-outlined text-[20px]">
                notifications
              </span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border border-surface"></span>
            </button>

            {showNotifications && (
              <div className="absolute top-24 right-6 w-[280px] bg-surface rounded-2xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 border border-outline-variant/30">
                <div className="p-3 border-b border-outline-variant/30 bg-surface-container-lowest flex justify-between items-center">
                  <span className="text-sm font-semibold text-on-surface">
                    Notifikasi
                  </span>
                  <span className="text-[10px] text-primary font-medium">
                    Database
                  </span>
                </div>

                <div className="max-h-[280px] overflow-y-auto">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className="p-3 border-b border-outline-variant/30 hover:bg-surface-container/50 flex gap-3 cursor-pointer transition-colors"
                    >
                      <div className="bg-[#0F172A]/5 text-[#0F172A] w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[16px]">
                          local_parking
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-on-surface mb-0.5">
                          {notif.title}
                        </p>
                        <p className="text-[11px] text-on-surface-variant leading-tight">
                          {notif.message}
                        </p>
                      </div>
                    </div>
                  ))}

                  {notifications.length === 0 && (
                    <div className="p-5 text-center text-xs text-on-surface-variant">
                      Belum ada notifikasi.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {showFilterDrawer && (
        <div className="fixed inset-0 z-[100] flex animate-in fade-in duration-200">
          <div
            className="absolute inset-0 bg-on-surface/30 backdrop-blur-sm"
            onClick={() => setShowFilterDrawer(false)}
          ></div>

          <div className="absolute bottom-0 left-0 right-0 max-w-md mx-auto bg-surface rounded-t-3xl shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-300 pointer-events-auto">
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-12 h-1.5 bg-outline-variant rounded-full"></div>
            </div>

            <div className="px-6 pb-2 pt-2 flex justify-between items-center border-b border-outline-variant/30">
              <h2 className="font-h3 text-h3 font-bold text-on-surface">
                Filter Pencarian
              </h2>

              <button
                onClick={() => setShowFilterDrawer(false)}
                className="material-symbols-outlined text-on-surface-variant p-1 rounded-full hover:bg-surface-container"
              >
                close
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="mb-6">
                <h3 className="font-label-md font-bold text-on-surface mb-3">
                  Status Ketersediaan
                </h3>

                <div className="flex flex-wrap gap-2">
                  {['Semua', 'Tersedia', 'Penuh'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all shadow-sm ${
                        filterStatus === status
                          ? 'bg-primary text-on-primary shadow-primary/20'
                          : 'bg-surface-container-low text-on-surface border border-outline-variant/50 hover:bg-surface-container'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-label-md font-bold text-on-surface mb-3">
                  Jarak
                </h3>

                <div className="flex flex-wrap gap-2">
                  {['Semua', '<1km', '<2km'].map((distance) => (
                    <button
                      key={distance}
                      onClick={() => setFilterDistance(distance)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all shadow-sm ${
                        filterDistance === distance
                          ? 'bg-primary text-on-primary shadow-primary/20'
                          : 'bg-surface-container-low text-on-surface border border-outline-variant/50 hover:bg-surface-container'
                      }`}
                    >
                      {distance}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setShowFilterDrawer(false)}
                className="w-full bg-[#0F172A] text-white py-3.5 rounded-2xl font-semibold text-sm shadow-md"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="relative w-full h-screen overflow-hidden">
        <div className="absolute inset-0 z-0 bg-surface-container-lowest">
          <MapContainer
            center={[selectedLocation.lat, selectedLocation.lng]}
            zoom={14}
            className="h-full w-full"
            zoomControl={false}
            dragging={true}
            scrollWheelZoom={true}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              attribution="&copy; OpenStreetMap"
              subdomains={['a', 'b', 'c', 'd']}
            />

            {userPosition && (
              <Marker
                position={[userPosition.lat, userPosition.lng]}
                icon={userLocationIcon}
              />
            )}

            {filteredLocations.map((loc) => (
              <Marker
                key={loc.id}
                position={[loc.lat, loc.lng]}
                icon={createIcon(loc, selectedLocation.id === loc.id)}
                eventHandlers={{
                  click: () => {
                    setSelectedLocation(loc);
                    setShowList(false);
                  },
                }}
                zIndexOffset={selectedLocation.id === loc.id ? 1000 : 0}
              />
            ))}

            <MapView
              selectedLocation={selectedLocation}
              userPosition={userPosition}
            />
          </MapContainer>
        </div>

        <div className="absolute top-[90px] left-0 right-0 z-30 px-6 flex justify-center pointer-events-none">
          <div className="w-full max-w-md bg-surface shadow-md rounded-2xl flex items-center px-4 py-3 gap-3 border border-outline-variant/30 pointer-events-auto transition-all focus-within:shadow-lg focus-within:border-primary/40 bg-opacity-95 backdrop-blur-md">
            <span className="material-symbols-outlined text-outline text-[22px]">
              search
            </span>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent border-none focus:outline-none text-[15px] font-medium text-on-surface placeholder:text-on-surface-variant/60"
              placeholder="Cari lokasi parkir..."
            />

            {searchQuery && (
              <span
                className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-on-surface transition-colors text-[20px]"
                onClick={() => setSearchQuery('')}
              >
                close
              </span>
            )}

            <div className="h-6 w-px bg-outline-variant/30 mx-1"></div>

            <span
              className={`material-symbols-outlined p-1 transition-colors cursor-pointer text-[22px] ${
                showFilterDrawer
                  ? 'text-primary'
                  : 'text-outline hover:text-on-surface'
              }`}
              onClick={() => setShowFilterDrawer(true)}
            >
              tune
            </span>
          </div>

          {searchQuery && filteredLocations.length > 0 && (
            <div className="absolute top-[60px] w-[#calc(100%-48px)] max-w-md bg-surface shadow-lg rounded-2xl border border-outline-variant/30 overflow-hidden z-40 mt-2 pointer-events-auto">
              {filteredLocations.map((loc) => (
                <div
                  key={loc.id}
                  className="px-4 py-3 hover:bg-surface-container/50 flex items-center justify-between cursor-pointer border-b border-outline-variant/30 last:border-0 transition-colors"
                  onClick={() => {
                    setSelectedLocation(loc);
                    setSearchQuery('');
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-outline text-[20px]">
                      location_on
                    </span>
                    <span className="text-[15px] font-medium text-on-surface">
                      {loc.name}
                    </span>
                  </div>

                  <span className="text-xs text-on-surface-variant">
                    {loc.distance} km
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {!showList && (
          <button
            className="absolute bottom-[240px] right-6 z-30 w-11 h-11 bg-surface shadow-md rounded-full flex items-center justify-center border border-outline-variant/30 hover:bg-surface-container active:scale-95 transition-all text-[#0F172A] pointer-events-auto"
            onClick={detectUserLocation}
            disabled={detectingLocation}
            title="Deteksi lokasi saya"
          >
            <span
              className={`material-symbols-outlined text-[20px] ${
                detectingLocation ? 'animate-spin' : ''
              }`}
            >
              {detectingLocation ? 'progress_activity' : 'my_location'}
            </span>
          </button>
        )}

        {error && (
          <div className="absolute top-40 left-6 right-6 z-40 max-w-md mx-auto bg-error/10 text-error border border-error/20 rounded-2xl p-4 text-sm font-medium">
            {error}
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 z-20 bg-background/30 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-surface rounded-2xl px-4 py-3 shadow text-sm font-semibold">
              Memuat data database...
            </div>
          </div>
        )}

        <div
          className={`absolute left-0 right-0 z-40 px-6 flex flex-col justify-center pointer-events-none transition-all duration-500 ease-in-out ${
            showList
              ? 'bottom-0 translate-y-full opacity-0'
              : 'bottom-[124px] translate-y-0 opacity-100'
          }`}
        >
          <div className="w-full max-w-md mx-auto pointer-events-auto flex flex-col gap-3">
            <Link
              to={`/garage/${selectedLocation.id}`}
              className="w-full bg-surface rounded-[24px] shadow-lg border border-outline-variant/30 flex items-center p-3 gap-3"
            >
              <div className="w-16 h-16 rounded-[16px] overflow-hidden flex-shrink-0 bg-surface-container relative">
                {selectedLocation.image && (
                  <img
                    className="w-full h-full object-cover"
                    src={selectedLocation.image}
                    alt={selectedLocation.name}
                  />
                )}

                {selectedLocation.status === 'Penuh' && (
                  <div className="absolute inset-0 bg-error/20 flex items-center justify-center backdrop-blur-[2px]"></div>
                )}
              </div>

              <div className="flex-1 min-w-0 pr-2">
                <h3 className="text-[15px] text-on-surface font-bold truncate mb-0.5">
                  {selectedLocation.name}
                </h3>

                <p className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5 mb-1.5">
                  <span className="material-symbols-outlined text-[14px]">
                    map
                  </span>
                  {selectedLocation.distance} km
                </p>

                <div
                  className={`text-[11px] font-bold tracking-wide flex items-center ${
                    selectedLocation.status === 'Tersedia'
                      ? 'text-[#10B981]'
                      : 'text-error'
                  }`}
                >
                  {selectedLocation.status === 'Tersedia'
                    ? `${selectedLocation.slots} SLOT TERSEDIA`
                    : 'PENUH'}
                </div>
              </div>

              <div className="flex-shrink-0">
                <button
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    selectedLocation.status === 'Tersedia'
                      ? 'bg-[#0F172A] text-white active:scale-95 shadow-md'
                      : 'bg-surface-container text-on-surface-variant opacity-50 cursor-not-allowed'
                  }`}
                  disabled={selectedLocation.status !== 'Tersedia'}
                  onClick={(e) => {
                    e.preventDefault();

                    if (selectedLocation.status === 'Tersedia') {
                      window.open(
                        `https://www.google.com/maps/dir/?api=1&destination=${selectedLocation.lat},${selectedLocation.lng}`,
                        '_blank'
                      );
                    }
                  }}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    near_me
                  </span>
                </button>
              </div>
            </Link>
          </div>
        </div>

        <div
          className={`absolute left-0 right-0 z-30 transition-all duration-500 ease-in-out flex justify-center pointer-events-none ${
            showList
              ? 'bottom-0 translate-y-full opacity-0'
              : 'bottom-[76px] translate-y-0 opacity-100'
          }`}
        >
          <div
            className="w-full max-w-md bg-surface rounded-t-[24px] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] border-t border-outline-variant/30 h-10 flex items-center justify-center cursor-pointer pointer-events-auto hover:bg-surface-container/50 transition-colors"
            onClick={() => setShowList(true)}
          >
            <div className="w-12 h-1.5 bg-outline-variant/60 rounded-full"></div>
          </div>
        </div>

        <div
          className={`absolute left-0 right-0 z-50 transition-all duration-500 ease-in-out ${
            showList ? 'top-[35%] bottom-0' : 'top-full bottom-0'
          }`}
        >
          {showList && (
            <div
              className="absolute inset-0 -top-[100vh] bg-black/20 backdrop-blur-sm z-[-1]"
              onClick={() => setShowList(false)}
            ></div>
          )}

          <div className="bg-surface relative w-full h-full rounded-t-[32px] shadow-[0_-8px_20px_rgba(0,0,0,0.15)] border-t border-outline-variant/30 flex flex-col">
            <div
              className="flex justify-center p-4 cursor-pointer"
              onClick={() => setShowList(false)}
            >
              <div className="w-12 h-1.5 bg-outline-variant/60 rounded-full"></div>
            </div>

            <div className="px-6 pb-4 flex items-center justify-between border-b border-outline-variant/30 shrink-0">
              <h2 className="text-lg font-bold text-on-surface tracking-tight">
                Daftar Parkir
              </h2>

              <button
                onClick={() => setShowList(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
              {filteredLocations.map((loc) => (
                <Link
                  key={loc.id}
                  to={`/garage/${loc.id}`}
                  className={`w-full bg-surface-container/30 rounded-[20px] border transition-all flex items-center p-3 gap-4 group hover:bg-surface-container/60 ${
                    selectedLocation.id === loc.id
                      ? 'border-primary/50 shadow-md ring-1 ring-primary/20'
                      : 'border-outline-variant/30 shadow-sm'
                  }`}
                  onClick={(e) => {
                    if (selectedLocation.id !== loc.id) {
                      e.preventDefault();
                      setSelectedLocation(loc);
                    }
                  }}
                >
                  <div className="w-20 h-20 rounded-[14px] overflow-hidden flex-shrink-0 bg-surface-container relative">
                    {loc.image && (
                      <img
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        src={loc.image}
                        alt={loc.name}
                      />
                    )}

                    {loc.status === 'Penuh' && (
                      <div className="absolute inset-0 bg-error/20 flex items-center justify-center backdrop-blur-[2px]"></div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 py-1">
                    <h3 className="text-[16px] text-on-surface font-semibold truncate mb-1">
                      {loc.name}
                    </h3>

                    <p className="text-xs text-on-surface-variant flex items-center gap-1.5 mb-2 font-medium">
                      <span className="material-symbols-outlined text-[14px] text-primary">
                        map
                      </span>
                      {loc.distance} km
                    </p>

                    <div
                      className={`text-[11px] font-bold tracking-wide flex items-center ${
                        loc.status === 'Tersedia'
                          ? 'text-[#10B981]'
                          : 'text-error'
                      }`}
                    >
                      {loc.status === 'Tersedia'
                        ? `${loc.slots} SLOT TERSEDIA`
                        : 'PENUH'}
                    </div>
                  </div>

                  <div className="flex-shrink-0 pr-1">
                    <button
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        loc.status === 'Tersedia'
                          ? 'bg-on-surface text-surface group-active:scale-95 shadow-sm'
                          : 'bg-surface-container text-on-surface-variant opacity-50 cursor-not-allowed'
                      }`}
                      disabled={loc.status !== 'Tersedia'}
                      onClick={(e) => {
                        if (selectedLocation.id !== loc.id) {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedLocation(loc);
                        }
                      }}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </Link>
              ))}

              {filteredLocations.length === 0 && (
                <div className="py-10 text-center text-on-surface-variant flex flex-col items-center">
                  <span className="material-symbols-outlined text-4xl mb-2 opacity-50">
                    search_off
                  </span>
                  <p className="text-sm font-medium">
                    Tidak ada lokasi parkir yang sesuai filter.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
