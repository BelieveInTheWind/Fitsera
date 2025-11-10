import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminProductListings() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [productMeta, setProductMeta] = useState({ title: '', brand: '' });

  const load = async () => {
    try {
      setBusy(true);
      const res = await fetch(`${API}/api/v1/admin/listings?productId=${id}`, { credentials: 'include' });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setListings(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length > 0) {
        setProductMeta({ title: data[0].productTitle || '', brand: data[0].productBrand || '' });
      }
    } catch (e) {
      setError(e.message || 'Failed to load listings');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">Listings for Product #{id}</h1>
            {(productMeta.title || productMeta.brand) && (
              <p className="text-sm text-gray-600">{productMeta.brand} — {productMeta.title}</p>
            )}
          </div>
          <div className="space-x-2">
            <button onClick={() => navigate(-1)} className="px-3 py-2 border rounded">Back</button>
            <button onClick={load} disabled={busy} className="px-3 py-2 border rounded disabled:opacity-50">Refresh</button>
          </div>
        </div>

        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}

        <div className="bg-white rounded border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">SKU</th>
                <th className="text-left p-3">Size</th>
                <th className="text-left p-3">Color</th>
                <th className="text-left p-3">Price/Day</th>
                <th className="text-left p-3">Deposit</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Condition</th>
              </tr>
            </thead>
            <tbody>
              {listings.map(l => (
                <tr key={l.id} className="border-t">
                  <td className="p-3 font-mono">{l.sku}</td>
                  <td className="p-3">{l.size || '-'}</td>
                  <td className="p-3">{l.color || '-'}</td>
                  <td className="p-3">{l.pricePerDay != null ? `$${l.pricePerDay}` : '-'}</td>
                  <td className="p-3">{l.depositAmount != null ? `$${l.depositAmount}` : '-'}</td>
                  <td className="p-3">{l.status}</td>
                  <td className="p-3">{l.conditionScore != null ? l.conditionScore : '-'}</td>
                </tr>
              ))}
              {listings.length === 0 && (
                <tr><td colSpan={7} className="p-6 text-gray-600">No listings found for this product.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default AdminProductListings;
