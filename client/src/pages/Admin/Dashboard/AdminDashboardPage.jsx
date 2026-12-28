import { useState, useEffect } from "react";
import { useNile } from "../../context/NileContext";
import { Link } from "react-router-dom";

export const AdminDashboardPage = () => {
  const { user } = useNile();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await fetch("/api/v1/admin/dashboard", {
          headers: { Authorization: `Bearer ${user ? user._id || user.id : ""}` }
        });
        const data = await res.json();
        if (data.success) {
          setStats(data.data || {});
        }
      } catch (e) {
        console.error("Error loading admin stats:", e);
      } finally {
        setLoading(false);
      }
    };

    if (user && (user.role === "admin" || user.role === "Super Admin" || user.role === "Manager")) {
      loadStats();
    }
  }, [user]);

  if (loading) {
    return <div>Loading admin dashboard...</div>;
  }

  return (
    <div className="admin-dashboard-page">
      <Navbar />

      <section className="admin-dashboard-page">
        <div className="container">
          <h1>Admin Dashboard</h1>

          {user && (user.role === "admin" || user.role === "Super Admin" || user.role === "Manager") && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "24px", marginBottom: "32px" }}>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#ff6347", marginBottom: "8px" }}>{stats.totalOrders || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Total Orders</div>
              </div>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#2563eb", marginBottom: "8px" }}>{stats.totalRevenue || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Total Revenue</div>
              </div>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#6bc98c", marginBottom: "8px" }}>{stats.activeUsers || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Active Users</div>
              </div>
              <div style={{ background: "#262424", borderRadius: "8px", padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "32px", color: "#f59e0b", marginBottom: "8px" }}>{stats.totalProducts || 0}</div>
                <div style={{ color: "#64748b", fontSize: "14px" }}>Total Products</div>
              </div>
            </div>
          )}

          <div style={{ marginBottom: "32px" }}>
            <Link to="/admin/users" style={{ background: "#ff6347", color: "#1d1c1c", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer", textDecoration: "none" }}>Users</Link>
            <Link to="/admin/products" style={{ background: "#ff6347", color: "#1d1c1c", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer", textDecoration: "none", marginLeft: "16px" }}>Products</Link>
            <Link to="/admin/vendors" style={{ background: "#ff6347", color: "#1d1c1c", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer", textDecoration: "none", marginLeft: "16px" }}>Vendors</Link>
          </div>
        </div>
      </section>
    </div>
  );
};