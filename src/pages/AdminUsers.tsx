import { FormEvent, useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { api } from '../lib/api';
import type { User, UserRole } from '../lib/api';

const roleOptions: UserRole[] = ['user', 'admin', 'partner', 'owner'];

function roleLabel(role: string) {
  if (role === 'admin') return 'Admin';
  if (role === 'partner') return 'Mitra';
  if (role === 'owner') return 'Owner';
  return 'User';
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('123456');
  const [role, setRole] = useState<UserRole>('user');
  const [vehiclePlate, setVehiclePlate] = useState('H 1234 RD');

  const loadUsers = () => {
    setLoading(true);
    setError('');

    api
      .users()
      .then(setUsers)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar user.')
      )
      .finally(() => setLoading(false));
  };

  useEffect(loadUsers, []);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPassword('123456');
    setRole('user');
    setVehiclePlate('H 1234 RD');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await api.addUser({ name, email, phone, password, role, vehiclePlate });
      setMessage('User baru berhasil ditambahkan ke database.');
      resetForm();
      loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah user.');
    } finally {
      setSaving(false);
    }
  };

  const updateRole = async (user: User, nextRole: UserRole) => {
    setError('');
    setMessage('');

    try {
      await api.updateUser(user.id, {
        name: user.name,
        phone: user.phone || '',
        vehiclePlate: user.vehiclePlate || 'H 1234 RD',
        role: nextRole,
      });
      setMessage(`Role ${user.name} berhasil diubah menjadi ${roleLabel(nextRole)}.`);
      loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah role user.');
    }
  };

  const deleteUser = async (user: User) => {
    const confirmDelete = window.confirm(`Hapus user ${user.name}?`);
    if (!confirmDelete) return;

    setError('');
    setMessage('');

    try {
      await api.deleteUser(user.id);
      setMessage('User berhasil dihapus.');
      loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus user.');
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface pb-24 md:pb-0">
      <AdminSidebar />

      <main className="pt-24 px-5 md:ml-80 md:px-8 max-w-7xl mx-auto">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.24em] font-bold text-primary mb-2">
            Manajemen User
          </p>
          <h1 className="text-3xl font-black tracking-tight text-on-surface">
            Daftar User
          </h1>
          <p className="text-sm text-on-surface-variant mt-2">
            Tambah akun baru, lihat akun yang sudah terdaftar, dan ubah role pengguna.
          </p>
        </div>

        {message && (
          <div className="mb-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-6">
          <section className="bg-surface rounded-3xl border border-outline-variant/30 shadow-sm p-5 h-fit">
            <h2 className="text-lg font-bold text-on-surface mb-1">Tambah User</h2>
            <p className="text-xs text-on-surface-variant mb-5">
              User yang dibuat di sini langsung masuk ke tabel <b>users</b>.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                  Nama Lengkap
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                  placeholder="Contoh: Ronnan Dinar"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                  placeholder="email@gmail.com"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                  Nomor Handphone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                  placeholder="081234567890"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                    Katasandi
                  </label>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                    placeholder="123456"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                  >
                    {roleOptions.map((item) => (
                      <option key={item} value={item}>{roleLabel(item)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface-variant mb-1.5 block">
                  Plat Nomor
                </label>
                <input
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm focus:outline-none focus:border-[#0F172A]"
                  placeholder="H 1234 RD"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-[#0F172A] text-white py-4 text-sm font-bold shadow-md hover:bg-black active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Tambah User'}
              </button>
            </form>
          </section>

          <section className="bg-surface rounded-3xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-outline-variant/30 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-on-surface">User Terdaftar</h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Total: {users.length} user
                </p>
              </div>
              <button
                onClick={loadUsers}
                className="rounded-xl border border-outline-variant/40 px-3 py-2 text-xs font-semibold hover:bg-surface-container"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                Memuat data user...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-sm">
                  <thead className="bg-surface-container-lowest text-on-surface-variant">
                    <tr>
                      <th className="text-left p-4 font-bold">Nama</th>
                      <th className="text-left p-4 font-bold">Email</th>
                      <th className="text-left p-4 font-bold">No. HP</th>
                      <th className="text-left p-4 font-bold">Role</th>
                      <th className="text-left p-4 font-bold">Plat</th>
                      <th className="text-right p-4 font-bold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id} className="border-t border-outline-variant/30 hover:bg-surface-container/40">
                        <td className="p-4 font-semibold text-on-surface">{user.name}</td>
                        <td className="p-4 text-on-surface-variant">{user.email}</td>
                        <td className="p-4 text-on-surface-variant">{user.phone || '-'}</td>
                        <td className="p-4">
                          <select
                            value={user.role}
                            onChange={(e) => updateRole(user, e.target.value as UserRole)}
                            className="rounded-xl border border-outline-variant/50 bg-surface px-3 py-2 text-xs font-semibold"
                          >
                            {roleOptions.map((item) => (
                              <option key={item} value={item}>{roleLabel(item)}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-4 text-on-surface-variant">{user.vehiclePlate || '-'}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => deleteUser(user)}
                            className="rounded-xl bg-red-50 border border-red-100 text-red-600 px-3 py-2 text-xs font-bold hover:bg-red-100"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}

                    {users.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-on-surface-variant">
                          Belum ada user.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
