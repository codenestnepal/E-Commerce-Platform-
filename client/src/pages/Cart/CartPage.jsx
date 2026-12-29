import { useState, useEffect } from "react";
import { useNile } from "../../context/NileContext";
import { Link } from "react-router-dom";

export const CartPage = () => {
  const { user, showToast } = useNile();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDiscount, setCurrentDiscount] = useState(0);
  const [currentCouponCode, setCurrentCouponCode] = useState("");

  useEffect(() => {
    const loadCart = async () => {
      try {
        const res = await fetch("/api/v1/cart", {
          headers: { Authorization: `Bearer ${user ? user.token || user.id : ""}` }
        });
        const data = await res.json();
        if (data.success && data.items) {
          setCart(data.items);
        }
      } catch (e) {
        console.error("Error loading cart:", e);
        // Fallback to localStorage cart
        const stored = localStorage.getItem("nile_cart");
        if (stored) {
          setCart(JSON.parse(stored));
        }
      } finally {
        setLoading(false);
      }
    };

    loadCart();
  }, [user]);

  if (loading) {
    return (
      <div>Loading cart...</div>
    );
  }

  const subtotal = cart.reduce((acc, it) => acc + Number(it.price) * Number(it.quantity), 0);
  const shipping = subtotal > 100 || subtotal === 0 ? 0 : 15;
  const taxable = Math.max(0, subtotal - 0);
  const tax = Number((taxable * 0.05).toFixed(2));
  const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

  // Coupon state from URL/localStorage
  const savedSummary = JSON.parse(localStorage.getItem("nile_checkout_summary") || "{}");
  if (savedSummary.discount !== undefined) {
    setCurrentDiscount(savedSummary.discount);
    setCurrentCouponCode(savedSummary.couponCode || "");
  }

  return (
    <div className="cart-page">
      <Navbar />

      <section className="cart-page">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
          <p>Review your selected items and proceed to secure checkout.</p>
        </div>

        <div className="cart-container" id="cartContainer">
          {cart.length === 0 ? (
            <div className="empty-cart-state" style={{ textAlign: "center", padding: "60px 20px", background: "#262424", borderRadius: "12px", border: "1px solid #3a3737", margin: "20px 0" }}>
              <i className="fa-solid fa-basket-shopping" style={{ fontSize: "56px", color: "#ff6347", marginBottom: "16px" }} />
              <h2 style={{ color: "#f2efe9", fontSize: "24px", marginBottom: "8px" }}>Your Shopping Cart is Empty</h2>
              <p style={{ color: "#9a9591", marginBottom: "24px" }}>Looks like you haven't added anything to your cart yet.</p>
              <button className="checkout-btn" style={{ maxWidth: "240px", margin: "0 auto", background: "#ff6347", color: "#1d1c1c", border: "none", padding: "10px 20px", borderRadius: "6px", cursor: "pointer" }} onClick={() => window.location.href = "shop.html">
                Start Shopping <i className="fa-solid fa-arrow-right" /></i>
              </button>
            </div>
          ) : (
            <div className="cart-items" id="cartItemsList">
              {cart.map((item, idx) => {
                const itemTotal = (Number(item.price) * Number(item.quantity)).toFixed(2);
                const imgUrl = item.image || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600";

                return `
                  <div className="cart-item" data-id="${item.id || item.productId || item.name}">
                    <div className="item-image">
                      <img src="${imgUrl}" alt="${item.name}" onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'" />
                    </div>
                    <div className="item-details">
                      <h3>${item.name}</h3>
                      <p>${item.category || "General"}</p>
                      <span>$${Number(item.price).toFixed(2)}</span>
                    </div>
                    <div className="item-quantity">
                      <button type="button" data-cart-action="dec" data-idx="${idx}" style={{ background: "none", border: "none", color: "#ff6347", cursor: "pointer", fontWeight: "bold", fontSize: "14px" }}>&minus;</button>
                      <input type="number" min="1" value="${Number(item.quantity)}" data-cart-input="${idx}" style={{ width: "60px", padding: "6px 12px", border: "1px solid #e2e8f0", borderRadius: "6px", textAlign: "center" }} />
                      <button type="button" data-cart-action="inc" data-idx="${idx}" style={{ background: "none", border: "none", color: "#ff6347", cursor: "pointer", fontWeight: "bold", fontSize: "14px" }}>+</button>
                    </div>
                    <div className="item-total">
                      <h4>$${itemTotal}</h4>
                    </div>
                    <button type="button" className="remove-btn" data-cart-action="remove" data-idx="${idx}" title="Remove item" style={{ float: "right", color: "#ff6347", cursor: "pointer", fontSize: "14px" }}><i className="fa-solid fa-trash" /></i>
                  </div>
                `;
              }).join("")}
            </div>
          )}
        </div>

        <div className="cart-summary" id="cartSummary">
          <h2>Order Summary</h2>

          <div className="summary-row">
            <span>Subtotal</span>
            <span id="subtotalVal">$${subtotal.toFixed(2)}</span>
          </div>

          <div className="summary-row" id="discountRow" style={{ display: currentDiscount > 0 ? "flex" : "none", color: "#6bc98c" }}>
            <span>Discount</span>
            <span id="discountVal">-$${currentDiscount.toFixed(2)}</span>
          </div>

          <div className="summary-row">
            <span>Shipping</span>
            <span id="shippingVal">${shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}</span>
          </div>

          <div className="summary-row">
            <span>Estimated Tax (5%)</span>
            <span id="taxVal">$${tax.toFixed(2)}</span>
          </div>

          <div className="summary-row total">
            <span>Total</span>
            <span id="grandTotalVal">$${grandTotal.toFixed(2)}</span>
          </div>

          <div id="couponTag" className="coupon-applied-tag" style={{ display: currentCouponCode ? "flex" : "none" }}>
            <span id="couponTagText">${currentCouponCode ? currentCouponCode + ": " : ""}Coupon applied</span>
            <button type="button" className="remove-coupon-btn" onclick="removeCouponFromCart()">✕</button>
          </div>

          <div style={{ display: "flex", gap: "8px", margin: "14px 0" }}>
            <input type="text" id="couponInput" placeholder="Coupon (e.g. WELCOME10)" style={{ margin: "0", textTransform: "uppercase" }} />
            <button type="button" className="coupon-btn" onclick="applyCouponFromCart()" style={{ whiteSpace: "nowrap" }}>Apply</button>
          </div>

          <button className="checkout-btn" onclick="proceedToCheckoutFromCart()" style={{ width: "100%", background: "#ff6347", color: "#1d1c1c", border: "none", padding: "12px 20px", borderRadius: "6px", cursor: "pointer", fontWeight: "700" }}>
            Proceed to Checkout <i className="fa-solid fa-arrow-right" /></i>
          </button>

          <button className="continue-btn" onclick="window.location.href='shop.html'" style={{ background: "none", border: "1px solid #6bc98c", color: "#6bc98c", padding: "12px 20px", borderRadius: "6px", cursor: "pointer" }}>
            Continue Shopping
          </button>
        </div>
      </section>
    </div>
  );
};

