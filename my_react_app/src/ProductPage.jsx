import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Calendar, ArrowLeft, Star } from 'lucide-react';

const ProductPage = ({ listingId, navigateToScreen }) => {
  const [listing, setListing] = useState(null);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [rentalStart, setRentalStart] = useState('');
  const [rentalEnd, setRentalEnd] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    let raw = typeof window !== 'undefined' ? localStorage.getItem('wishlist') : null;
    let wl = [];
    try { wl = raw ? JSON.parse(raw) : []; } catch { wl = []; }
    setWishlisted(wl.includes(listingId));
  }, [listingId]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`http://localhost:8080/api/v1/listings/${listingId}`);
        if (!res.ok) throw new Error(`Failed to load listing (${res.status})`);
        const l = await res.json();
        setListing(l);

        if (l?.productId) {
          const pr = await fetch(`http://localhost:8080/api/v1/products/${l.productId}`);
          if (pr.ok) setProduct(await pr.json());
          // Load product reviews
          try {
            const rr = await fetch(`http://localhost:8080/api/v1/reviews/product/${l.productId}`);
            if (rr.ok) setReviews(await rr.json()); else setReviews([]);
          } catch { setReviews([]); }
        }
        // Load upcoming bookings for this listing
        try {
          const br = await fetch(`http://localhost:8080/api/v1/listings/${listingId}/bookings`);
          if (br.ok) {
            const data = await br.json();
            const today = new Date(); today.setHours(0,0,0,0);
            const upcoming = (Array.isArray(data) ? data : []).filter(b => {
              const [y,m,d] = String(b.endDate||'').split('-').map(Number);
              if (!y) return false; const end = new Date(y, m-1, d); end.setHours(0,0,0,0);
              return end >= today;
            });
            setBookings(upcoming);
          }
        } catch { setBookings([]); }
        // Default date range = today..today+3
        const today = new Date();
        const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const end = new Date(start);
        end.setDate(start.getDate() + 3);
        setRentalStart(start.toISOString().slice(0, 10));
        setRentalEnd(end.toISOString().slice(0, 10));
        setSelectedImageIndex(0);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    if (listingId) load();
  }, [listingId]);

  const days = useMemo(() => {
    if (!rentalStart || !rentalEnd) return 0;
    const s = new Date(rentalStart);
    const e = new Date(rentalEnd);
    const diff = Math.floor((e - s) / (24 * 3600 * 1000)) + 1;
    return Math.max(diff, 0);
  }, [rentalStart, rentalEnd]);

  const total = useMemo(() => {
    if (!listing) return 0;
    return (listing.pricePerDay || 0) * Math.max(days, 0);
  }, [listing, days]);

  const toggleWishlist = () => {
    const wl = new Set(JSON.parse(localStorage.getItem('wishlist') || '[]'));
    if (wl.has(listingId)) wl.delete(listingId); else wl.add(listingId);
    localStorage.setItem('wishlist', JSON.stringify(Array.from(wl)));
    setWishlisted(!wishlisted);
  };

  const addToCart = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please log in to add to cart.');
        return;
      }
      if (!rentalStart || !rentalEnd || days <= 0) {
        alert('Please select a valid rental period.');
        return;
      }
      const body = {
        listingId,
        rentalStart,
        rentalEnd,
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
      if (!res.ok) throw new Error(await res.text());
      try { window.dispatchEvent(new CustomEvent('cart-updated')); } catch {}
      alert('Added to cart');
      if (navigateToScreen) navigateToScreen('cart');
    } catch (e) {
      alert(e.message || 'Failed to add to cart');
    }
  };

  if (!listingId) return <div className="p-6">No listing selected.</div>;
  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const images = product?.images && product.images.length ? product.images : (listing?.imageUrl ? [listing.imageUrl] : ['src/images.jpg']);
  const mainImage = images[Math.min(selectedImageIndex, Math.max(images.length - 1, 0))] || images[0];
  const averageRating = product?.averageRating || listing?.productAverageRating || 0;
  const reviewCount = product?.reviewCount || listing?.productReviewCount || reviews.length || 0;

  return (
    <div className="max-w-6xl mx-auto p-4">
      <button onClick={() => navigateToScreen && navigateToScreen('oneTimeRental')} className="mb-4 inline-flex items-center text-gray-600 hover:text-gray-800">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to listings
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <img src={mainImage} alt={listing.productTitle} className="w-full h-150 object-cover rounded-lg" />
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {images.slice(0, 8).map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative rounded overflow-hidden border ${idx === selectedImageIndex ? 'border-green-600' : 'border-transparent hover:border-gray-300'}`}
                >
                  <img src={img} alt={`thumb-${idx}`} className="h-30 w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">{listing.productTitle}</h1>
          <div className="text-gray-600">Brand: {product?.brand || listing.productBrand || '—'}</div>
          <div className="text-gray-600">Size: {listing.size} • Color: {listing.color}</div>
          <div className="text-green-600 text-2xl font-bold">${listing.pricePerDay} <span className="text-sm text-gray-500 font-normal">per day</span></div>
          <div className="flex items-center gap-2">
            <div className="flex">
              {[1,2,3,4,5].map(i => (
                <Star key={i} className={`w-4 h-4 ${i <= Math.round(averageRating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
              ))}
            </div>
            <span className="text-sm text-gray-600">{Number(averageRating).toFixed(1)} ({reviewCount})</span>
          </div>

          <div className="pt-2">
            <label className="block text-sm text-gray-600 mb-1">Rental period</label>
            <div className="flex items-center space-x-2">
              <input type="date" value={rentalStart} onChange={(e) => setRentalStart(e.target.value)} className="border rounded px-2 py-1" />
              <span>to</span>
              <input type="date" value={rentalEnd} onChange={(e) => setRentalEnd(e.target.value)} className="border rounded px-2 py-1" />
              <span className="text-sm text-gray-600">{days > 0 ? `${days} day(s)` : ''}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <button onClick={addToCart} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">Add to Cart</button>
            <button onClick={toggleWishlist} className={`px-3 py-2 rounded border ${wishlisted ? 'bg-red-50 border-red-300 text-red-600' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
              <Heart className={`inline-block w-4 h-4 mr-1 ${wishlisted ? 'fill-current' : ''}`} />
              {wishlisted ? 'Wishlisted' : 'Wishlist'}
            </button>
          </div>

          {product?.description && (
            <div className="pt-4">
              <div className="font-medium mb-1">Description</div>
              <p className="text-gray-700 leading-relaxed">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-3">Upcoming Booked Dates</h2>
        {bookings.length === 0 ? (
          <div className="text-gray-600">No future bookings. This item is fully available.</div>
        ) : (
          <ul className="space-y-2 max-h-64 overflow-auto">
            {bookings.map((b, idx) => (
              <li key={idx} className="flex items-center justify-between border rounded px-3 py-2 text-sm">
                <span>{b.startDate}</span>
                <span className="text-gray-500">to</span>
                <span>{b.endDate}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-4">Customer Reviews</h2>
        {reviews.length === 0 ? (
          <div className="text-gray-600">No reviews yet.</div>
        ) : (
          <div className="space-y-6">
            {reviews.map(r => (
              <div key={r.id} className="border-b pb-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium">{(r.userName || 'U').charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="font-medium">{r.userName || 'Anonymous'}</div>
                      <div className="flex">
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} className={`w-3 h-3 ${i <= (r.rating || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</span>
                </div>
                {r.comment && <p className="text-gray-700 text-sm">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductPage;
