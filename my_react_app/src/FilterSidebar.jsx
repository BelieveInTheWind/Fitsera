import React, { useEffect, useState } from 'react';
import { Star, Search, ShoppingCart, User, Menu } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import ProductList from './ProductList';

const FilterSidebar = ({ openListing, initialFilters = {} }) => {
  const [selectedColors, setSelectedColors] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [priceRange, setPriceRange] = useState([0, 200]);
  const [selectedBrands, setSelectedBrands] = useState(() => initialFilters.brand ? [initialFilters.brand] : []);
  const [selectedCategories, setSelectedCategories] = useState(() => initialFilters.categoryId ? [initialFilters.categoryId] : []);
  const [selectedOccasion, setSelectedOccasion] = useState(() => initialFilters.tag || '');
  const [availableBrands, setAvailableBrands] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [availableOccasions, setAvailableOccasions] = useState([]);
  const [availableColors, setAvailableColors] = useState([]);

  useEffect(() => {
    const loadFacets = async () => {
      try {
        const res = await fetch('http://localhost:8080/api/v1/listings/facets');
        if (!res.ok) throw new Error('Failed to load facets');
        const data = await res.json();
        setAvailableBrands(data.brands || []);
        setAvailableCategories(data.categories || []);
        setAvailableColors((data.colors || []).map(c => String(c).toLowerCase()));
      } catch (e) {
        console.error('Error loading facets', e);
      }
    };
    loadFacets();
  }, []);

  useEffect(() => {
    const loadOccasions = async () => {
      try {
        const res = await fetch('http://localhost:8080/api/v1/listings/occasions');
        if (res.ok) setAvailableOccasions(await res.json());
      } catch (e) {
        console.error('Error loading occasions', e);
      }
    };
    loadOccasions();
  }, []);

  useEffect(() => {
    if (initialFilters.brand) setSelectedBrands([initialFilters.brand]);
    if (initialFilters.categoryId) setSelectedCategories([initialFilters.categoryId]);
    if (initialFilters.tag) setSelectedOccasion(initialFilters.tag);
    // price range and color/size could also be seeded here if provided
  }, [JSON.stringify(initialFilters)]);

  const products = [
    {
      id: 1,
      name: "Summer's Linen Dress",
      price: 45,
      originalPrice: 65,
      image: "src/images.jpg",
      rating: 4.5,
      colors: ['white']
    },
    {
      id: 2,
      name: "Floral Print Midi Dress",
      price: 52,
      originalPrice: null,
      image: "src/images.jpg",
      rating: 4.2,
      colors: ['green', 'pink']
    },
    {
      id: 3,
      name: "Classic Striped T-shirt",
      price: 28,
      originalPrice: 35,
      image: "src/images.jpg",
      rating: 4.8,
      colors: ['yellow']
    },
    {
      id: 4,
      name: "Bohemian Maxi Dress",
      price: 68,
      originalPrice: null,
      image: "src/images.jpg",
      rating: 4.3,
      colors: ['white']
    },
    {
      id: 5,
      name: "Vintage Denim Jacket",
      price: 89,
      originalPrice: null,
      image: "src/images.jpg",
      rating: 4.6,
      colors: ['blue']
    },
    {
      id: 6,
      name: "Elegant Evening Dress",
      price: 120,
      originalPrice: 150,
      image: "src/images.jpg",
      rating: 4.7,
      colors: ['black']
    }
  ];

  const fallbackColors = ['red','orange','yellow','green','blue','purple','pink','white','black'];
  const colors = availableColors.length === 0 ? fallbackColors : availableColors;

  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const occasions = ['WEDDING','BIRTHDAY','PARTY','DATE NIGHT','COCKTAIL','FORMAL','FESTIVAL','BRIDESMAID'];

  const toggleColor = (color) => {
    setSelectedColors(prev => (prev[0] === color ? [] : [color]));
  };

  const toggleSize = (size) => {
    setSelectedSizes(prev => 
      prev.includes(size) 
        ? prev.filter(s => s !== size)
        : [...prev, size]
    );
  };

  const toggleBrand = (brand) => {
    setSelectedBrands(prev =>
      prev.includes(brand)
        ? prev.filter(b => b !== brand)
        : [...prev, brand]
    );
  };

  const toggleCategory = (id) => {
    setSelectedCategories(prev =>
      prev.includes(id)
        ? prev.filter(c => c !== id)
        : [...prev, id]
    );
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        className={`w-4 h-4 ${i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} 
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gray-50">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          <div className="w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-6">Filters</h2>
              
              <div className="mb-6">
                <h3 className="font-medium mb-3">Category</h3>
                <div className="space-y-2">
                  {availableCategories.map((cat) => (
                    <label key={cat.id} className="flex items-center">
                      <input
                        type="checkbox"
                        className="rounded text-green-600"
                        checked={selectedCategories.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                      />
                      <span className="ml-2 text-sm">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-medium mb-3">Price</h3>
                <div className="space-y-3">
                  <input 
                    type="range" 
                    min="0" 
                    max="200" 
                    value={priceRange[1]} 
                    onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>${priceRange[0]}</span>
                    <span>${priceRange[1]}</span>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-medium mb-3">Color</h3>
                <div className="flex flex-wrap gap-2">
                  {colors.map((value) => {
                    const v = String(value).toLowerCase();
                    const label = v.charAt(0).toUpperCase() + v.slice(1);
                    const selected = selectedColors.includes(v);
                    return (
                      <button
                        key={v}
                        onClick={() => toggleColor(v)}
                        className={`px-3 py-1 rounded-full text-sm border ${selected ? 'bg-green-100 border-green-500 text-green-700' : 'border-gray-300 hover:border-gray-400'}`}
                        title={label}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-medium mb-3">Brand</h3>
                <div className="space-y-2">
                  {availableBrands.map((b) => (
                    <label key={b} className="flex items-center">
                      <input
                        type="checkbox"
                        className="rounded text-green-600"
                        checked={selectedBrands.includes(b)}
                        onChange={() => toggleBrand(b)}
                      />
                      <span className="ml-2 text-sm">{b}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-medium mb-3">Occasion</h3>
                <div className="flex flex-wrap gap-2">
                  {(availableOccasions.length ? availableOccasions : occasions).map((o) => (
                    <button
                      key={o}
                      onClick={() => setSelectedOccasion(prev => prev === o ? '' : o)}
                      className={`px-3 py-1 rounded-full text-sm border ${selectedOccasion === o ? 'bg-green-100 border-green-500 text-green-700' : 'border-gray-300 hover:border-gray-400'}`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-medium mb-3">Size</h3>
                <div className="grid grid-cols-3 gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => toggleSize(size)}
                      className={`px-3 py-2 text-sm border rounded ${
                        selectedSizes.includes(size)
                          ? 'bg-green-100 border-green-500 text-green-700'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1">
            

            <ProductList
              filters={{
                size: selectedSizes[0] || undefined,
                color: selectedColors[0] || undefined,
                brand: selectedBrands[0] || undefined,
                categoryId: selectedCategories[0] || undefined,
                priceMin: priceRange[0],
                priceMax: priceRange[1],
                q: initialFilters.q || undefined,
                tag: selectedOccasion || undefined
              }}
              openListing={openListing}
            />

            <div className="flex justify-center mt-8">
              <nav className="flex space-x-2">
                <button className="px-3 py-2 border rounded hover:bg-gray-50">Previous</button>
                <button className="px-3 py-2 bg-green-600 text-white rounded">1</button>
                <button className="px-3 py-2 border rounded hover:bg-gray-50">2</button>
                <button className="px-3 py-2 border rounded hover:bg-gray-50">3</button>
                <button className="px-3 py-2 border rounded hover:bg-gray-50">Next</button>
              </nav>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default FilterSidebar;
