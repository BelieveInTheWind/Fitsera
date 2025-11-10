import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminCreateProduct() {
  const navigate = useNavigate();
  const { admin, isAdminAuthenticated, loading } = useAdmin();
  const [form, setForm] = useState({
    title: '',
    description: '',
    imagesText: '',
    size: '',
    color: '',
    pricePerDay: '',
    depositAmount: '',
    conditionScore: 8,
    quantity: 1,
  });
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !isAdminAuthenticated) navigate('/admin/login');
  }, [loading, isAdminAuthenticated, navigate]);

  useEffect(() => {
    const loadFacets = async () => {
      try {
        const [cRes, tRes] = await Promise.all([
          fetch(`${API}/api/v1/categories`),
          fetch(`${API}/api/v1/tags`),
        ]);
        if (cRes.ok) setCategories(await cRes.json());
        if (tRes.ok) setTags(await tRes.json());
      } catch {}
    };
    loadFacets();
  }, []);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title) { setError('Title is required'); return; }
    setSubmitting(true);
    try {
      const images = form.imagesText
        ? form.imagesText.split(',').map(s => s.trim()).filter(Boolean)
        : undefined;
      const res = await fetch(`${API}/api/v1/admin/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: form.title,
          description: form.description || undefined,
          images,
          categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
          tagIds: selectedTagIds.length ? selectedTagIds.map(Number) : undefined,
          size: form.size || undefined,
          color: form.color || undefined,
          pricePerDay: form.pricePerDay ? Number(form.pricePerDay) : undefined,
          depositAmount: form.depositAmount ? Number(form.depositAmount) : undefined,
          conditionScore: form.conditionScore ? Number(form.conditionScore) : undefined,
          quantity: form.quantity ? Number(form.quantity) : 1,
        }),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || 'Failed to create product');
      }
      navigate('/admin');
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const slugify = (s) => s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  const addCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      const res = await fetch(`${API}/api/v1/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug: slugify(name) }),
      });
      if (!res.ok) throw new Error(await res.text());
      const created = await res.json();
      setCategories(prev => [...prev, created]);
      setSelectedCategoryId(String(created.id));
      setNewCategoryName('');
    } catch (e) {
      alert(e.message || 'Failed to create category');
    }
  };

  const addTag = async () => {
    const name = newTagName.trim();
    if (!name) return;
    try {
      const res = await fetch(`${API}/api/v1/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug: slugify(name) }),
      });
      if (!res.ok) throw new Error(await res.text());
      const created = await res.json();
      setTags(prev => [...prev, created]);
      setSelectedTagIds(prev => Array.from(new Set([...prev, String(created.id)])));
      setNewTagName('');
    } catch (e) {
      alert(e.message || 'Failed to create tag');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6 max-w-3xl">
        <h1 className="text-2xl font-bold mb-4">Create Product (Brand: {admin?.brandName || '-'})</h1>
        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
        <form onSubmit={submit} className="space-y-4 bg-white p-6 rounded border">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input name="title" value={form.title} onChange={onChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea name="description" value={form.description} onChange={onChange} className="w-full border rounded px-3 py-2" rows={4} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Image URLs (comma-separated)</label>
            <input name="imagesText" value={form.imagesText} onChange={onChange} className="w-full border rounded px-3 py-2" placeholder="https://...jpg, https://...png" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <div className="flex gap-2">
              <select value={selectedCategoryId} onChange={(e)=>setSelectedCategoryId(e.target.value)} className="flex-1 border rounded px-3 py-2">
                <option value="">Select a category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input value={newCategoryName} onChange={(e)=>setNewCategoryName(e.target.value)} placeholder="New category name" className="border rounded px-3 py-2" />
              <button type="button" onClick={addCategory} className="px-3 py-2 border rounded">Add</button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tags</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map(t => {
                const checked = selectedTagIds.includes(String(t.id));
                return (
                  <label key={t.id} className={`px-3 py-1 border rounded-full text-sm cursor-pointer ${checked ? 'bg-teal-50 border-teal-400 text-teal-700' : 'border-gray-300 text-gray-700'}`}>
                    <input type="checkbox" className="mr-2" checked={checked} onChange={(e)=>{
                      setSelectedTagIds(prev => e.target.checked
                        ? [...prev, String(t.id)]
                        : prev.filter(id => id !== String(t.id))
                      );
                    }} />
                    {t.name}
                  </label>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input value={newTagName} onChange={(e)=>setNewTagName(e.target.value)} placeholder="New tag name" className="border rounded px-3 py-2" />
              <button type="button" onClick={addTag} className="px-3 py-2 border rounded">Add Tag</button>
            </div>
          </div>

          <h2 className="text-lg font-semibold mt-4">Listing Defaults</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Size</label>
              <input name="size" value={form.size} onChange={onChange} className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Color</label>
              <input name="color" value={form.color} onChange={onChange} className="w-full border rounded px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Price Per Day</label>
              <input name="pricePerDay" value={form.pricePerDay} onChange={onChange} type="number" step="0.01" className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Deposit Amount</label>
              <input name="depositAmount" value={form.depositAmount} onChange={onChange} type="number" step="0.01" className="w-full border rounded px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Condition Score</label>
              <input name="conditionScore" value={form.conditionScore} onChange={onChange} type="number" min="1" max="10" className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Quantity (Listings to create)</label>
              <input name="quantity" value={form.quantity} onChange={onChange} type="number" min="1" className="w-full border rounded px-3 py-2" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button disabled={submitting} className="bg-teal-600 text-white px-4 py-2 rounded disabled:opacity-50">{submitting ? 'Creating...' : 'Create Product'}</button>
            <button type="button" onClick={()=>navigate('/admin')} className="px-4 py-2 border rounded">Cancel</button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default AdminCreateProduct;
