import { createContext, useContext, useState, useEffect } from "react";

const NileContext = createContext();

export const NileProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("jwtToken"));
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [currentDiscount, setCurrentDiscount] = useState(0);
  const [currentCouponCode, setCurrentCouponCode] = useState("");

  // Initialize from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("jwtToken");
    const savedRole = localStorage.getItem("userRole");
    const savedEmail = localStorage.getItem("userEmail");

    if (savedToken) {
      setToken(savedToken);
      if (savedRole === "admin" || savedRole === "Super Admin" || savedRole === "Manager") {
        setUser({ role: "admin", email: savedEmail });
      } else if (savedRole === "vendor") {
        setUser({ role: "vendor" });
      } else {
        setUser({ role: "user", email: savedEmail });
      }
    }

    // Initial count load
    loadCounts();
  }, []);

  // Load cart and wishlist counts from API
  const loadCounts = async () => {
    try {
      const res = await fetch("/api/v1/cart", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCartCount(data.items ? data.items.length : 0);
      }
    } catch (e) {
      setCartCount(0);
    }

    try {
      const res = await fetch("/api/v1/wishlist", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setWishlistCount(data.length || 0);
      }
    } catch (e) {
      setWishlistCount(0);
    }
  };

  const login = (userData, jwtToken) => {
    setToken(jwtToken);
    setUser(userData);
    localStorage.setItem("jwtToken", jwtToken);
    localStorage.setItem("userRole", userData.role);
    localStorage.setItem("userEmail", userData.email || "");
    // Update counts after login
    loadCounts();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("jwtToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userEmail");
    setCartCount(0);
    setWishlistCount(0);
    setCurrentDiscount(0);
    setCurrentCouponCode("");
  };

  const register = (userData) => {
    setUser({ ...userData, role: "user" });
    setToken(null);
  };

  // Validate coupon code via API
  const validateCoupon = async (code) => {
    try {
      const res = await fetch("/api/v1/coupons/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      if (res.ok && data.success && data.coupon) {
        setCurrentDiscount(data.coupon.discount / 100);
        setCurrentCouponCode(data.coupon.code);
        return { success: true, discount: data.coupon.discount, code: data.coupon.code };
      }
      return { success: false, message: (data && data.message) || "Invalid coupon code" };
    } catch (e) {
      return { success: false, message: "Unable to validate coupon" };
    }
  };

  // Simple toast notification system
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    // Auto-dismiss after 3 seconds
    const timer = setTimeout(() => setToast({ show: false, message: "", type }), 3000);
    return () => clearTimeout(timer);
  };

  return (
    <NileContext.Provider value={{ 
      user, 
      token, 
      login, 
      logout, 
      register, 
      cartCount, 
      wishlistCount,
      currentDiscount,
      currentCouponCode,
      loadCounts,
      validateCoupon,
      toast,
      showToast
    }}>
      {children}
    </NileContext.Provider>
  );
};

export const useNile = () => useContext(NileContext);