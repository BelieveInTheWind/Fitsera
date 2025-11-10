import React, { useEffect, useState } from 'react';

const Checkout = ({ navigateToScreen }) => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [shipping, setShipping] = useState({ fullName: '', phone: '', address: '', city: '', postalCode: '' });
  const [meName, setMeName] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => {
    const load = async () => {
      try {
        if (!token) throw new Error('Please log in to checkout.');
        const res = await fetch('http://localhost:8080/api/v1/cart', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Failed to load cart (${res.status})`);
        const cartJson = await res.json();
        setCart(cartJson);

        // Load saved addresses
        try {
          const meRes = await fetch('http://localhost:8080/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
          if (meRes.ok) {
            const me = await meRes.json();
            setMeName(me.fullName || '');
            const addrRes = await fetch(`http://localhost:8080/api/v1/users/${me.id}/addresses`);
            if (addrRes.ok) {
              const list = await addrRes.json();
              setAddresses(Array.isArray(list) ? list : []);
            }
          }
        } catch {}
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const fmt = (n) => `$${(n || 0).toFixed(2)}`;

  const placeOrder = async () => {
    if (!cart || !token) return;
    setPlacing(true);
    try {
      const res = await fetch('http://localhost:8080/api/v1/cart/checkout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const order = await res.json();
      try { sessionStorage.setItem('lastOrder', JSON.stringify(order)); } catch {}
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
      navigateToScreen && navigateToScreen('orderSuccess');
    } catch (e) {
      alert(e.message || 'Checkout failed');
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <div className="p-6">Loading checkout...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!cart) return null;

  const items = cart.items || [];
  const subtotal = cart.subtotal || 0;
  const shippingCost = items.length > 0 ? 15.0 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shippingCost + tax;

  return (
    <div className="min-h-screen bg-amber-50">
      <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm border">
          <h1 className="text-2xl font-semibold mb-6">Checkout</h1>

          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Shipping Details</h2>

            {addresses.length > 0 && (
              <div className="mb-4 border rounded p-3 bg-gray-50">
                <div className="font-medium mb-2">Saved Addresses</div>
                <div className="space-y-2 max-h-44 overflow-auto pr-1">
                  {addresses.map(addr => (
                    <label key={addr.id} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="savedAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => {
                          setSelectedAddressId(addr.id);
                          setShipping({
                            fullName: meName || '',
                            phone: addr.phone || '',
                            address: [addr.streetNumber, addr.suburb].filter(Boolean).join(' ')
                              || addr.fullAddress || '',
                            city: addr.city || '',
                            postalCode: addr.postCode || ''
                          });
                        }}
                      />
                      <span className="text-sm text-gray-700">
                        <span className="inline-block bg-white border px-2 py-0.5 rounded mr-2 text-xs">{addr.label}</span>
                        {[addr.streetNumber, addr.suburb, addr.city, addr.postCode].filter(Boolean).join(', ') || addr.fullAddress}
                        {addr.isDefault && <span className="ml-2 text-green-700 text-xs">(Default)</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="border rounded px-3 py-2" placeholder="Full name" value={shipping.fullName} onChange={e => setShipping(s => ({ ...s, fullName: e.target.value }))} />
              <input className="border rounded px-3 py-2" placeholder="Phone" value={shipping.phone} onChange={e => setShipping(s => ({ ...s, phone: e.target.value }))} />
              <input className="border rounded px-3 py-2 md:col-span-2" placeholder="Address" value={shipping.address} onChange={e => setShipping(s => ({ ...s, address: e.target.value }))} />
              <input className="border rounded px-3 py-2" placeholder="City" value={shipping.city} onChange={e => setShipping(s => ({ ...s, city: e.target.value }))} />
              <input className="border rounded px-3 py-2" placeholder="Postal Code" value={shipping.postalCode} onChange={e => setShipping(s => ({ ...s, postalCode: e.target.value }))} />
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-3">Items</h2>
            <div className="space-y-3">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-4 border rounded p-3">
                  <div className="w-16 h-16 bg-amber-100 rounded overflow-hidden flex items-center justify-center">
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt={it.productTitle || it.listingSku || `Listing ${it.listingId}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-amber-200 rounded" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{it.productTitle || it.listingSku || `Listing #${it.listingId}`}</div>
                    <div className="text-sm text-gray-600">{it.days} day(s) x {fmt(it.pricePerDay)} per day</div>
                  </div>
                  <div className="font-semibold">{fmt(it.totalPrice)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border h-fit">
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
          <div className="space-y-2 mb-4">
            <div className="flex justify-between"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{fmt(shippingCost)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>{fmt(tax)}</span></div>
            <hr className="my-2" />
            <div className="flex justify-between font-semibold text-lg"><span>Total</span><span>{fmt(total)}</span></div>
          </div>
          <button
            disabled={items.length === 0 || placing}
            onClick={placeOrder}
            className="w-full bg-green-600 disabled:opacity-50 hover:bg-green-700 text-white font-medium py-3 rounded"
          >
            {placing ? 'Placing...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
