import React from 'react';
import { useParams } from 'react-router-dom';
import ProductDetail from '../ProductDetail.jsx';

const ProductPage = () => {
  const { id } = useParams();
  // ProductDetail expects a product object with at least an id (listing id)
  const product = { id: Number(id) };
  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetail product={product} onAddToCart={()=>{}} onAddToWishlist={()=>{}} isInWishlist={false} onClose={()=>{}} />
    </div>
  );
};

export default ProductPage;

