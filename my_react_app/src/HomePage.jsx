import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Truck, Shield, Headphones } from 'lucide-react';

const HomePage = ({ openListing, openRentalWithFilters }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [trending, setTrending] = useState([]);
  const [heroItems, setHeroItems] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const heroImages = [
    { id: 1, image: 'src/images.jpg', alt: 'Woman in patterned dress' },
    { id: 2, image: 'src/images.jpg', alt: 'Woman in black coat' },
    { id: 3, image: 'src/images.jpg', alt: 'Woman in black coat' }
  ];

  const [availableOccasions, setAvailableOccasions] = useState([]);

  const features = [
    { icon: <Truck className="w-8 h-8" />, title: 'Quality Products', description: 'We ensure premium quality in every piece of clothing we offer' },
    { icon: <Shield className="w-8 h-8" />, title: 'Secure Shopping', description: 'Your personal and payment information is always protected' },
    { icon: <Headphones className="w-8 h-8" />, title: '24/7 Support', description: 'Our customer service team is here to help you anytime' }
  ];

  useEffect(() => {
    const load = async () => {
      try {
        const [listingsRes, facetsRes, occasionsRes] = await Promise.all([
          fetch('http://localhost:8080/api/v1/listings'),
          fetch('http://localhost:8080/api/v1/listings/facets'),
          fetch('http://localhost:8080/api/v1/listings/occasions')
        ]);
        if (!listingsRes.ok) throw new Error(`Failed to load listings (${listingsRes.status})`);
        if (!facetsRes.ok) throw new Error(`Failed to load facets (${facetsRes.status})`);
        const listings = await listingsRes.json();
        const facets = await facetsRes.json();
        const mapped = (Array.isArray(listings) ? listings : []).slice(0, 8).map(l => ({
          id: l.id,
          title: l.productTitle,
          imageUrl: l.imageUrl,
          pricePerDay: l.pricePerDay,
          size: l.size,
        }));
        setTrending(mapped);
        setHeroItems(mapped.slice(0, 3));
        setBrands(facets?.brands || []);
        if (occasionsRes.ok) {
          const occ = await occasionsRes.json();
          setAvailableOccasions(Array.isArray(occ) ? occ : []);
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % heroImages.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + heroImages.length) % heroImages.length);

  return (
    <div className="min-h-screen bg-white">
      <section className="relative bg-gradient-to-r from-green-100 to-green-50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute top-10 left-20 w-64 h-64 bg-green-200 rounded-full opacity-30 transform rotate-12"></div>
              <div className="absolute bottom-10 right-20 w-80 h-80 bg-green-300 rounded-full opacity-20 transform -rotate-12"></div>
            </div>
            <div className="relative z-10 flex items-center space-x-8">
              <button onClick={prevSlide} className="p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow">
                <ChevronLeft className="w-6 h-6 text-gray-600" />
              </button>
              <div className="flex space-x-8">
                {(heroItems.length ? heroItems : heroImages).map((item, index) => (
                  <div
                    key={item.id}
                    className={`transition-all duration-500 ${index === currentSlide ? 'opacity-100 scale-100' : 'opacity-70 scale-95'}`}
                  >
                    <div
                      className="relative"
                      onClick={heroItems.length ? (() => openListing && openListing(item.id)) : undefined}
                      style={{ cursor: heroItems.length ? 'pointer' : 'default' }}
                    >
                      <img src={(item.imageUrl || item.image)} alt={item.title || item.alt} className="w-64 h-80 object-cover rounded-2xl shadow-2xl" />
                      {item.title && (
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur px-3 py-1 rounded-md text-sm font-medium text-gray-800">{item.title} • {item.size ? `Size ${item.size} • ` : ''}${item.pricePerDay}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={nextSlide} className="p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow">
                <ChevronRight className="w-6 h-6 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-amber-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">Dress for any moment</h2>
          <div className="flex flex-wrap justify-center gap-4">
            {(availableOccasions.length ? availableOccasions : ['wedding','party','formal','festival','date night','cocktail']).map((name, i) => {
              const color = i % 2 === 0 ? 'bg-green-200' : 'bg-green-300';
              return (
                <button
                  key={name}
                  onClick={() => openRentalWithFilters && openRentalWithFilters({ tag: name })}
                  className={`px-6 py-3 rounded-full text-gray-700 font-medium transition-all hover:scale-105 hover:shadow-md ${color}`}
                >
                  {name.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">Trending Style for this summer</h2>
          {loading ? (
            <div>Loading...</div>
          ) : error ? (
            <div className="text-red-600">{error}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {trending.map((item) => (
                <div key={item.id} className="group cursor-pointer" onClick={() => openListing && openListing(item.id)}>
                  <div className="relative overflow-hidden rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow">
                    <img src={item.imageUrl || 'src/images.jpg'} alt={item.title} className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 white bg-opacity-0 group-hover:bg-opacity-10 transition-all"></div>
                  </div>
                  <div className="mt-4 text-center">
                    <h3 className="text-lg font-semibold text-gray-800">{item.title}</h3>
                    {item.size && <p className="text-sm text-gray-600">Size: {item.size}</p>}
                    <p className="text-green-600 font-bold mt-1">${item.pricePerDay}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-16 bg-amber-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">Choose your favourite brand</h2>
          <div className="relative">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 justify-items-center">
              {brands.map((b, idx) => (
                <div key={idx} onClick={() => openRentalWithFilters && openRentalWithFilters({ brand: b })} className="bg-white rounded-xl shadow p-6 text-center hover:shadow-md transition-shadow w-full max-w-[160px] cursor-pointer">
                  <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold">
                    {b?.charAt(0)?.toUpperCase() || 'B'}
                  </div>
                  <div className="text-gray-800 font-medium">{b}</div>
                </div>
              ))}
            </div>
            <button className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-4 p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow">
              <ChevronLeft className="w-6 h-6 text-gray-600" />
            </button>
            <button className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-4 p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow">
              <ChevronRight className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
