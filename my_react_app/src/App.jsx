import React from 'react';
import Header from './Header';
import Footer from './Footer';

import LoginScreen from './LoginScreen';
import SignUp from './SignUp';
import ForgotPassword from './ForgotPassword';
import PinVerification from './PinVerification';
import NewPassword from './NewPassword';
import PasswordSuccess from './PasswordSuccess';
import UseAuth from './UseAuth';
import HomePage from './HomePage';
import WishList from './WishList';
import HowItWorks from './HowItWork';
import Brand from './Brand';
import Occasion from './Occasion';
import FilterSidebar from './FilterSidebar';
import Cart from './Cart';
import Profile from './Profile';
import ProductPage from './ProductPage';
import Checkout from './Checkout';
import OrderSuccess from './OrderSuccess';

const App = () => {
  const {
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
    handleLogout,
    handleSignUp,
  } = UseAuth();

  const renderScreen = () => {
    const commonProps = {
      formData,
      handleInputChange,
      navigateToScreen,
    };

    switch (currentScreen) {
      case 'login':
        return (
          <LoginScreen
            {...commonProps}
            showPassword={showPassword}
            handleLogin={handleLogin}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'signup':
        return (
          <SignUp
            {...commonProps}
            showPassword={showPassword}
            handleSignUp={handleSignUp}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'forgotPassword':
        return <ForgotPassword {...commonProps} />;
      case 'pinVerification':
        return (
          <PinVerification
            {...commonProps}
            handlePinChange={handlePinChange}
          />
        );
      case 'newPassword':
        return <NewPassword {...commonProps} />;
      case 'passwordSuccess':
        return (
          <PasswordSuccess
            navigateToScreen={navigateToScreen}
            resetForm={resetForm}
          />
        );
      case 'homePage':
        return <HomePage navigateToScreen={navigateToScreen} openListing={openListing} openRentalWithFilters={openRentalWithFilters} />;
      case 'wishList':
        return <WishList navigateToScreen={navigateToScreen} openListing={openListing} />;
      case 'occasions':
        return <Occasion openRentalWithFilters={openRentalWithFilters} />;
      case 'howItWorks':
        return <HowItWorks navigateToScreen={navigateToScreen} />;
      case 'brands':
        return <Brand navigateToScreen={navigateToScreen} openRentalWithFilters={openRentalWithFilters} />;
      case 'oneTimeRental':
        return <FilterSidebar navigateToScreen={navigateToScreen} openListing={openListing} initialFilters={rentalInitialFilters} />;
      case 'productDetail':
        return <ProductPage navigateToScreen={navigateToScreen} listingId={selectedListingId} />;
      case 'profile':
        return <Profile navigateToScreen={navigateToScreen} user={user} />;
      case 'cart':
        return <Cart navigateToScreen={navigateToScreen} />;
      case 'checkout':
        return <Checkout navigateToScreen={navigateToScreen} />;
      case 'orderSuccess':
        return <OrderSuccess navigateToScreen={navigateToScreen} />;
      default:
        return (
          <LoginScreen
            {...commonProps}
            showPassword={showPassword}
            handleLogin={handleLogin}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {!['login', 'signup', 'forgotPassword', 'pinVerification', 'newPassword', 'passwordSuccess'].includes(
        currentScreen
      ) && <Header
        navigateToScreen={navigateToScreen}
        currentScreen={currentScreen}
        isAuthenticated={isAuthenticated}
        user={user}
        handleLogout={handleLogout}
        openRentalWithFilters={openRentalWithFilters}
      />}

      <div className="flex-1 p-4">{renderScreen()}</div>

      {!['login', 'signup', 'forgotPassword', 'pinVerification', 'newPassword', 'passwordSuccess'].includes(
        currentScreen
      ) && <Footer />}
    </div>
  );
};

export default App;
