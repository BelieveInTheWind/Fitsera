import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';
import { FaPlus } from 'react-icons/fa';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminAllProducts() {
  const navigate = useNavigate();
  const { admin, isAdminAuthenticated, loading } = useAdmin();
  const [page, setPage] = useState({ content: [], totalElements: 0, number: 0, size: 20 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !isAdminAuthenticated) navigate('/admin/login');
  }, [loading, isAdminAuthenticated, navigate]);

  const load = async () => {
    try {
      setBusy(true);
      const res = await fetch(`${API}/api/v1/products?page=0&size=200&sort=id`);
      if (!res.ok) throw new Error('Failed to load products');
      const data = await res.json();
      setPage(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []);

  const brandProducts = useMemo(() => {
    const brand = (admin?.brandName || '').toLowerCase();
    const content = Array.isArray(page?.content) ? page.content : [];
    return content.filter(p => (p.brand || '').toLowerCase() === brand);
  }, [page, admin]);

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">All Products</h1>
          <div className="space-x-2">
            <a href="/admin/products/new" className="inline-flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded">
              <FaPlus />
              Add Product
            </a>
          </div>
        </div>

        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {brandProducts.map(p => (
            <div
              key={p.id}
              className="bg-white rounded border p-4 hover:shadow cursor-pointer"
              onClick={() => navigate(`/admin/products/${p.id}/listings`)}
            >
              {p.images && p.images.length > 0 && (
                <img src={p.images[0]} alt={p.title} className="w-full h-40 object-cover rounded" />
              )}
              <h2 className="mt-3 font-semibold">{p.title}</h2>
              <p className="text-sm text-gray-600">{p.brand}</p>
              <div className="mt-3 text-sm text-teal-700">View listings →</div>
            </div>
          ))}
          {brandProducts.length === 0 && !busy && (
            <div className="text-gray-600">No products for this brand yet.</div>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminAllProducts;
