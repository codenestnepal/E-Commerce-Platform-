import { Link, useNavigate } from "react-router-dom";
import { useNile } from "../context/NileContext";

export const Navbar = () => {
  const { user, logout, cartCount, wishlistCount, loadCounts } = useNile();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  // Re-count on mount
  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  return (
    <nav className="nav-bar">
      <div className="lo-go">
        <a href="/">NILE<span>STORE</span></a>
      </div>

      <ul className="nav-link">
        <li><a href="/">Home</a></li>
        <li><a href="shop">Shop</a></li>
        <li><a href="categories">Categories</a></li>
        <li><a href="about">About</a></li>
        <li><a href="contact">Contact</a></li>
      </ul>

      <div className="search-container">
        <input
          type="text"
          placeholder="Search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button onClick={() => navigate(`/search-results? q=${searchQuery}`)}>
          <i className="fa-solid fa-magnifying-glass"></i>
        </button>
      </div>

      <div className="wishlist">
        <a href="wishlist" title="Wishlist">
          <i className="fa-solid fa-heart"></i>
          <span className="nav-count">{wishlistCount}</span>
        </a>
      </div>
      <div className="cart">
        <a href="cart" title="Shopping Cart">
          <i className="fa-solid fa-cart-shopping"></i>
          <span className="nav-count">{cartCount}</span>
        </a>
      </div>

      {user ? (
        <>
          <span className="nav-link" style={{ marginLeft: "16px", fontSize: "14px" }}>
            {user.email}
          </span>
          <button
            className="login-btn"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Logout
          </button>
        </>
      ) : (
        <button className="login-btn" onClick={() => navigate("/login")}>
          Login / Sign Up
        </button>
      )}
    </nav>
  );
};