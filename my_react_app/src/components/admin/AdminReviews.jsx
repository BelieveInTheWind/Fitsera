import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';
import { useEffect, useState } from 'react';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setBusy(true);
      const res = await fetch(`${API}/api/v1/admin/reviews`, { credentials: 'include' });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Failed to load reviews');
    } finally { setBusy(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Reviews</h1>
          <button onClick={load} disabled={busy} className="px-3 py-2 border rounded disabled:opacity-50">Refresh</button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
        <div className="bg-white rounded border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">Date</th>
                <th className="text-left p-3">Product</th>
                <th className="text-left p-3">Rating</th>
                <th className="text-left p-3">Comment</th>
                <th className="text-left p-3">User</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.id} className="border-t">
                  <td className="p-3">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '-'}</td>
                  <td className="p-3">{r.productTitle || `#${r.productId}`}</td>
                  <td className="p-3">{r.rating} / 5</td>
                  <td className="p-3">{r.comment || '-'}</td>
                  <td className="p-3">{r.userName || '-'}</td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-gray-600">No reviews yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default AdminReviews;
