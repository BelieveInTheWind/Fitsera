import React, { useEffect, useState } from 'react';

const Profile = () => {
  const [profileData, setProfileData] = useState({ name: '', email: '', mobile: '', avatarUrl: '', bio: '' });
  const [userId, setUserId] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [currentItems, setCurrentItems] = useState([]);
  const [pastItems, setPastItems] = useState([]);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'HOME',
    streetNumber: '',
    suburb: '',
    city: '',
    postCode: '',
    phone: '',
    isDefault: false,
  });

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const fetchProfile = async () => {
    try {
      setLoading(true);
      if (!token) throw new Error('Not logged in');
      const meRes = await fetch('http://localhost:8080/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      if (!meRes.ok) throw new Error('Failed to load profile');
      const me = await meRes.json();
      setUserId(me.id);
      setProfileData({
        name: me.fullName || '',
        email: me.email || '',
        mobile: me.phone || '',
        avatarUrl: me.avatarUrl || '',
        bio: me.bio || ''
      });
      const addrRes = await fetch(`http://localhost:8080/api/v1/users/${me.id}/addresses`);
      if (addrRes.ok) setAddresses(await addrRes.json());

      try {
        const ordersRes = await fetch(`http://localhost:8080/api/v1/orders/${me.id}`);
        if (ordersRes.ok) {
          const orders = await ordersRes.json();
          const active = (orders || [])
            .filter(o => o && o.status && o.status !== 'RETURNED')
            .flatMap(o => (o.items || []).map(it => ({ ...it, orderStatus: o.status, orderId: o.id })));
          setCurrentItems(active);
          const past = (orders || [])
            .filter(o => o && String(o.status).toUpperCase() === 'RETURNED')
            .flatMap(o => (o.items || []).map(it => ({ ...it, orderStatus: o.status, orderId: o.id })));
          setPastItems(past);
        }
      } catch (_) { /* ignore rentals load errors */ }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const saveProfile = async () => {
    try {
      if (!userId) return;
      const body = {
        fullName: profileData.name,
        phone: profileData.mobile,
        avatarUrl: profileData.avatarUrl,
        bio: profileData.bio,
      };
      const res = await fetch(`http://localhost:8080/api/v1/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(await res.text());
      alert('Profile updated');
      // Refresh basic info
      fetchProfile();
    } catch (e) {
      alert(e.message || 'Failed to update profile');
    }
  };

  const addAddress = async () => {
    try {
      if (!userId) return;
      const res = await fetch(`http://localhost:8080/api/v1/users/${userId}/addresses`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newAddress)
      });
      if (!res.ok) throw new Error(await res.text());
      const saved = await res.json();
      setAddresses(prev => [...prev, saved]);
      setAdding(false);
      setNewAddress({ label: 'HOME', streetNumber: '', suburb: '', city: '', postCode: '', phone: '', isDefault: false });
    } catch (e) { alert(e.message || 'Failed to add address'); }
  };

  const cancelBooking = async () => {
    if (!selectedItem) return;
    try {
      if (!token) throw new Error('Not logged in');
      const params = new URLSearchParams({
        listingId: String(selectedItem.listingId || ''),
        start: String(selectedItem.rentalStart || ''),
        end: String(selectedItem.rentalEnd || ''),
      });
      const res = await fetch(`http://localhost:8080/api/v1/bookings?${params.toString()}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      setCurrentItems(prev => prev.filter(it => it.id !== selectedItem.id));
      setShowBooking(false);
      alert('Booking removed');
    } catch (e) {
      alert(e.message || 'Failed to remove booking');
    }
  };

  const returnOrder = async () => {
    try {
      if (!token) throw new Error('Not logged in');
      if (!selectedItem || !selectedItem.orderId) throw new Error('No order selected');
      const res = await fetch(`http://localhost:8080/api/v1/orders/${selectedItem.orderId}/return`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      setCurrentItems(prev => prev.filter(it => it.orderId !== selectedItem.orderId));
      setShowBooking(false);
      alert('Return submitted. Thank you!');
    } catch (e) {
      alert(e.message || 'Failed to submit return');
    }
  };

  const submitReview = async () => {
    try {
      if (!token) throw new Error('Not logged in');
      if (!selectedItem || !selectedItem.orderId || !selectedItem.productId) throw new Error('Missing order/product');
      const res = await fetch(`http://localhost:8080/api/v1/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderId: selectedItem.orderId, productId: selectedItem.productId, rating: Number(review.rating), comment: review.comment })
      });
      if (!res.ok) throw new Error(await res.text());
      alert('Thanks for your review!');
      setShowReview(false);
    } catch (e) {
      alert(e.message || 'Failed to submit review');
    }
  };

  const deleteAddress = async (addrId) => {
    try {
      if (!userId) return;
      const res = await fetch(`http://localhost:8080/api/v1/users/${userId}/addresses/${addrId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      setAddresses(prev => prev.filter(a => a.id !== addrId));
    } catch (e) { alert(e.message || 'Failed to delete address'); }
  };

  if (loading) return <div className="p-6">Loading profile...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="min-h-screen bg-amber-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {currentItems.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Current Rentals</h3>
              <span className="text-sm text-gray-500">{currentItems.length} item(s)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentItems.map((it) => (
                <div key={it.id} className="flex items-center gap-4 border rounded p-3 cursor-pointer hover:shadow-sm" onClick={() => { setSelectedItem(it); setShowBooking(true); }}>
                  <div className="w-16 h-16 bg-amber-100 rounded overflow-hidden flex items-center justify-center">
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt={it.productTitle || it.listingSku || `Listing #${it.listingId}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-amber-200 rounded" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{it.productTitle || it.listingSku || `Listing #${it.listingId}`}</div>
                    <div className="text-xs text-gray-600">{it.days} day(s)</div>
                    {it.orderStatus && (
                      <span className="inline-block mt-1 text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded">{it.orderStatus}</span>
                    )}
                  </div>
                  <div className="font-semibold whitespace-nowrap">${(it.price || 0).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {pastItems.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Past Rentals (Returned)</h3>
              <span className="text-sm text-gray-500">{pastItems.length} item(s)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastItems.map((it) => (
                <div key={it.id} className="flex items-center gap-4 border rounded p-3">
                  <div className="w-16 h-16 bg-amber-100 rounded overflow-hidden flex items-center justify-center">
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt={it.productTitle || it.listingSku || `Listing #${it.listingId}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-amber-200 rounded" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{it.productTitle || it.listingSku || `Listing #${it.listingId}`}</div>
                    <div className="text-xs text-gray-600">{it.days} day(s)</div>
                  </div>
                  <button className="px-3 py-1 text-sm border rounded" onClick={() => { setSelectedItem(it); setShowReview(true); }}>Review</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {showBooking && selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Booking Info</h2>
                <button onClick={() => setShowBooking(false)} className="text-gray-600 hover:text-gray-800">✕</button>
              </div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 bg-amber-100 rounded overflow-hidden flex items-center justify-center">
                  {selectedItem.imageUrl ? (
                    <img src={selectedItem.imageUrl} alt={selectedItem.productTitle || selectedItem.listingSku || `Listing #${selectedItem.listingId}`} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 bg-amber-200 rounded" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{selectedItem.productTitle || selectedItem.listingSku || `Listing #${selectedItem.listingId}`}</div>
                  {selectedItem.orderStatus && (
                    <span className="inline-block mt-1 text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded">{selectedItem.orderStatus}</span>
                  )}
                </div>
                <div className="font-semibold whitespace-nowrap">${(selectedItem.price || 0).toFixed(2)}</div>
              </div>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between"><span>Rental start</span><span>{selectedItem.rentalStart || '-'}</span></div>
                <div className="flex justify-between"><span>Rental end</span><span>{selectedItem.rentalEnd || '-'}</span></div>
                <div className="flex justify-between"><span>Total days</span><span>{selectedItem.days}</span></div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setShowBooking(false)} className="px-4 py-2 border rounded">Close</button>
                {selectedItem?.orderStatus === 'DELIVERED' && (
                  <button onClick={returnOrder} className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700">Return</button>
                )}
              </div>
            </div>
          </div>
        )}

        {showReview && selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Leave a Review</h2>
                <button onClick={() => setShowReview(false)} className="text-gray-600 hover:text-gray-800">×</button>
              </div>
              <div className="mb-3">
                <label className="block text-sm mb-1">Rating</label>
                <select className="border rounded px-3 py-2 w-full" value={review.rating} onChange={e => setReview(r => ({ ...r, rating: e.target.value }))}>
                  {[5,4,3,2,1].map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="mb-3">
                <label className="block text-sm mb-1">Comment (optional)</label>
                <textarea className="border rounded px-3 py-2 w-full" rows={4} value={review.comment} onChange={e => setReview(r => ({ ...r, comment: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowReview(false)} className="px-4 py-2 border rounded">Cancel</button>
                <button onClick={submitReview} className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700">Submit</button>
              </div>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input type="text" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={profileData.email} disabled className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mobile number</label>
                <input type="tel" value={profileData.mobile} onChange={(e) => setProfileData({ ...profileData, mobile: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Avatar URL</label>
                <input type="text" value={profileData.avatarUrl} onChange={(e) => setProfileData({ ...profileData, avatarUrl: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                <textarea value={profileData.bio} onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md" rows="3" />
              </div>
              <div>
                <button onClick={saveProfile} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save Changes</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Addresses</h3>
              <button onClick={() => setAdding(s => !s)} className="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700">{adding ? 'Cancel' : 'Add Address'}</button>
            </div>

            {adding && (
              <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                <input className="border rounded px-2 py-1" placeholder="Label (HOME/WORK)" value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })} />
                <input className="border rounded px-2 py-1" placeholder="Street number" value={newAddress.streetNumber} onChange={(e) => setNewAddress({ ...newAddress, streetNumber: e.target.value })} />
                <input className="border rounded px-2 py-1" placeholder="Suburb" value={newAddress.suburb} onChange={(e) => setNewAddress({ ...newAddress, suburb: e.target.value })} />
                <input className="border rounded px-2 py-1" placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
                <input className="border rounded px-2 py-1" placeholder="Post code" value={newAddress.postCode} onChange={(e) => setNewAddress({ ...newAddress, postCode: e.target.value })} />
                <input className="border rounded px-2 py-1" placeholder="Phone" value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
                <div className="flex items-center space-x-2">
                  <input id="isDefault" type="checkbox" checked={newAddress.isDefault} onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })} />
                  <label htmlFor="isDefault" className="text-sm text-gray-700">Set as default</label>
                </div>
                <div className="md:col-span-2">
                  <button onClick={addAddress} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save Address</button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {addresses.map((address) => (
                <div key={address.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs font-medium mb-2">{address.label}</span>
                      <p className="text-sm text-gray-600">{
                        [address.streetNumber, address.suburb, address.city, address.postCode]
                          .filter(Boolean).join(', ') || address.fullAddress
                      }</p>
                      <p className="text-xs text-gray-500">{
                        [address.ward, address.district, address.province].filter(Boolean).join(', ')
                      }</p>
                      {address.phone && <p className="text-xs text-gray-500">Phone: {address.phone}</p>}
                      {address.isDefault && <span className="inline-block mt-1 text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded">Default</span>}
                    </div>
                    <div className="flex flex-col space-y-2 ml-4">
                      <button onClick={() => deleteAddress(address.id)} className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 transition-colors">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
