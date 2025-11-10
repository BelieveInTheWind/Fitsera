import React, { useEffect, useState } from 'react';

const OrderSuccess = ({ navigateToScreen }) => {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('lastOrder');
      setOrder(raw ? JSON.parse(raw) : null);
    } catch {
      setOrder(null);
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-amber-50">
      <div className="bg-white p-8 rounded-lg shadow-md text-center w-full max-w-md">
        <h1 className="text-2xl font-semibold mb-2">Order Placed!</h1>
        <p className="text-gray-600 mb-6">Thank you for your purchase.</p>
        {order && (
          <div className="mb-6 text-sm text-gray-700">
            <div>Order ID: <span className="font-medium">{order.id}</span></div>
            <div>Items: <span className="font-medium">{(order.items || []).length}</span></div>
            <div>Status: <span className="font-medium">{order.status}</span></div>
          </div>
        )}
        <div className="flex gap-3 justify-center">
          <button className="px-4 py-2 bg-green-600 text-white rounded" onClick={() => navigateToScreen && navigateToScreen('homePage')}>Back to Home</button>
          <button className="px-4 py-2 border rounded" onClick={() => navigateToScreen && navigateToScreen('oneTimeRental')}>Continue Shopping</button>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;

