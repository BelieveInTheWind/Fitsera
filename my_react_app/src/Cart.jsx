import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';

const Cart = ({ navigateToScreen }) => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const fetchCart = async () => {
    try {
      if (!token) throw new Error('Please log in to view your cart.');
      const res = await fetch('http://localhost:8080/api/v1/cart', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to load cart (${res.status})`);
      const data = await res.json();
      setCart(data);
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCart(); }, []);

  const updateQuantity = async (itemId, change) => {
    if (!cart) return;
    const current = cart.items.find(i => i.id === itemId);
    if (!current) return;
    const nextQty = Math.max(0, (current.qty || 1) + change);
    if (nextQty === 0) {
      await removeItem(itemId);
      return;
    }
    try {
      const res = await fetch(`http://localhost:8080/api/v1/cart/items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ qty: nextQty }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setCart(data);
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
    } catch (e) {
      alert(e.message || 'Failed to update quantity');
    }
  };

  const removeItem = async (itemId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/v1/cart/items/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setCart(data);
    } catch (e) {
      alert(e.message || 'Failed to remove item');
    }
  };

  const fmt = (n) => `$${(n || 0).toFixed(2)}`;

  if (loading) return <div className="p-6">Loading cart...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!cart) return null;

  const items = cart.items || [];
  const subtotal = cart.subtotal || 0;
  const shipping = items.length > 0 ? 15.0 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  return (
    <div className="min-h-screen bg-amber-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h1 className="text-2xl font-semibold mb-6">Cart</h1>

            <div className="space-y-4">
              {items.length === 0 && (
                <div className="bg-white rounded-lg p-6 text-gray-600">Your cart is empty.</div>
              )}
              {items.map((item) => (
                <div key={item.id} className="bg-white rounded-lg p-4 shadow-sm border">
                  <div className="flex items-center space-x-4">
                    <div className="w-20 h-20 bg-amber-100 rounded-lg overflow-hidden flex items-center justify-center">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.productTitle || item.listingSku || `Listing ${item.listingId}`} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-16 h-16 bg-amber-200 rounded" />
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{item.productTitle || item.listingSku || `Listing #${item.listingId}`}</h3>
                      <p className="text-gray-500 text-sm">
                        {item.days} day(s) x {fmt(item.pricePerDay)} per day
                      </p>
                      <p className="text-green-600 font-semibold mt-1">{fmt(item.totalPrice)}</p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-8 text-center">{item.qty}</span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center hover:bg-red-200 text-red-600"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg p-6 shadow-sm border sticky top-4">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal ({items.length} items)</span>
                  <span>{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span>{fmt(shipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span>{fmt(tax)}</span>
                </div>
                <hr className="my-3" />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span>{fmt(total)}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm">
                  <label htmlFor="promo" className="block text-gray-600 mb-1">Promo Code</label>
                  <input
                    id="promo"
                    type="text"
                    placeholder="Enter code"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <button
                  disabled={items.length === 0}
                  onClick={() => navigateToScreen && navigateToScreen('checkout')}
                  className="w-full bg-green-500 disabled:opacity-50 hover:bg-green-600 text-white font-medium py-3 px-4 rounded-md transition-colors"
                >
                  Go to Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
