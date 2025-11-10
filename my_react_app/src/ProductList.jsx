import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductCard from './ProductCard';

const ProductList = ({ filters = {}, openListing }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingRanges, setBookingRanges] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') params.append(k, v);
        });
        const url = params.toString()
          ? `http://localhost:8080/api/v1/listings/filter?${params.toString()}`
          : 'http://localhost:8080/api/v1/listings';
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to load listings: ${res.status}`);
        const listings = await res.json();
        const data = Array.isArray(listings) ? listings : (listings?.content || []);
        let stored = typeof window !== 'undefined' ? localStorage.getItem('wishlist') : null;
        let wlArr = [];
        try { wlArr = stored ? JSON.parse(stored) : []; } catch { wlArr = []; }
        const wl = new Set(wlArr);
        const mapped = (data || []).map(l => ({
          id: l.id,
          title: l.productTitle,
          brand: l.productBrand,
          price: l.pricePerDay,
          imageUrl: l.imageUrl,
          size: l.size,
          listing: l,
          isInWishlist: wl.has(l.id),
          rating: Math.round((l.productAverageRating || 0) * 1) / 1,
          reviews: l.productReviewCount || 0,
        }));
        setItems(mapped);
      } catch (e) {
        console.error(e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [JSON.stringify(filters)]);

  const openBookingInfo = async (product) => {
    setSelected(product);
    setBookingOpen(true);
    setBookingLoading(true);
    setBookingError(null);
    setBookingRanges([]);
    try {
      const res = await fetch(`http://localhost:8080/api/v1/listings/${product.id}/bookings`);
      if (!res.ok) throw new Error(`Failed to load bookings (${res.status})`);
      const ranges = await res.json();
      setBookingRanges(Array.isArray(ranges) ? ranges : []);
    } catch (e) {
      setBookingError(e.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleAddToCart = async (product) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please log in to add to cart.');
        return;
      }
      const DEFAULT_DAYS = 4; // inclusive days
      const toISO = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0,10);
      const parseISO = (s) => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };

      // Load existing bookings for this listing
      let bookings = [];
      try {
        const bRes = await fetch(`http://localhost:8080/api/v1/listings/${product.id}/bookings`);
        if (bRes.ok) bookings = await bRes.json();
      } catch {}
      bookings = Array.isArray(bookings) ? bookings : [];
      // Normalize and sort bookings
      const intervals = bookings.map(b => ({
        start: parseISO(b.startDate),
        end: parseISO(b.endDate)
      })).sort((a,b) => a.start - b.start);

      const overlaps = (s,e) => intervals.some(iv => !(e < iv.start || s > iv.end));
      // Find next available window of DEFAULT_DAYS starting today
      let candidate = new Date();
      candidate.setHours(0,0,0,0);
      let foundStart = null;
      let guard = 0;
      while (guard < 365) { // search up to a year ahead
        const end = new Date(candidate);
        end.setDate(candidate.getDate() + (DEFAULT_DAYS - 1));
        if (!overlaps(candidate, end)) { foundStart = new Date(candidate); break; }
        // skip to day after the soonest overlapping interval end if overlapping starts before or on candidate
        let jumped = false;
        for (const iv of intervals) {
          if (!(end < iv.start || candidate > iv.end)) {
            const nextDay = new Date(iv.end);
            nextDay.setDate(iv.end.getDate() + 1);
            if (nextDay > candidate) { candidate = nextDay; jumped = true; break; }
          }
        }
        if (!jumped) { candidate.setDate(candidate.getDate() + 1); }
        guard++;
      }
      if (!foundStart) {
        alert('No available date range found in the next year.');
        return;
      }
      const foundEnd = new Date(foundStart);
      foundEnd.setDate(foundStart.getDate() + (DEFAULT_DAYS - 1));

      const body = {
        listingId: product.id,
        rentalStart: toISO(foundStart),
        rentalEnd: toISO(foundEnd),
        qty: 1,
      };

      const res = await fetch('http://localhost:8080/api/v1/cart/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `Add to cart failed (${res.status})`);
      }
      const cart = await res.json();
      console.log('Cart updated:', cart);
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
      alert(`Added to cart for ${body.rentalStart} to ${body.rentalEnd}`);
    } catch (e) {
      console.error(e);
      alert(`Could not add to cart: ${e.message}`);
    }
  };

  const handleAddToWishlist = (product) => {
    const key = 'wishlist';
    let raw = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    let list = [];
    try { list = raw ? JSON.parse(raw) : []; } catch { list = []; }
    const set = new Set(list);
    const had = set.has(product.id);
    if (had) set.delete(product.id); else set.add(product.id);
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
    setItems(prev => prev.map(p => p.id === product.id ? { ...p, isInWishlist: !had } : p));
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onView={() => openBookingInfo(p)}
            onAddToCart={handleAddToCart}
            onAddToWishlist={handleAddToWishlist}
            isInWishlist={p.isInWishlist}
          />
        ))}
      </div>

      {bookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Booking Info</h2>
              <button onClick={() => setBookingOpen(false)} className="text-gray-600 hover:text-gray-800">✕</button>
            </div>
            {selected && (
              <div className="flex items-center gap-4 mb-4">
                <img src={selected.imageUrl || 'src/images.jpg'} alt={selected.title} className="w-16 h-16 rounded object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{selected.title}</div>
                  <div className="text-sm text-gray-600">${selected.price} per day</div>
                </div>
                <button onClick={() => { setBookingOpen(false); if (openListing) { openListing(selected.id); } else { navigate(`/product/${selected.id}`); } }} className="px-3 py-2 border rounded hover:bg-gray-50">View Details</button>
              </div>
            )}
            {bookingLoading ? (
              <div>Loading bookings...</div>
            ) : bookingError ? (
              <div className="text-red-600">{bookingError}</div>
            ) : (
              <div>
                {bookingRanges.length === 0 ? (
                  <div className="text-gray-600">No bookings yet. This item is fully available.</div>
                ) : (
                  <div>
                    <div className="text-sm text-gray-700 mb-2">Already booked for:</div>
                    <ul className="space-y-2 max-h-48 overflow-auto">
                      {bookingRanges.map((r, idx) => (
                        <li key={idx} className="flex justify-between border rounded px-3 py-2 text-sm">
                          <span>{r.startDate}</span>
                          <span className="text-gray-500">to</span>
                          <span>{r.endDate}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ProductList;
