import { useState, useEffect } from "react";
import { useNile } from "../context/NileContext";
import { NileStore } from "../eComjs";
import { Link, useParams } from "react-router-dom";

export const CartPage = () => {
  const { user } = useNile();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const res = await fetch("/api/v1/cart", {
          headers: { Authorization: `Bearer ${user ? user._id || user.id : ""}` }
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
              <button className="checkout-btn" style={{ maxWidth: "240px", margin: "0 auto", background: "#ff6347", color: "#1d1c1c", border: "none", padding: "10px 20px", borderRadius: "6px", cursor: "pointer" }} onClick={() => window.location.href = "shop.html"}>
                Start Shopping <i className="fa-solid fa-arrow-right" /></i>
              </button>
            </div>
          ) : (
            <div className="cart-items" id="cartItemsList">
              {cart.map((item, idx) => {
                const itemTotal = (Number(item.price) * Number(item.quantity)).toFixed(2);
                const imgUrl = NileStore.safeImg(item.image);

                return `
                  <div className="cart-item" data-id="${NileStore.esc(item.id || item.productId || item.name)}">
                    <div className="item-image">
                      <img src="${NileStore.esc(imgUrl)}" alt="${NileStore.esc(item.name)}" onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'" />
                    </div>
                    <div className="item-details">
                      <h3>${NileStore.esc(item.name)}</h3>
                      <p>${NileStore.esc(item.category || "General")}</p>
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

          <div className="summary-row" id="discountRow" style={{ display: "none", color: "#6bc98c" }}>
            <span>Discount</span>
            <span id="discountVal">-$${0.00}</span>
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

          <div id="couponTag" className="coupon-applied-tag" style={{ display: "none" }}>
            <span id="couponTagText">Coupon applied</span>
            <button type="button" className="remove-coupon-btn" onclick="removeCoupon()">✕</button>
          </div>

          <div style={{ display: "flex", gap: "8px", margin: "14px 0" }}>
            <input type="text" id="couponInput" placeholder="Coupon (e.g. WELCOME10)" style={{ margin: "0", textTransform: "uppercase" }} />
            <button type="button" className="coupon-btn" onclick="applyCoupon()" style={{ whiteSpace: "nowrap" }}>Apply</button>
          </div>

          <button className="checkout-btn" onclick="proceedToCheckout()" style={{ width: "100%", background: "#ff6347", color: "#1d1c1c", border: "none", padding: "12px 20px", borderRadius: "6px", cursor: "pointer", fontWeight: "700" }}>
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

function removeCoupon() {
  currentDiscount = 0;
  currentCouponCode = "";
  document.getElementById("couponTag").style.display = "none";
  NileStore.toast("Coupon removed.", "notice");
  updateTotals(cart);
}

function applyCoupon() {
  const code = document.getElementById("couponInput").value.trim().toUpperCase();
  if (!code) {
    NileStore.toast("Please enter a coupon code.", "notice");
    return;
  }

  const cart = NileStore.getCart();
  const subtotal = cart.reduce((acc, it) => acc + Number(it.price) * Number(it.quantity), 0);

  fetch("/api/v1/coupons/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  })
    .then(r => r.json().then(d => ({ ok: r.ok, d })))
    .then(({ ok, d }) => {
      if (ok && d.success && d.coupon) {
        currentDiscount = subtotal * (Number(d.coupon.discount) / 100);
        currentCouponCode = d.coupon.code;
        showCouponSuccess(`${d.coupon.discount}% discount applied!`);
      } else {
        NileStore.toast((d && d.message) || "Invalid or expired coupon code.", "notice");
      }
    })
    .catch(() => {
      NileStore.toast("Unable to validate coupon right now.", "notice");
    });
}

function showCouponSuccess(msg) {
  document.getElementById("couponTag").style.display = "flex";
  document.getElementById("couponTagText").textContent = `${currentCouponCode}: ${msg}`;
  document.getElementById("couponInput").value = "";
  NileStore.toast(msg, "success");
  updateTotals(cart);
}

function proceedToCheckout() {
  const cart = NileStore.getCart();
  if (!cart || cart.length === 0) {
    NileStore.toast("Your cart is empty.", "notice");
    return;
  }
  window.location.href = "checkout.html";
}

function updateTotals(cart) {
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