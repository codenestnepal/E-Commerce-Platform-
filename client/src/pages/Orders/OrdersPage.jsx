import { useState, useEffect } from "react";
import { useNile } from "../context/NileContext";
import { Link } from "react-router-dom";

export const OrdersPage = () => {
  const { user } = useNile();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const res = await fetch("/api/v1/orders/my-orders", {
          headers: { Authorization: `Bearer ${user ? user._id || user.id : ""}` }
        });
        const data = await res.json();
        if (data.success && data.orders) {
          setOrders(data.orders);
        }
      } catch (e) {
        console.error("Error loading orders:", e);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [user]);

  if (loading) {
    return (
      <div>Loading orders...</div>
    );
  }

  return (
    <div className="orders-page">
      <Navbar />

      <section className="orders-page">
        <div className="container">
          <h1>Order History</h1>
          <p>View your past and current orders</p>

          {orders.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
              <i className="fa-solid fa-receipt" style={{ fontSize: "48px", color: "#ff6347", marginBottom: "16px" }} />
              <h2>No Orders Yet</h2>
              <p>Start shopping to create your first order.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "24px" }}>
              {orders.map((order, idx) => {
                const statusClass = order.status === "delivered" ? "delivered" : order.status === "cancelled" ? "cancelled" : "";
                const paymentStatusClass = order.paymentStatus === "paid" ? "paid" : "";
                const total = Number(order.totalAmount || 0).toFixed(2);

                return `
                  <div style={{ border: "1px solid #3a3737", borderRadius: "8px", background: "#262424", padding: "20px", marginBottom: "20px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                      <h3 style={{ color: "#f2efe9", margin: "0" }}>Order #${order.orderNumber}</h3>
                      <span style={{ color: "#ff6347", fontWeight: "bold", fontSize: "14px" }}>${order.paymentStatus || "pending"}</span>
                    </div>

                    <div style={{ color: "#64748b", fontSize: "13px", marginBottom: "12px" }}>
                      <strong>Date:</strong> ${order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "N/A"}
                    </div>

                    <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "8px" }}>
                      <strong>Items:</strong> ${order.items ? order.items.length : 0} items
                    </p>

                    <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "8px" }}>
                      <strong>Total:</strong> $${total}
                    </p>

                    ${order.shippingAddress && `
                      <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "4px" }}>
                        <strong>Ship to:</strong> ${NileStore.esc(order.shippingAddress.fullName)}
                      </p>
                      <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "4px" }}>
                        ${NileStore.esc(order.shippingAddress.address)}, ${NileStore.esc(order.shippingAddress.city)}
                      </p>
                    `}

                    <div style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid #3a3737" }}>
                      <small style={{ color: "#8c92ac" }}>Order #${order.orderNumber} - Status: ${order.status}</small>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          )}

          <div style={{ marginTop: "32px", textAlign: "center" }}>
            <Link to="/shop" style={{ background: "#2563eb", color: "white", padding: "10px 20px", borderRadius: "6px", border: "none", cursor: "pointer" }}>
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};