import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import App from './App.jsx'
import { AdminProvider } from './context/AdminContext.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import AdminLogin from './components/admin/AdminLogin.jsx'
import AdminSignup from './components/admin/AdminSignup.jsx'
import AdminCreateProduct from './components/admin/AdminCreateProduct.jsx'
import AdminAllProducts from './components/admin/AdminAllProducts.jsx'
import AdminProductListings from './components/admin/AdminProductListings.jsx'
import AdminOrdersList from './components/admin/AdminOrdersList.jsx'
import AdminReviews from './components/admin/AdminReviews.jsx'
import AdminSettings from './components/admin/AdminSettings.jsx'
import AdminIssueTracker from './components/admin/AdminIssueTracker.jsx'
import HomePage from './HomePage.jsx' /* ok*/
import Cart from './Cart.jsx' /* ok*/
import Header from './Header.jsx' /* ok*/
import Footer from './Footer.jsx' /* ok*/
import FilterSidebar from './FilterSidebar.jsx' /* ok*/
import MyRentals from './MyRental.jsx' /* ok*/
import Occasion from './Occasion.jsx' /* ok*/
import ProductDetail from './ProductDetail.jsx' /* ok*/
import ProductPage from './pages/ProductPage.jsx'
import Profile from './Profile.jsx' /* ok*/
import WishList from './WishList.jsx' /* ok*/
import HowItWorks from './HowItWork.jsx' /* ok*/
import Brand from './Brand.jsx' /* ok*/
import Dashboard from './Dashboard.jsx' /* ok*/
import MyWardrobe from './MyWardrobe.jsx' /* ok*/
import './index.css'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AdminProvider>
        <Routes>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/signup" element={<AdminSignup />} />
          <Route path="/admin/products/new" element={<AdminCreateProduct />} />
          <Route path="/admin/products" element={<AdminAllProducts />} />
          <Route path="/admin/products/:id/listings" element={<AdminProductListings />} />
          <Route path="/admin/orders" element={<AdminOrdersList />} />
          <Route path="/admin/issues" element={<AdminIssueTracker />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/*" element={<App />} />
          <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminProvider>
    </BrowserRouter>
  </StrictMode>,
)