function removeCouponFromCart() {
  setCurrentDiscount(0);
  setCurrentCouponCode("");
  document.getElementById("couponTag").style.display = "none";
  showToast("Coupon removed.", "notice");
  updateTotalsCart(cart);
}

function applyCouponFromCart() {
  const code = document.getElementById("couponInput").value.trim().toUpperCase();
  if (!code) {
    showToast("Please enter a coupon code.", "notice");
    return;
  }

  fetch("/api/v1/coupons/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  })
    .then(r => r.json().then(d => ({ ok: r.ok, d })))
    .then(({ ok, d }) => {
      if (ok && d.success && d.coupon) {
        const subtotal = cart.reduce((acc, it) => acc + Number(it.price) * Number(it.quantity), 0);
        setCurrentDiscount((d.coupon.discount / 100) * subtotal);
        setCurrentCouponCode(d.coupon.code);
        showCouponSuccessFromCart(`${d.coupon.discount}% discount applied!`);
      } else {
        showToast((d && d.message) || "Invalid or expired coupon code.", "notice");
      }
    })
    .catch(() => {
      showToast("Unable to validate coupon right now.", "notice");
    });
}

function showCouponSuccessFromCart(msg) {
  document.getElementById("couponTag").style.display = "flex";
  document.getElementById("couponTagText").textContent = `${currentCouponCode}: ${msg}`;
  showToast(msg, "success");
  updateTotalsCart(cart);
}

function proceedToCheckoutFromCart() {
  if (!cart || cart.length === 0) {
    showToast("Your cart is empty.", "notice");
    return;
  }
  window.location.href = "checkout.html";
}

function updateTotalsCart(cart) {
  const subtotal = cart.reduce((acc, it) => acc + Number(it.price) * Number(it.quantity), 0);
  const shipping = subtotal > 100 || subtotal === 0 ? 0 : 15;
  const discountAmt = Math.min(currentDiscount, subtotal);
  const taxable = Math.max(0, subtotal - discountAmt);
  const tax = Number((taxable * 0.05).toFixed(2));
  const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

  document.getElementById("subtotalVal").textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById("shippingVal").textContent = shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`;
  document.getElementById("taxVal").textContent = `$${tax.toFixed(2)}`;
  document.getElementById("grandTotalVal").textContent = `$${grandTotal.toFixed(2)}`;

  const discRow = document.getElementById("discountRow");
  if (discountAmt > 0) {
    discRow.style.display = "flex";
    document.getElementById("discountVal").textContent = `-$${discountAmt.toFixed(2)}`;
  } else {
    discRow.style.display = "none";
  }

  localStorage.setItem("nile_checkout_summary", JSON.stringify({
    subtotal,
    discount: discountAmt,
    couponCode: currentCouponCode,
    shippingFee: shipping,
    taxFee: tax,
    grandTotal
  }));
}