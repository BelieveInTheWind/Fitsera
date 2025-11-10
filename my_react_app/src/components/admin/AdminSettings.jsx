import { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext.jsx';
import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';

function AdminSettings() {
  const { admin, updateAdminProfile } = useAdmin();
  const [form, setForm] = useState({ fullName: '', email: '', brandName: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (admin) setForm({ fullName: admin.fullName || '', email: admin.email || '', brandName: admin.brandName || '' });
  }, [admin]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const save = async (e) => {
    e.preventDefault();
    setMessage('');
    setBusy(true);
    const res = await updateAdminProfile({ fullName: form.fullName, email: form.email, brandName: form.brandName });
    setBusy(false);
    if (res.success) setMessage('Profile updated'); else setMessage(res.message || 'Failed to update');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6 max-w-xl">
        <h1 className="text-2xl font-bold mb-4">Settings</h1>
        <form onSubmit={save} className="space-y-4 bg-white p-6 rounded border">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input name="fullName" value={form.fullName} onChange={onChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" name="email" value={form.email} onChange={onChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Brand Name</label>
            <input name="brandName" value={form.brandName} onChange={onChange} className="w-full border rounded px-3 py-2" />
          </div>
          <button disabled={busy} className="bg-teal-600 text-white px-4 py-2 rounded disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
          {message && <div className="text-sm text-gray-700 mt-2">{message}</div>}
        </form>
      </main>
    </div>
  );
}

export default AdminSettings;

