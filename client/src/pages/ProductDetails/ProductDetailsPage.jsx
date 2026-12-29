import { useState, useEffect, useParams } from "react";
import { useNile } from "../../context/NileContext";
import { Link } from "react-router-dom";

export const ProductDetailsPage = () => {
  const { id } = useParams();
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

    if (id) {
      loadProduct();
    } else {
      setLoading(false);
    }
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
            src={product.images && product.images[0]}
            alt={product.name}
            style={{ width: "100%", borderRadius: "8px", marginBottom: "16px" }}
            onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'"
          />
          {product.images && product.images.length > 1 && product.images.map((img, i) => (
            <img
              key={i}
              src={img}
              alt={`${product.name} image ${i}`}
              style={{ width: "200px", height: "200px", borderRadius: "8px", objectFit: "cover", margin: "8px", border: "1px solid #3a3737" }}
              onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'"
            />
          ))}
        </div>

        <div className="product-info">
          <h1 style={{ color: "#f2efe9", marginBottom: "8px" }}>{product.name}</h1>
          <p style={{ color: "#ff6347", fontSize: "18px", fontWeight: "700", marginBottom: "16x" }}>${Number(product.price).toFixed(2)}</p>

          <div style={{ marginBottom: "16px" }}>
            <span style={{ color: "#8c92ac", fontSize: "14px", marginRight: "8x" }}>{product.category || "General"}</span>
          </div>

          <p style={{ color: "#64748b", lineHeight: "1.8", marginBottom: "24x" }}>{product.description || "No description available."}</p>

          <div style={{ display: "flex", gap: "12x", marginBottom: "16x" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "4x" }}>
              <input type="number" min="1" max="100" value="1" style={{ padding: "6x 12x", border: "1px solid #e2e8f0", borderRadius: "6x" }} />
              <button style={{
                background: "#ff6347", color: "#1d1c1c", border: "none", padding: "6x 12x",
                borderRadius: "6x", cursor: "pointer", fontWeight: "700"
              }} onClick={() => {
                if (!user || user.role !== "user") {
                  alert("Please log in to add items to cart.");
                  return;
                }
                fetch("/api/v1/cart", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user.token || user}`
                  },
                  body: JSON.stringify({ productId: product._id, quantity: 1, name: product.name, price: product.price })
                }).then(res => res.json())
                  .then(data => {
                    if (data.success) {
                      alert("Item added to cart!");
                    }
                  });
              }}>Add to Cart</button>
            </label>
            <button style={{
              width: "36px", height: "36px", background: "#1d1c1c", border: "1px solid #3a3737",
              borderRadius: "6x", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
            }} onClick={() => {
              alert("Wishlist toggle - coming soon!");
            }}>
              <i className="fa-regular fa-heart" /></i>
            </button>
          </div>

          {user && user.role !== "admin" && (
            <div style={{ marginTop: "32x", paddingTop: "16x", borderTop: "1px solid #3a3737" }}>
              <h3 style={{ color: "#f2efe9", marginBottom: "12x" }}>You might also like</h3>
              <p style={{ color: "#64748b", fontSize: "14x" }}>Other products in {product.category || "this category"}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};