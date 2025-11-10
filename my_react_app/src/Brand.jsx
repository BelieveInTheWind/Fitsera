import React, { useEffect, useState } from 'react';

const BrandShowcase = ({ openRentalWithFilters }) => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('http://localhost:8080/api/v1/listings/facets');
        if (!res.ok) throw new Error(`Failed to load brands (${res.status})`);
        const data = await res.json();
        setBrands(data?.brands || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="py-16">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-3">Explore your favourite brand</h2>
        <p className="text-center text-gray-600 mb-10">Brands available right now</p>

        {loading ? (
          <div className="text-center">Loading...</div>
        ) : error ? (
          <div className="text-center text-red-600">{error}</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 justify-items-center">
            {brands.map((b, idx) => (
              <div
                key={idx}
                onClick={() => openRentalWithFilters && openRentalWithFilters({ brand: b })}
                className="bg-white rounded-xl shadow p-6 text-center hover:shadow-md transition-shadow w-full max-w-[160px] cursor-pointer"
              >
                <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold">
                  {b?.charAt(0)?.toUpperCase() || 'B'}
                </div>
                <div className="text-gray-800 font-medium">{b}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrandShowcase;
