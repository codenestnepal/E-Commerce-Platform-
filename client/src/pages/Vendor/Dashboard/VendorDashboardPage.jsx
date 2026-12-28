import { useState, useEffect } from "react";
import { useNile } from "../../context/NileContext";
import { Link } from "react-router-dom";

export const VendorDashboardPage = () => {
  const { user } = useNile();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await fetch("/api/v1/vendor/dashboard/stats", {
          headers: { Authorization: `Bearer ${user ? user._id || user.id : ""}` }
        });
        const data = await res.json();
        if (data.success) {
          setStats(data.data || {});
        }
      } catch (e) {
        console.error("Error loading vendor stats:", e);
      } finally {
        setLoading(false);
      }
    };

    if (user && user.role === "vendor") {
      loadStats();
    }
  }, [user]);

  if (loading) {
    return <div>Loading vendor dashboard...</div>;
  }

  return (
    <div className="vendor-dashboard-page">
      <Navbar />

      <section className="vendor-dashboard-page">
        <div className="container">
          <h1>Vendor Dashboard</h1>

          {user && user.role === "vendor" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "24px", marginBottom: "32px" }}>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#ff6347", marginBottom: "8px" }}>{stats.totalProducts || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Products</div>
              </div>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#6bc98c", marginBottom: "8px" }}>{stats.totalSales || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Sales</div>
              </div>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#2563eb", marginBottom: "8px" }}>{stats.totalRevenue || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Revenue</div>
              </div>
            </div>
          )}

          <div style={{ marginBottom: "32px" }}>
            <Link to="/vendor/products" style={{ background: "#2563eb", color: "white", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer", textDecoration: "none" }}>My Products</Link>
            <Link to="/vendor/orders" style={{ background: "#2563eb", color: "white", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer", textDecoration: "none", marginLeft: "16px" }}>My Orders</Link>
          </div>
        </div>
      </section>
    </div>
  );
};