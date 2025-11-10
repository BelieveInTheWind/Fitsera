import React, { useEffect, useState } from 'react';

const OccasionSelector = ({ openRentalWithFilters }) => {
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('http://localhost:8080/api/v1/listings/occasions');
        if (res.ok) {
          const data = await res.json();
          setOccasions(Array.isArray(data) ? data : []);
        } else {
          // fallback to a basic set if backend unavailable
          setOccasions(['wedding','party','formal','festival']);
        }
      } catch (e) {
        setError(e.message);
        setOccasions(['wedding','party','formal','festival']);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div>
      <div className="bg-cream-50 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Find your perfect dress for any occasion</h2>

          {error && (
            <div className="text-red-600 text-center mb-6">{error}</div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(loading ? [] : occasions).map((name) => (
              <button
                key={name}
                onClick={() => openRentalWithFilters && openRentalWithFilters({ tag: name })}
                className="bg-green-200 hover:bg-green-300 text-green-800 font-medium py-3 px-6 rounded-lg transition-colors"
              >
                {String(name).toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OccasionSelector;
