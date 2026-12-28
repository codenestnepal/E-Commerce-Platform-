import { useState } from "react";
import { useNile } from "../context/NileContext";
import { Link } from "react-router-dom";

export const VendorLoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useNile();

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Vendor Login</h2>
        <p>Sign in to access the vendor portal</p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            try {
              const res = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
              });
              const data = await res.json();

              if (res.ok && data.success) {
                login(data.user, data.jwtToken);
                window.location.href = "/vendor";
              } else {
                alert(data.message || "Invalid email or password");
              }
            } catch (err) {
              alert("Network error. Please try again.");
            } finally {
              setLoading(false);
            }
          }}
        >
          <div style={{ marginBottom "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", color: "#64748b" }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%", padding: "10px 12px", border: "1px solid #e2e8f0",
                borderRadius: "6px", fontSize: "14px"
              }}
            />
          </div>

          <div style={{ marginBottom "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", color: "#64748b" }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: "100%", padding: "10px 12px", border: "1px solid #e2e8f0",
                borderRadius: "6px", fontSize: "14px"
              }}
            />
          </div>

          <button
            type="submit"
            style={{
              width: "100%", background: "#2563eb", color: "white", border: "none",
              padding: "10px 20px", borderRadius: "6px", cursor: "pointer", fontWeight: "600"
            }}
            disabled={loading}>
            {loading ? "Logging In..." : "Login"}
          </button>

          <div style={{ marginTop: "16px", textAlign: "center" }}>
            <Link to="/login" style={{ color: "#64748b", fontSize: "14px" }}>
              Back to Customer Login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};