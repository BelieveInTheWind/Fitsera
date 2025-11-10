import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { FaShoppingBag, FaEllipsisV, FaCalendar } from 'react-icons/fa';

const API = (import.meta.env.VITE_DEV_PROXY === 'true') ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

function AdminDashboard() {
  const navigate = useNavigate();
  const { isAdminAuthenticated, admin, loading: adminLoading } = useAdmin();
  const [activeTab, setActiveTab] = useState('MONTHLY');
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bestSellers, setBestSellers] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [stats, setStats] = useState({
    totalRentals: { value: 0, change: 0 },
    activeRentals: { value: 0, change: 0 },
    completedRentals: { value: 0, change: 0 },
    notReturnedRentals: { value: 0, change: 0 }
  });

  // Graph layout helpers to keep plots inside the box
  const plotLeft = 50;
  const plotRight = 550;
  const plotTop = 50;
  const plotBottom = 200;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;
  const pointsCount = salesData.length;
  const maxRevenueForPlot = Math.max(...salesData.map(d => d.amount), 1);
  const xAt = (i) => plotLeft + (pointsCount > 1 ? (i * plotWidth / (pointsCount - 1)) : plotLeft + plotWidth / 2);
  const yAt = (val) => plotBottom - ((val / maxRevenueForPlot) * plotHeight);

  useEffect(() => {
    if (!adminLoading && !isAdminAuthenticated) {
      navigate('/admin/login');
      return;
    }

    // Load regardless of accountId; backend already filters by brand
    if (isAdminAuthenticated) {
      loadDashboardData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminAuthenticated, navigate, activeTab, adminLoading]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch brand-specific orders via admin endpoint
      const response = await fetch(`${API}/api/v1/admin/orders`, { credentials: 'include' });
      const data = await response.json();
      const allOrders = Array.isArray(data) ? data : [];

      // Derive totals from items since backend doesn't expose order total
      const sumOrderTotal = (o) => (o.items || []).reduce((s, it) => s + (it.price || 0), 0);

      // Sort by pseudo date (no createdAt available) - keep original order
      // If createdAt added later, this will naturally improve

      const now = new Date();
      const currentMonthOrders = allOrders; // without createdAt, treat as current
      const previousMonthOrders = []; // unknown without timestamps

      const hasOverdueItems = () => false; // no return tracking available

      const currentRevenue = currentMonthOrders.reduce((sum, o) => sum + sumOrderTotal(o), 0);
      const statusOf = (o) => (o.status || '').toUpperCase();
      const isCompleted = (o) => ['RETURNED','COMPLETED'].includes(statusOf(o));
      const isAwaitingReturn = (o) => ['DELIVERED','AWAITING_RETURN'].includes(statusOf(o));
      const isActive = (o) => ['PENDING','ACCEPTED','DELIVERED','AWAITING_RETURN'].includes(statusOf(o)) && !isCompleted(o);
      const currentActive = currentMonthOrders.filter(isActive).length;
      const currentCompleted = currentMonthOrders.filter(isCompleted).length;
      const currentNotReturned = currentMonthOrders.filter(isAwaitingReturn).length;

      const previousRevenue = 0;
      const previousActive = 0;
      const previousCompleted = 0;
      const previousNotReturned = 0;

      const calculateChange = (current, previous) => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
      };

      setStats({
        totalRentals: { value: currentRevenue, change: parseFloat(calculateChange(currentRevenue, previousRevenue).toFixed(1)) },
        activeRentals: { value: currentActive, change: parseFloat(calculateChange(currentActive, previousActive).toFixed(1)) },
        completedRentals: { value: currentCompleted, change: parseFloat(calculateChange(currentCompleted, previousCompleted).toFixed(1)) },
        notReturnedRentals: { value: currentNotReturned, change: parseFloat(calculateChange(currentNotReturned, previousNotReturned).toFixed(1)) }
      });

      const getStatusColor = (status) => {
        switch ((status || '').toLowerCase()) {
          case 'pending': return 'bg-yellow-100 text-yellow-800';
          case 'accepted': return 'bg-blue-100 text-blue-800';
          case 'delivered':
          case 'awaiting_return': return 'bg-purple-100 text-purple-800';
          case 'returned':
          case 'completed': return 'bg-green-100 text-green-800';
          case 'cancelled': return 'bg-red-100 text-red-800';
          default: return 'bg-gray-100 text-gray-800';
        }
      };

      const recentOrders = allOrders.slice(0, 6).map(order => {
        const firstItem = order.items && order.items.length > 0 ? order.items[0] : null;
        const productName = firstItem ? (firstItem.productTitle || firstItem.listingSku || 'N/A') : 'N/A';
        const amount = sumOrderTotal(order);
        return {
          id: order.id,
          product: productName,
          itemCount: order.items?.length || 0,
          date: (order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'N/A'),
          customer: 'N/A',
          customerEmail: 'N/A',
          customerAvatar: 'N',
          status: order.status || 'N/A',
          statusColor: getStatusColor(order.status),
          amount
        };
      });

      const returnedOrders = allOrders.filter(o => isCompleted(o));
      const notReturnedOrders = allOrders.filter(o => isAwaitingReturn(o));
      const recentReturns = [...returnedOrders, ...notReturnedOrders].slice(0, 6).map(o => {
        const firstItem = o.items && o.items.length > 0 ? o.items[0] : null;
        const productName = firstItem ? (firstItem.productTitle || firstItem.listingSku || 'N/A') : 'N/A';
        return {
          id: o.id,
          product: productName,
          date: (o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'N/A'),
          customer: 'N/A',
          customerAvatar: 'N',
          status: o.status || 'N/A',
          statusColor: getStatusColor(o.status),
          reason: isCompleted(o) ? 'End of rental' : 'Awaiting return'
        };
      });

      setOrders(recentOrders);
      setReturns(recentReturns);

      // Build sales series using available timestamps
      const normalizeDate = (d) => { const nd = new Date(d); nd.setHours(0,0,0,0); return nd; };
      const getOrderDate = (o) => {
        if (o.createdAt) return normalizeDate(o.createdAt);
        const it = (o.items || [])[0];
        if (it?.rentalStart) return normalizeDate(it.rentalStart);
        if (it?.rentalEnd) return normalizeDate(it.rentalEnd);
        return null;
      };
      const getItemSubtotal = (it) => {
        if (it?.subtotal != null) return Number(it.subtotal) || 0;
        const price = Number(it?.price) || 0;
        const days = Number(it?.days) || 1;
        return price * days;
      };
      const getOrderAmount = (o) => (o.items || []).reduce((s, it) => s + getItemSubtotal(it), 0);

      const orderPoints = allOrders
        .map(o => ({ date: getOrderDate(o), amount: getOrderAmount(o) }))
        .filter(p => p.date instanceof Date && !isNaN(p.date));

      const now2 = new Date(); now2.setHours(0,0,0,0);
      const fmtDay = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
      const fmtWeek = (start, end) => `W${Math.ceil(end.getDate()/7)}`;
      const fmtMonth = (m) => new Date(now2.getFullYear(), m, 1).toLocaleDateString('en-US', { month: 'short' });

      let series = [];
      if (activeTab === 'WEEKLY') {
        // Last 7 days
        const buckets = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now2); d.setDate(now2.getDate() - i);
          buckets.push({ key: d.getTime(), label: fmtDay(d), date: d });
        }
        series = buckets.map(b => ({
          day: b.label,
          amount: orderPoints
            .filter(p => p.date.getTime() === b.date.getTime())
            .reduce((s, p) => s + p.amount, 0)
        }));
      } else if (activeTab === 'MONTHLY') {
        // Last 4 full weeks ending today (7-day buckets)
        const buckets = [];
        for (let w = 3; w >= 0; w--) {
          const end = new Date(now2); end.setDate(now2.getDate() - (w * 7));
          const start = new Date(end); start.setDate(end.getDate() - 6);
          buckets.push({ start, end, label: fmtWeek(start, end) });
        }
        series = buckets.map(b => ({
          day: b.label,
          amount: orderPoints
            .filter(p => p.date >= b.start && p.date <= b.end)
            .reduce((s, p) => s + p.amount, 0)
        }));
      } else if (activeTab === 'YEARLY') {
        // Current year by month
        const year = now2.getFullYear();
        const buckets = [];
        for (let m = 0; m < 12; m++) {
          const start = new Date(year, m, 1);
          const end = new Date(year, m + 1, 0); end.setHours(0,0,0,0);
          buckets.push({ start, end, label: fmtMonth(m) });
        }
        series = buckets.map(b => ({
          day: b.label,
          amount: orderPoints
            .filter(p => p.date >= b.start && p.date <= b.end)
            .reduce((s, p) => s + p.amount, 0)
        }));
      }

      setSalesData(series);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentMonthRange = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${formatDate(firstDay)} - ${formatDate(lastDay)}`;
  };

  const getPreviousMonthName = () => {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return previousMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <AdminSidebar />
      <AdminHeader />
      <main className="ml-64 mt-16 p-8">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-sm text-gray-500">Home &gt; Dashboard</p>
          </div>
          <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg border border-gray-200">
            <FaCalendar className="text-gray-500" />
            <span className="text-sm font-semibold">{getCurrentMonthRange()}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-teal-600 p-3 rounded-lg">
                    <FaShoppingBag className="text-white text-xl" />
                  </div>
                  <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
                </div>
                <h3 className="text-sm text-gray-600 mb-2">Total Rentals</h3>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">${stats.totalRentals.value.toLocaleString()}</span>
                  <span className={`text-sm flex items-center ${stats.totalRentals.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {stats.totalRentals.change >= 0 ? '↑' : '↓'} {Math.abs(stats.totalRentals.change)}%
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">Compared to {getPreviousMonthName()}</p>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-teal-600 p-3 rounded-lg">
                    <FaShoppingBag className="text-white text-xl" />
                  </div>
                  <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
                </div>
                <h3 className="text-sm text-gray-600 mb-2">Active Rentals</h3>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">{stats.activeRentals.value}</span>
                  <span className={`text-sm flex items-center ${stats.activeRentals.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {stats.activeRentals.change >= 0 ? '↑' : '↓'} {Math.abs(stats.activeRentals.change)}%
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">Compared to {getPreviousMonthName()}</p>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-teal-600 p-3 rounded-lg">
                    <FaShoppingBag className="text-white text-xl" />
                  </div>
                  <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
                </div>
                <h3 className="text-sm text-gray-600 mb-2">Completed Rentals</h3>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">{stats.completedRentals.value}</span>
                  <span className={`text-sm flex items-center ${stats.completedRentals.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {stats.completedRentals.change >= 0 ? '↑' : '↓'} {Math.abs(stats.completedRentals.change)}%
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">Compared to {getPreviousMonthName()}</p>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-teal-600 p-3 rounded-lg">
                    <FaShoppingBag className="text-white text-xl" />
                  </div>
                  <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
                </div>
                <h3 className="text-sm text-gray-600 mb-2">Not Returned Rentals</h3>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">{stats.notReturnedRentals.value}</span>
                  <span className={`text-sm flex items-center ${stats.notReturnedRentals.change >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                    {stats.notReturnedRentals.change >= 0 ? '↑' : '↓'} {Math.abs(stats.notReturnedRentals.change)}%
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">Compared to {getPreviousMonthName()}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold">Sale Graph</h2>
            <div className="flex space-x-2">
                    <button onClick={() => setActiveTab('WEEKLY')} className={`px-4 py-2 rounded ${activeTab === 'WEEKLY' ? 'bg-gray-200 text-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}>WEEKLY</button>
                    <button onClick={() => setActiveTab('MONTHLY')} className={`px-4 py-2 rounded ${activeTab === 'MONTHLY' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>MONTHLY</button>
                    <button onClick={() => setActiveTab('YEARLY')} className={`px-4 py-2 rounded ${activeTab === 'YEARLY' ? 'bg-gray-200 text-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}>YEARLY</button>
                  </div>
                </div>
                <div className="h-64 relative">
                  {salesData.length > 0 ? (
                    <svg className="w-full h-full" viewBox="0 0 600 250" preserveAspectRatio="none">
                      <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke="#e5e7eb" strokeWidth="1" />
                      <line x1={plotLeft} y1={plotTop + (plotHeight * 2/3)} x2={plotRight} y2={plotTop + (plotHeight * 2/3)} stroke="#e5e7eb" strokeWidth="1" />
                      <line x1={plotLeft} y1={plotTop + (plotHeight * 1/3)} x2={plotRight} y2={plotTop + (plotHeight * 1/3)} stroke="#e5e7eb" strokeWidth="1" />
                      <line x1={plotLeft} y1={plotTop} x2={plotRight} y2={plotTop} stroke="#e5e7eb" strokeWidth="1" />
                      <text x="10" y={plotBottom + 5} fontSize="12" fill="#9ca3af">$0</text>
                      <text x="10" y={plotTop + (plotHeight * 2/3) + 5} fontSize="12" fill="#9ca3af">${Math.round(maxRevenueForPlot * 0.25)}</text>
                      <text x="10" y={plotTop + (plotHeight * 1/3) + 5} fontSize="12" fill="#9ca3af">${Math.round(maxRevenueForPlot * 0.5)}</text>
                      <text x="10" y={plotTop + 5} fontSize="12" fill="#9ca3af">${Math.round(maxRevenueForPlot * 0.75)}</text>
                      <path d={salesData.map((day, i) => { const x = xAt(i); const y = yAt(day.amount); return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`; }).join(' ')} fill="none" stroke="#14b8a6" strokeWidth="3" />
                      {salesData.map((day, i) => { const x = xAt(i); const y = yAt(day.amount); return (<circle key={i} cx={x} cy={y} r="4" fill="#14b8a6" />); })}
                      {salesData.map((day, i) => (
                        <text key={i} x={xAt(i)} y="230" fontSize="12" fill="#9ca3af" textAnchor="middle">{day.day}</text>
                      ))}
                    </svg>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No sales data available</div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold">Best Sellers</h2>
                  <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
                </div>
                <div className="space-y-4">
                  {bestSellers.length > 0 ? (
                    bestSellers.map((item, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <img src={item.image} alt={item.name} className="w-16 h-16 bg-gray-200 rounded object-cover" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-800 text-sm">{item.name}</h3>
                          <p className="text-xs text-gray-500">{item.subPrice}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-800">{item.price}</p>
                          <p className="text-xs text-gray-500">{item.rentals}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400">No best sellers data available</div>
                  )}
                </div>
                <button className="w-full mt-6 bg-black text-white py-3 rounded-lg font-semibold hover:bg-gray-800">REPORT</button>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm mb-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Recent Orders</h2>
                <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Product</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Order ID</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Date</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Customer Name</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length > 0 ? (
                      orders.map((order) => (
                        <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm">{order.product}{order.itemCount > 1 && (<span className="ml-2 text-xs text-gray-500">+{order.itemCount - 1} more</span>)}</td>
                          <td className="py-3 px-4 text-sm">#{order.id}</td>
                          <td className="py-3 px-4 text-sm">{order.date}</td>
                          <td className="py-3 px-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs font-semibold">{order.customerAvatar}</div>
                              <span title={order.customerEmail}>{order.customer}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4"><span className={`text-xs px-2 py-1 rounded ${order.statusColor}`}>● {order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span></td>
                          <td className="py-3 px-4 text-sm font-semibold">${order.amount.toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="6" className="py-8 text-center text-gray-400">No recent orders found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Recent Returns</h2>
                <button className="text-gray-400 hover:text-gray-600"><FaEllipsisV /></button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Product</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Order ID</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Date</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Customer Name</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.length > 0 ? (
                      returns.map((r) => (
                        <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm">{r.product}</td>
                          <td className="py-3 px-4 text-sm">#{r.id}</td>
                          <td className="py-3 px-4 text-sm">{r.date}</td>
                          <td className="py-3 px-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs font-semibold">{r.customerAvatar}</div>
                              <span>{r.customer}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4"><span className={`text-xs px-2 py-1 rounded ${r.statusColor}`}>● {r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
                          <td className="py-3 px-4 text-sm">{r.reason}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="6" className="py-8 text-center text-gray-400">No returns found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;

