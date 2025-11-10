import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';
import { useEffect, useState } from 'react';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminOrdersList() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showItemModal, setShowItemModal] = useState(false);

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
                <th className="text-left p-3">Actions</th>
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
                        <div key={i.id} className="flex items-center gap-2 border rounded p-2 hover:bg-gray-50 cursor-pointer" onClick={() => { setSelectedItem({ ...i, orderId: o.id, orderStatus: o.status }); setShowItemModal(true); }} role="button" title="View booking details">
                          {i.imageUrl && <img src={i.imageUrl} alt={i.productTitle} className="w-10 h-10 object-cover rounded" />}
                          <div>
                            <div className="font-medium">{i.productTitle || i.listingSku}</div>
                            <div className="text-gray-600 text-xs">{i.days} days • ${i.price?.toFixed?.(2) ?? i.price}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 space-x-2">
                    {(() => {
                      const s = (o.status || '').toUpperCase();
                      if (s === 'RETURNED' || s === 'COMPLETED' || s === 'SOLD' || s === 'PURCHASED') {
                        return <span className="inline-block px-2 py-1 text-xs rounded bg-green-100 text-green-700 border border-green-200">Completed</span>;
                      }
                      if (s === 'AWAITING_RETURN') {
                        return (
                          <>
                            <button
                              onClick={async ()=>{
                                try{ setBusy(true); const r=await fetch(`${API}/api/v1/admin/orders/${o.id}/status?status=RETURNED`,{method:'PATCH',credentials:'include'}); if(!r.ok) throw new Error(await r.text()); await load(); }
                                catch(e){ alert(e.message||'Failed to accept return'); }
                                finally{ setBusy(false); }
                              }}
                              className="px-2 py-1 border rounded text-sm text-teal-700 border-teal-600"
                              disabled={busy}
                            >Accept Return</button>
                            <button
                              onClick={async ()=>{
                                try{ setBusy(true); const r=await fetch(`${API}/api/v1/admin/orders/${o.id}/status?status=DELIVERED`,{method:'PATCH',credentials:'include'}); if(!r.ok) throw new Error(await r.text()); await load(); }
                                catch(e){ alert(e.message||'Failed to reject return'); }
                                finally{ setBusy(false); }
                              }}
                              className="px-2 py-1 border rounded text-sm text-red-700 border-red-400"
                              disabled={busy}
                            >Reject Return</button>
                          </>
                        );
                      }
                      if (s === 'DELIVERED') {
                        return <span className="text-xs text-gray-600">Awaiting customer return</span>;
                      }
                      if (s === 'ACCEPTED') {
                        return (
                          <button
                            onClick={async ()=>{
                              try{ setBusy(true); const r=await fetch(`${API}/api/v1/admin/orders/${o.id}/status?status=DELIVERED`,{method:'PATCH',credentials:'include'}); if(!r.ok) throw new Error(await r.text()); await load(); }
                              catch(e){ alert(e.message||'Failed'); }
                              finally{ setBusy(false); }
                            }}
                            className="px-2 py-1 border rounded text-sm"
                            disabled={busy}
                          >Mark Delivered</button>
                        );
                      }
                      // Default for PENDING and unknown -> Accept + Mark Delivered
                      return (
                        <>
                          <button
                            onClick={async ()=>{
                              try{ setBusy(true); const r=await fetch(`${API}/api/v1/admin/orders/${o.id}/status?status=ACCEPTED`,{method:'PATCH',credentials:'include'}); if(!r.ok) throw new Error(await r.text()); await load(); }
                              catch(e){ alert(e.message||'Failed'); }
                              finally{ setBusy(false); }
                            }}
                            className="px-2 py-1 border rounded text-sm"
                            disabled={busy}
                          >Accept</button>
                          <button
                            onClick={async ()=>{
                              try{ setBusy(true); const r=await fetch(`${API}/api/v1/admin/orders/${o.id}/status?status=DELIVERED`,{method:'PATCH',credentials:'include'}); if(!r.ok) throw new Error(await r.text()); await load(); }
                              catch(e){ alert(e.message||'Failed'); }
                              finally{ setBusy(false); }
                            }}
                            className="px-2 py-1 border rounded text-sm"
                            disabled={busy}
                          >Mark Delivered</button>
                        </>
                      );
                    })()}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={3} className="p-6 text-gray-600">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {showItemModal && selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowItemModal(false)} />
            <div className="relative bg-white w-full max-w-lg rounded-lg shadow-xl border p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold">Booking Details</h2>
                <button onClick={() => setShowItemModal(false)} className="px-2 py-1 text-sm border rounded">Close</button>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex gap-2">
                  {selectedItem.imageUrl && (
                    <img src={selectedItem.imageUrl} alt={selectedItem.productTitle} className="w-16 h-16 object-cover rounded border" />
                  )}
                  <div>
                    <div className="font-medium">{selectedItem.productTitle || selectedItem.listingSku || 'Item'}</div>
                    {selectedItem.brand && <div className="text-gray-600">{selectedItem.brand}</div>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-gray-500">Order ID</div>
                    <div>{selectedItem.orderId}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Order Status</div>
                    <div>{selectedItem.orderStatus}</div>
                  </div>
                  {selectedItem.listingId && (
                    <div>
                      <div className="text-gray-500">Listing ID</div>
                      <div>{selectedItem.listingId}</div>
                    </div>
                  )}
                  {selectedItem.listingSku && (
                    <div>
                      <div className="text-gray-500">SKU</div>
                      <div>{selectedItem.listingSku}</div>
                    </div>
                  )}
                  {selectedItem.rentalStart && (
                    <div>
                      <div className="text-gray-500">Start</div>
                      <div>{selectedItem.rentalStart}</div>
                    </div>
                  )}
                  {selectedItem.rentalEnd && (
                    <div>
                      <div className="text-gray-500">End</div>
                      <div>{selectedItem.rentalEnd}</div>
                    </div>
                  )}
                  {selectedItem.days != null && (
                    <div>
                      <div className="text-gray-500">Days</div>
                      <div>{selectedItem.days}</div>
                    </div>
                  )}
                  {selectedItem.qty != null && (
                    <div>
                      <div className="text-gray-500">Quantity</div>
                      <div>{selectedItem.qty}</div>
                    </div>
                  )}
                  {selectedItem.price != null && (
                    <div>
                      <div className="text-gray-500">Price / day</div>
                      <div>${selectedItem.price?.toFixed?.(2) ?? selectedItem.price}</div>
                    </div>
                  )}
                  {selectedItem.subtotal != null && (
                    <div>
                      <div className="text-gray-500">Subtotal</div>
                      <div>${selectedItem.subtotal?.toFixed?.(2) ?? selectedItem.subtotal}</div>
                    </div>
                  )}
                  {selectedItem.status && (
                    <div>
                      <div className="text-gray-500">Item Status</div>
                      <div>{selectedItem.status}</div>
                    </div>
                  )}
                  {selectedItem.returnStatus && (
                    <div>
                      <div className="text-gray-500">Return Status</div>
                      <div>{selectedItem.returnStatus}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminOrdersList;
