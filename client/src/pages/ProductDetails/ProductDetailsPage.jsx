import { useState, useEffect, useParams } from "react";
import { useNile } from "../context/NileContext";
import { NileStore } from "../eComjs";
import { Link } from "react-router-dom";

export const ProductDetailsPage = () => {
  const { id, name, price } = useParams();
  const { user } = useNile();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const res = await fetch(`/api/v1/products/${id}`);
        const data = await res.json();
        if (data.success && data.product) {
          setProduct(data.product);
        }
      } catch (e) {
        console.error("Error loading product:", e);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  if (loading || !product) {
    return (
      <div className="product-details-loading">
        <h2>Product Details</h2>
        <p>Loading product information...</p>
        <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ margin: "20px" }} />
      </div>
    );
  }

  return (
    <div className="product-details-page">
      <Navbar />

      <section className="product-details-section">
        <div className="product-gallery">
          <img
            src={NileStore.safeImg(product.images && product.images[0])}
            alt={product.name}
            onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'"
            style={{ width: "100%", borderRadius: "8px", marginBottom: "16px" }}
          />
          {product.images && product.images.length > 0 && product.images.map((img, i) => (
            <img
              key={i}
              src={NileStore.safeImg(img)}
              alt={`${product.name} image ${i}`}
              style={{ width: "200px", height: "200px", borderRadius: "8px", objectFit: "cover", margin: "8px", border: "1px solid #3a3737" }}
              onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'"
            />
          ))}
        </div>

        <div className="product-info">
          <h1 style={{ color: "#f2efe9", marginBottom: "8px" }}>{NileStore.esc(product.name)}</h1>
          <p style={{ color: "#ff6347", fontSize: "18px", fontWeight: "700", marginBottom: "16px" }}>${Number(product.price).toFixed(2)}</p>

          <div style={{ marginBottom: "16px" }}>
            <span style={{ color: "#8c92ac", fontSize: "14px", marginRight: "8px" }}>{NileStore.esc(product.category || "General")}</span>
          </div>

          <p style={{ color: "#64748b", lineHeight: "1.8", marginBottom: "24px" }}>{NileStore.esc(product.description || "No description available.")}</p>

          <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input type="number" min="1" max="100" value="1" style={{ padding: "6px 12px", border: "1px solid #e2e8f0", borderRadius: "6px" }} />
              <button style={{
                background: "#ff6347", color: "#1d1c1c", border: "none", padding: "6px 12px",
                borderRadius: "6px", cursor: "pointer", fontWeight: "700"
              }} onClick={() => NileStore.addToCart(product)}>Add to Cart</button>
            </label>
            <button style={{
              width: "36px", height: "36px", background: "#1d1c1c", border: "1px solid #3a3737",
              borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
            }} onClick={() => {
              const isSaved = NileStore.toggleWishlist(product);
              e.target?.parentElement?.previousElementSibling?.classList.toggle("active", isSaved);
              e.target?.parentElement?.previousElementSibling?.innerHTML = `<i className="fa-${isSaved ? 'solid' : 'regular'} fa-heart" />`;
            }}>
              <i className="fa-regular fa-heart" /></i>
            </button>
          </div>

          {user && user.role !== "admin" && (
            <div style={{ marginTop: "32px", paddingTop: "16px", borderTop: "1px solid #3a3737" }}>
              <h3 style={{ color: "#f2efe9", marginBottom: "12px" }}>You might also like</h3>
              <p style={{ color: "#64748b", fontSize: "14px" }}>Other products in {NileStore.esc(product.category || "this category")}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};