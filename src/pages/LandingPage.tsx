import { Link } from 'react-router-dom';

const promos = [
  ['Booking Cepat', 'Pesan slot parkir dari rumah, lalu tunjukkan QR masuk ke mitra parkir.', 'qr_code_scanner'],
  ['Harga Real-Time', 'Tarif dihitung setelah kendaraan benar-benar masuk parkiran.', 'timer'],
  ['Mitra Scan QR', 'Petugas mitra cukup scan QR dummy untuk konfirmasi masuk dan keluar.', 'badge'],
  ['Laporan Owner', 'Owner bisa melihat pendapatan dan slot secara terpisah per lokasi.', 'analytics'],
];

const locations = ['Simpang Lima', 'Lawang Sewu', 'Kota Lama', 'Tugu Muda'];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-on-surface antialiased overflow-hidden">
      <header className="sticky top-0 z-50 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[22px]">local_parking</span>
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">ParkSmart</h1>
              <p className="text-[11px] text-on-surface-variant -mt-0.5">Smart Parking Semarang</p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/onboarding" className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-semibold text-on-surface hover:bg-surface-container transition-all">
              Masuk
            </Link>
            <Link to="/onboarding" className="inline-flex px-4 py-2 rounded-xl bg-[#0F172A] text-white text-sm font-semibold shadow-sm hover:bg-black active:scale-[0.98] transition-all">
              Mulai Booking
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative max-w-6xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="absolute top-10 left-0 w-72 h-72 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0F172A]/5 border border-[#0F172A]/10 text-[#0F172A] text-xs font-bold mb-5">
              <span className="material-symbols-outlined text-[16px]">campaign</span>
              Promo demo smart parking kampus
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-on-surface">
              Cari slot parkir, booking, bayar, dan keluar lebih mudah.
            </h2>
            <p className="mt-5 text-base sm:text-lg text-on-surface-variant font-medium leading-relaxed max-w-xl">
              ParkSmart membantu pengguna menemukan slot kosong di Semarang, sementara mitra parkir bisa mengelola QR masuk dan keluar dengan alur dummy yang siap untuk demo.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/onboarding" className="h-14 px-6 rounded-2xl bg-[#0F172A] text-white font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-black active:scale-[0.98] transition-all">
                Coba Sekarang
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </Link>
              <Link to="/home" className="h-14 px-6 rounded-2xl bg-surface border border-outline-variant/40 text-on-surface font-bold flex items-center justify-center gap-2 shadow-sm hover:bg-surface-container active:scale-[0.98] transition-all">
                Lihat Peta Demo
                <span className="material-symbols-outlined text-[20px]">map</span>
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {[
                ['4+', 'Lokasi'],
                ['15m', 'Batas QR Masuk'],
                ['24j', 'Siap demo'],
              ].map(([value, label]) => (
                <div key={label} className="bg-surface border border-outline-variant/30 rounded-2xl p-4 shadow-sm">
                  <p className="text-2xl font-extrabold text-on-surface">{value}</p>
                  <p className="text-xs text-on-surface-variant font-semibold mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10">
            <div className="bg-surface rounded-[32px] shadow-2xl border border-outline-variant/30 p-5 overflow-hidden">
              <div className="h-72 rounded-[24px] bg-gradient-to-br from-[#0F172A] to-[#334155] p-6 text-white relative overflow-hidden">
                <div className="absolute right-[-30px] top-[-30px] w-40 h-40 rounded-full bg-white/10" />
                <div className="absolute left-[-40px] bottom-[-40px] w-52 h-52 rounded-full bg-white/10" />
                <div className="relative z-10 flex justify-between items-start">
                  <div>
                    <p className="text-white/70 text-xs font-bold uppercase tracking-widest">Parkir Terdekat</p>
                    <h3 className="text-2xl font-extrabold mt-2">Parkir Simpang Lima</h3>
                    <p className="text-sm text-white/70 mt-1">8 slot tersedia • Rp5.000/jam</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[30px]">local_parking</span>
                  </div>
                </div>
                <div className="absolute bottom-6 left-6 right-6 grid grid-cols-3 gap-3">
                  {['A02', 'A05', 'B01'].map((slot) => (
                    <div key={slot} className="bg-white/15 border border-white/20 rounded-2xl p-3 text-center backdrop-blur-sm">
                      <p className="font-extrabold text-lg">{slot}</p>
                      <p className="text-[10px] text-white/70 font-semibold">Kosong</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="bg-surface-container/50 rounded-2xl p-4 border border-outline-variant/30">
                  <p className="text-xs text-on-surface-variant font-semibold">QR Masuk</p>
                  <p className="text-lg font-extrabold mt-1">Aktif 15 menit</p>
                </div>
                <div className="bg-surface-container/50 rounded-2xl p-4 border border-outline-variant/30">
                  <p className="text-xs text-on-surface-variant font-semibold">Pembayaran</p>
                  <p className="text-lg font-extrabold mt-1">Midtrans Dummy</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-surface-container/30 border-y border-outline-variant/30">
          <div className="max-w-6xl mx-auto px-6 py-14">
            <div className="max-w-2xl mb-8">
              <h2 className="text-3xl font-extrabold tracking-tight">Fitur utama untuk demo</h2>
              <p className="text-on-surface-variant mt-2 font-medium">Alur dibuat sederhana, tetapi tetap terlihat seperti sistem parkir digital yang nyata.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {promos.map(([title, desc, icon]) => (
                <div key={title} className="bg-surface rounded-3xl p-6 border border-outline-variant/30 shadow-sm hover:shadow-md transition-all">
                  <div className="w-12 h-12 rounded-2xl bg-[#0F172A]/5 text-[#0F172A] flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-[24px]">{icon}</span>
                  </div>
                  <h3 className="text-lg font-extrabold">{title}</h3>
                  <p className="text-sm text-on-surface-variant font-medium leading-relaxed mt-2">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-1">
              <h2 className="text-3xl font-extrabold tracking-tight">Lokasi promosi</h2>
              <p className="text-on-surface-variant mt-2 font-medium">Contoh lokasi parkir yang bisa ditampilkan di halaman user dan laporan owner.</p>
            </div>
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {locations.map((name, index) => (
                <div key={name} className="bg-surface rounded-3xl p-5 border border-outline-variant/30 shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 text-[#10B981] flex items-center justify-center font-extrabold">{index + 1}</div>
                  <div>
                    <h3 className="font-extrabold">Parkir {name}</h3>
                    <p className="text-sm text-on-surface-variant font-medium">Slot, transaksi, dan pendapatan dipisah per lokasi.</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F172A] text-white">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold">ParkSmart Semarang</h2>
            <p className="text-sm text-white/70 mt-1">Landing page promosi + aplikasi demo smart parking.</p>
          </div>
          <Link to="/onboarding" className="inline-flex items-center justify-center px-5 h-12 rounded-2xl bg-white text-[#0F172A] font-bold shadow-sm">
            Masuk ke Aplikasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
