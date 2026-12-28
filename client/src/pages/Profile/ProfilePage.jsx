import { useState, useEffect } from "react";
import { useNile } from "../context/NileContext";
import { Link } from "react-router-dom";

export const ProfilePage = () => {
  const { user, logout } = useNile();

  return (
    <div className="profile-page">
      <Navbar />

      <section className="profile-page">
        <div className="container">
          <h1>My Profile</h1>

          {user ? (
            <div style={{ background: "#262424", borderRadius: "12px", padding: "24px", marginBottom: "32px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
                <img
                  src="https://images.unsplash.com/photo-1500648767791-002dd97c43ba?w=150"
                  alt="Profile"
                  style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover" }}
                />
                <div>
                  <h2 style={{ color: "#f2efe9", margin: "0" }}}>{user.FName || user.LName || "User"}</h2>
                  <p style={{ color: "#64748b", margin: "4px 0 0" }}}>{user.email}</p>
                </div>
              </div>

              <p style={{ color: "#64748b", fontSize: "14px" }}>
                Role: {user.role || "user"}
              </p>
              <p style={{ color: "#64748b", fontSize: "14px" }}>
                Status: {user.status || "active"}
              </p>

              <button
                style={{
                  width: "100%", background: "#dc3545", color: "white", border: "none",
                  padding: "10px 20px", borderRadius: "6px", cursor: "pointer", marginTop: "16px"
                }} onClick={() => logout()>
                Logout
              </button>
            </div>
          ) : (
            <p style={{ color: "#64748b", textAlign: "center", padding: "40px 0" }}>
              Please <Link to="/login" style={{ color: "#2563eb", fontWeight: "500" }}>login</Link> to view your profile.
            </p>
          )}

          <div style={{ marginTop: "32px", paddingTop: "20px", borderTop: "1px solid #3a3737" }}>
            <Link to="/orders" style={{ marginRight: "16px", background: "#ff6347", color: "#1d1c1c", padding: "8px 16px", borderRadius: "4px", textDecoration: "none" }}>Order History</Link>
            <Link to="/wishlist" style={{ background: "#2563eb", color: "white", padding: "8px 16px", borderRadius: "4px", textDecoration: "none" }}>Wishlist</Link>
          </div>
        </div>
      </section>
    </div>
  );
};