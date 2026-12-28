import { useState, useEffect } from "react";
import { useNile } from "../context/NileContext";
import { NileStore } from "../eComjs";
import { Link } from "react-router-dom";

export const HomePage = () => {
  const { user } = useNile();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeProducts = async () => {
      try {
        const res = await fetch("/api/v1/products");
        const data = await res.json();
        if (data.success && data.products) {
          setProducts(data.products.slice(0, 8)); // Show first 8 products on home
        }
      } catch (e) {
        console.error("Error loading home products:", e);
      } finally {
        setLoading(false);
      }
    };

    loadHomeProducts();
  }, []);

  return (
    <div className="home-page">
      <h1>Welcome to Nile</h1>
      <p>Discover our curated collection of high-quality items</p>

      {loading ? (
        <div>Loading products...</div>
      ) : (
        <div className="home-grid">
          {products.map((prod) => (
            <div key={prod._id || prod.id} className="home-card" onClick={() => window.location.href = `/product/${prod._id || prod.id}`}>
              <img
                src={NileStore.safeImg(prod.images && prod.images[0])}
                alt={prod.name}
                onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'"
              />
              <div className="home-card-info">
                <h3>{prod.name}</h3>
                <p className="home-card-category">{prod.category || "General"}</p>
                <p className="home-card-price">${Number(prod.price).toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {user && user.role && user.role !== "admin" && (
        <div className="home-callout">
          <p>Welcome, {user.FName || user.email || "Customer"}!</p>
          <Link to="/shop" style={{ color: "tomato", fontWeight: "bold" }}>Start Shopping</Link>
        </div>
      )}
    </div>
  );
};