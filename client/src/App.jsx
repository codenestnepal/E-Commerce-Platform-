import { BrowserRouter as Router, Route, Routes, Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { NileProvider } from "./context/NileContext";
import "./styles/main.css";

// Common layout components
import { MainLayout, AuthLayout } from "./components/layout/MainLayout";
import { Navbar, UserNavbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";

// Auth pages
import { LoginPage } from "./pages/Auth/Login";
import { SignupPage } from "./pages/Auth/Signup";
import { ForgotPasswordPage } from "./pages/Auth/ForgotPassword";
import { ResetPasswordPage } from "./pages/Auth/ResetPassword";

// Customer pages
import { HomePage } from "./pages/Home";
import { ShopPage } from "./pages/Shop";
import { ProductDetailsPage } from "./pages/ProductDetails";
import { CartPage } from "./pages/Cart";
import { CheckoutPage } from "./pages/Checkout";
import { OrdersPage } from "./pages/Orders";
import { WishlistPage } from "./pages/Wishlist";
import { ProfilePage } from "./pages/Profile";

// Admin pages
import { AdminLoginPage } from "./pages/Admin/Login";
import { AdminDashboardPage } from "./pages/Admin/Dashboard";

// Vendor pages
import { VendorLoginPage } from "./pages/Vendor/Login";
import { VendorDashboardPage } from "./pages/Vendor/Dashboard";

function App() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication state on app load
    const token = localStorage.getItem("jwtToken");
    const userRole = localStorage.getItem("userRole");

    if (token && userRole) {
      if (userRole === "admin" || userRole === "Super Admin" || userRole === "Manager") {
        navigate("/admin");
      } else if (userRole === "vendor") {
        navigate("/vendor");
      } else {
        navigate("/");
      }
    }
  }, [navigate]);

  return (
    <Router>
      <NileProvider>
        <MainLayout>
          <Navbar />
          <Routes>
            {/* Auth routes - public access */}
            <Route path="/login" element={<AuthLayout><LoginPage /></AuthLayout />} />
            <Route path="/signup" element={<AuthLayout><SignupPage /></AuthLayout />} />
            <Route path="/forgot-password" element={<AuthLayout><ForgotPasswordPage /></AuthLayout />} />
            <Route path="/reset-password/:token" element={<AuthLayout><ResetPasswordPage /></AuthLayout />} />

            {/* Customer routes */}
            <Route path="/" element={<MainLayout><HomePage /></MainLayout />} />
            <Route path="shop" element={<MainLayout><ShopPage /></MainLayout />} />
            <Route path="product/:id" element={<MainLayout><ProductDetailsPage /></MainLayout />} />
            <Route path="cart" element={<MainLayout><CartPage /></MainLayout />} />
            <Route path="checkout" element={<MainLayout><CheckoutPage /></MainLayout />} />
            <Route path="orders" element={<MainLayout><OrdersPage /></MainLayout />} />
            <Route path="wishlist" element={<MainLayout><WishlistPage /></MainLayout />} />
            <Route path="profile" element={<MainLayout><ProfilePage /></MainLayout />} />

            {/* Admin routes - protected */}
            <Route path="admin" element={<MainLayout><AdminDashboardPage /></MainLayout />} />
            <Route path="admin/login" element={<AuthLayout><AdminLoginPage /></AuthLayout />} />

            {/* Vendor routes - protected */}
            <Route path="vendor" element={<MainLayout><VendorDashboardPage /></MainLayout />} />
            <Route path="vendor/login" element={<AuthLayout><VendorLoginPage /></AuthLayout />} />
          </Routes>
        </MainLayout>
        <Footer />
      </NileProvider>
    </Router>
  );
}

export default App;