import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminOrders() {
  const navigate = useNavigate();
  const { isAdminAuthenticated, loading } = useAdmin();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !isAdminAuthenticated) navigate('/admin/login');
  }, [loading, isAdminAuthenticated, navigate]);

  const load = async () => {
    try {
      setBusy(true);
      const res = await fetch(`${API}/api/v1/admin/orders`, { credentials: 'include' });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Failed to load orders');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Orders</h1>
          <button onClick={load} disabled={busy} className="px-3 py-2 border rounded disabled:opacity-50">Refresh</button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
        <div className="bg-white rounded border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">Order #</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Items</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id} className="border-t">
                  <td className="p-3">{o.id}</td>
                  <td className="p-3">{o.status}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-3">
                      {o.items?.map(i => (
                        <div key={i.id} className="flex items-center gap-2 border rounded p-2">
                          {i.imageUrl && <img src={i.imageUrl} alt={i.productTitle} className="w-10 h-10 object-cover rounded" />}
                          <div>
                            <div className="font-medium">{i.productTitle || i.listingSku}</div>
                            <div className="text-gray-600 text-xs">{i.days} days • ${i.price?.toFixed?.(2) ?? i.price}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={3} className="p-6 text-gray-600">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default AdminOrders;
