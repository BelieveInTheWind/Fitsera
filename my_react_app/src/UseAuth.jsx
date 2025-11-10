import { useEffect, useState } from 'react';

const UseAuth = () => {
  const [currentScreen, setCurrentScreen] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [rentalInitialFilters, setRentalInitialFilters] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    pinCode: ['', '', '', '', '', '']
  });

  const handleLogin = () => {
    setIsAuthenticated(true);
    setCurrentScreen('homePage');
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePinChange = (index, value) => {
    if (value.length <= 1) {
      const newPin = [...formData.pinCode];
      newPin[index] = value;
      setFormData(prev => ({
        ...prev,
        pinCode: newPin
      }));
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      phoneNumber: '',
      pinCode: ['', '', '', '', '', '']
    });
  };

  const navigateToScreen = (screen) => {
    setCurrentScreen(screen);
  };

  const openListing = (listingId) => {
    setSelectedListingId(listingId);
    setCurrentScreen('productDetail');
  };

  const openRentalWithFilters = (filters) => {
    setRentalInitialFilters(filters || {});
    setCurrentScreen('oneTimeRental');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      setIsAuthenticated(true);
      // Optionally fetch user profile here if needed and setUser(...)
      setCurrentScreen((prev) => (prev === 'login' ? 'homePage' : prev));
    }
  }, []);

  return {
    currentScreen,
    showPassword,
    formData,
    isAuthenticated,
    user,
    selectedListingId,
    rentalInitialFilters,
    handleInputChange,
    handlePinChange,
    resetForm,
    navigateToScreen,
    openListing,
    openRentalWithFilters,
    togglePasswordVisibility,
    handleLogin,
    handleLogout: () => {
      localStorage.removeItem('token');
      setIsAuthenticated(false);
      setUser(null);
      setCurrentScreen('login');
    }
  };
};

export default UseAuth;
