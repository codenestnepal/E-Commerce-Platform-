import { createContext, useContext, useState, useEffect } from "react";

const NileContext = createContext();

export const NileProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("jwtToken"));
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);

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
  };

  const register = (userData) => {
    setUser({ ...userData, role: "user" });
    setToken(null);
  };

  return (
    <NileContext.Provider value={{ user, token, login, logout, register, cartCount, wishlistCount }}>
      {children}
    </NileContext.Provider>
  );
};

export const useNile = () => useContext(NileContext);