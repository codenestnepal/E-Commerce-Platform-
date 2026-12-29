import { useState, useEffect, useParams, useSearchParams } from "react";
import { useNile } from "../context/NileContext";
import { Link, useParams, useSearchParams } from "react-router-dom";

export const ShopPage = () => {
  const { user } = useNile();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeSort, setActiveSort] = useState("featured");
  const [activeSearch, setActiveSearch] = useState("");

  const { category: urlCategory } = useParams();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") || "";

  useEffect(() => {
    if (urlCategory) {
      setActiveCategory(urlCategory);
    }
    if (urlSearch) {
      setActiveSearch(urlSearch);
    }
  }, [urlCategory, urlSearch]);

  const loadProducts = async () => {
    try {
      let url = `/api/v1/products?category=${activeCategory}&search=${activeSearch}`;
      if (activeSort && activeSort !== "featured") {
        url += `&sort=${activeSort}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && data.products) {
        setProducts(data.products);
      }
    } catch (e) {
      console.error("Error loading products:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [activeCategory, activeSearch, activeSort]);

  return (
    <div className="shop-page">
      <Navbar />

      <section className="shop-section" id="shop">
        <div className="shop-header">
          <h2 class="shop-title">Discover Our Products</h2>
          <p class="shop-subtitle">Handpicked collection of top-rated items curated for you</p>
          <div className="title-underline"></div>
        </div>

        {/* Filter & Sort Toolbar */}
        <div className="filter-toolbar">
          <div className="filter-chips">
            <button className="chip-btn active" onClick={() => setActiveCategory("all")}>All</button>
            <button className="chip-btn" onClick={() => setActiveCategory("Electronics")}>Electronics</button>
            <button className="chip-btn" onClick={() => setActiveCategory("Fashion")}>Fashion</button>
            <button className="chip-btn" onClick={() => setActiveCategory("Home & Living")}>Home & Living</button>
            <button className="chip-btn" onClick={() => setActiveCategory("Beauty")}>Beauty</button>
            <button className="chip-btn" onClick={() => setActiveCategory("Sports")}>Sports</button>
          </div>

          <select className="sort-select" onChange={(e) => setActiveSort(e.target.value)}>
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {/* Dynamic Grid */}
        <div className="catalog-container">
          <div className="dynamic-grid" id="catalogGrid">
            {loading ? (
              <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "40px", color: "#64748b" }}>
                <i className="fa-solid fa-spinner fa-spin fa-2x" /> <p>Loading products...</p>
              </div>
            ) : (
              products.map((prod, idx) => {
                const img = prod.images && prod.images[0] ? prod.images[0] : "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600";

                return `
                  <div className="shop-card" data-shop-idx="${idx}" style={{ cursor: "pointer", borderRadius: "10px", border: "1px solid #3a3737", background: "#262424", marginBottom: "24px" }}>
                    <div className="card-img-wrap" style={{ width: "100%", height: "200px", borderRadius: "8px", overflow: "hidden", background: "#1d1c1c", marginBottom: "14px" }}>
                      <img src="${img}" alt="${prod.name}" onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div className="card-cat" style={{ fontSize: "11px", textTransform: "uppercase", color: "#ff6347", letterSpacing: "0.5px", marginBottom: "4px" }>${prod.category || "General"}</div>
                    <h4 style={{ color: "#f2efe9", fontSize: "16px", margin: "0 0 6px" }}>${prod.name}</h4>
                    <div className="price" style={{ color: "#ff6347", fontSize: "18px", fontWeight: "700", marginBottom: "14px" }}>${Number(prod.price).toFixed(2)}</div>
                    <div className="card-actions" style={{ marginTop: "auto", display: "flex", gap: "8px" }}>
                      <button type="button" className="btn-add" style={{
                        flex: 1, background: "#ff6347", color: "#1d1c1c", border: "none", padding: "8px 12px",
                        borderRadius: "6px", fontWeight: "700", cursor: "pointer", fontSize: "13px",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "6px"
                      }} onClick={(e) => {
                        e.stopPropagation();
                        // Add to cart via API
                        if (!user || user.role === "user") {
                          alert("Please add items to cart from the product detail page or ensure you're logged in.");
                        } else {
                          fetch("/api/v1/cart", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: `Bearer ${user.token || user}`
                            },
                            body: JSON.stringify({ productId: prod._id, quantity: 1, name: prod.name, price: prod.price })
                          }).then(res => res.json())
                            .then(data => {
                              if (data.success) {
                                alert("Item added to cart!");
                              }
                            });
                        }
                      }}>
                        Add to Cart <i className="fa-solid fa-plus" />
                      </button>
                      <button type="button" className="btn-heart" style={{
                        width: "36px", height: "36px", background: "#1d1c1c", border: "1px solid #3a3737",
                        borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
                      } onClick={(e) => {
                        e.stopPropagation();
                        // Toggle wishlist - basic alert for now
                        alert("Wishlist feature coming soon!");
                      }}>
                        <i className="fa-regular fa-heart" /></i>
                      </button>
                    </div>
                  </div>
                `;
              }).join("")
            )}
          </div>
        </div>
      </section>

      {user && user.role && user.role !== "admin" && (
        <div style={{ marginTop: "32px", textAlign: "center" }}>
          <button style={{ background: "#2563eb", color: "white", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer" }} onClick={() => alert("Item added to cart!")}>
            Add to Cart
          </button>
        </div>
      )}
    </div>
  );
};