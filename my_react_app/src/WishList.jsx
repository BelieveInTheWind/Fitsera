import React, { useEffect, useState } from 'react';
import { Heart, X, ShoppingBag } from 'lucide-react';

const Wishlist = ({ navigateToScreen, openListing }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addedCount, setAddedCount] = useState(0);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      let raw = typeof window !== 'undefined' ? localStorage.getItem('wishlist') : null;
      let ids = [];
      try { ids = raw ? JSON.parse(raw) : []; } catch { ids = []; }
      if (!ids.length) {
        setItems([]);
        return;
      }
      const results = await Promise.all(ids.map(async (id) => {
        const res = await fetch(`http://localhost:8080/api/v1/listings/${id}`);
        if (!res.ok) return null;
        const l = await res.json();
        return {
          id: l.id,
          title: l.productTitle,
          brand: l.productBrand,
          size: l.size,
          pricePerDay: l.pricePerDay,
          imageUrl: l.imageUrl,
          listing: l,
        };
      }));
      setItems(results.filter(Boolean));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadWishlist(); }, []);

  const removeFromWishlist = (listingId) => {
    let raw = typeof window !== 'undefined' ? localStorage.getItem('wishlist') : null;
    let arr = [];
    try { arr = raw ? JSON.parse(raw) : []; } catch { arr = []; }
    const setIds = new Set(arr);
    setIds.delete(listingId);
    localStorage.setItem('wishlist', JSON.stringify(Array.from(setIds)));
    setItems(prev => prev.filter(i => i.id !== listingId));
  };

  const addToCart = async (listingId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please log in to add to cart.');
        return;
      }
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const end = new Date(start);
      end.setDate(start.getDate() + 3);
      const body = {
        listingId,
        rentalStart: start.toISOString().slice(0, 10),
        rentalEnd: end.toISOString().slice(0, 10),
        qty: 1,
      };
      const res = await fetch('http://localhost:8080/api/v1/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      setAddedCount(c => c + 1);
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
    } catch (e) {
      alert(e.message || 'Failed to add to cart');
    }
  };

  if (loading) return <div className="p-6">Loading wishlist...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-amber-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-8">My Wishlist</h2>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Your wishlist is empty</p>
            <p className="text-gray-400 text-sm mt-2">Start adding items you love!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div key={item.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                <div className="relative group cursor-pointer" onClick={() => openListing ? openListing(item.id) : (navigateToScreen && navigateToScreen('productDetail'))}>
                  <img src={item.imageUrl || 'src/images.jpg'} alt={item.title} className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-300" />
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFromWishlist(item.id); }}
                    className="absolute top-3 right-3 bg-white rounded-full p-2 shadow-md hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5">
                  <h3 className="font-semibold text-lg text-gray-800 mb-1 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-gray-500 text-sm mb-3">
                    Brand: <span className="font-medium">{item.brand || '—'}</span>{item.size ? <> • Size: <span className="font-medium">{item.size}</span></> : null}
                  </p>
                  <div className="flex items-center space-x-2 mb-4">
                    <span className="text-green-600 font-bold text-xl">${item.pricePerDay}</span>
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => addToCart(item.id)}
                      className="flex-1 bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors font-medium text-sm flex items-center justify-center space-x-2"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </button>
                    <button
                      onClick={() => openListing ? openListing(item.id) : (navigateToScreen && navigateToScreen('productDetail'))}
                      className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors font-medium text-sm"
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {addedCount > 0 && (
          <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 font-medium">
              {addedCount} item{addedCount > 1 ? 's' : ''} added to cart!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
