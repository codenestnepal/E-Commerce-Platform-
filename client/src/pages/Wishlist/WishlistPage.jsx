import { useState, useEffect } from "react";
import { useNile } from "../context/NileContext";
import { NileStore } from "../eComjs";
import { Link } from "react-router-dom";

export const WishlistPage = () => {
  const { user } = useNile();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWishlist = async () => {
      try {
        const res = await fetch("/api/v1/wishlist", {
          headers: { Authorization: `Bearer ${user ? user._id || user.id : ""}` }
        });
        const data = await res.json();
        if (data.success && data.length !== undefined) {
          setWishlist(data);
        }
      } catch (e) {
        console.error("Error loading wishlist:", e);
        // Fallback to localStorage wishlist
        const stored = localStorage.getItem("nile_wishlist");
        if (stored) {
          setWishlist(JSON.parse(stored));
        }
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, [user]);

  if (loading) {
    return (
      <div>Loading wishlist...</div>
    );
  }

  return (
    <div className="wishlist-page">
      <Navbar />

      <section className="wishlist-page">
        <div className="container">
          <h1>My Wishlist</h1>
          <p>Items you've saved for later</p>

          {loading ? (
            <div>Loading wishlist items...</div>
          ) : (
            wishlist.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#64748b" }}>
                <i className="fa-solid fa-heart-crack" style={{ fontSize: "48px", color: "#ff6347", marginBottom: "16px" }} />
                <h2>Your Wishlist is Empty</h2>
                <p>Start adding items to your wishlist from the shop.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "24px" }}>
                {wishlist.map((item, idx) => {
                  const imgUrl = NileStore.safeImg(item.image);
                  return `
                    <div style={{ border: "1px solid #3a3737", borderRadius: "8px", background: "#262424", padding: "16px" }}>
                      <img src="${NileStore.esc(imgUrl)}" alt="${NileStore.esc(item.name)}" style={{ width: "100%", height: "150px", objectFit: "cover", borderRadius: "6px", marginBottom: "12px" }} onError="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'" />
                      <h3 style={{ color: "#f2efe9", fontSize: "14px", marginBottom: "8px" }>${NileStore.esc(item.name)}</h3>
                      <p style={{ color: "#64748b", fontSize: "12px", marginBottom: "4px" }>${NileStore.esc(item.category || "General")}</p>
                      <p style={{ color: "#ff6347", fontWeight: "700", fontSize: "14px" }>$${Number(item.price).toFixed(2)}</p>
                      <button type="button" style={{
                        width: "100%", background: "#ff6347", color: "#1d1c1c", border: "none", padding: "8px 0",
                        borderRadius: "6px", cursor: "pointer", marginTop: "8px"
                      }} onClick={() => NileStore.removeFromWishlist(item.name)}>
                        Remove from Wishlist
                      </button>
                    </div>
                  `;
                }).join("")}
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
};