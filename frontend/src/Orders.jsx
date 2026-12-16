import { useCallback, useEffect, useState } from "react";
import { BACKEND_ORIGIN, formatPrice } from "./utils/products";
import "./App.css";

const API_URL = `${BACKEND_ORIGIN}/api/orders`;

const TRACKING_STEPS = ["PLACED", "APPROVED", "DISPATCHED", "DELIVERED"];

function getStatusHeadline(status) {
  switch ((status || "").toUpperCase()) {
    case "APPROVED":
      return "Your order has been approved and is being prepared.";
    case "DISPATCHED":
      return "Your order has been dispatched!";
    case "DELIVERED":
      return "Your order has been delivered.";
    case "CANCELLED":
      return "This order was cancelled.";
    default:
      return "Order placed — awaiting admin approval.";
  }
}

function OrderTrackingCard({ order }) {
  const normalizedStatus = (order.status || "PLACED").toUpperCase();
  const activeStepIndex = TRACKING_STEPS.indexOf(normalizedStatus);

  return (
    <section className="order-result">
      <div className="order-result-heading">
        <div>
          <p className="eyebrow">ORDER #{order.orderId}</p>
          <h2>{order.customerName || `Order #${order.orderId}`}</h2>
        </div>
        <span className={`order-status ${normalizedStatus.toLowerCase()}`}>
          {normalizedStatus}
        </span>
      </div>

      <p className="order-status-message">{getStatusHeadline(normalizedStatus)}</p>

      {normalizedStatus !== "CANCELLED" && (
        <div className="order-progress-track" aria-label="Order progress">
          {TRACKING_STEPS.map((step, index) => {
            const done = activeStepIndex >= index;
            const current = activeStepIndex === index;
            return (
              <div
                key={step}
                className={`order-progress-step ${done ? "done" : ""} ${
                  current ? "current" : ""
                }`}
              >
                <span className="order-progress-dot" aria-hidden="true">
                  {done ? "✓" : index + 1}
                </span>
                <span className="order-progress-label">{step}</span>
              </div>
            );
          })}
        </div>
      )}

      {order.dispatchId && (
        <div className="dispatch-highlight-box">
          <div>
            <span className="eyebrow">DISPATCH / TRACKING ID</span>
            <strong className="dispatch-id-value">{order.dispatchId}</strong>
          </div>
          <button
            type="button"
            className="dispatch-copy-button"
            onClick={() => navigator.clipboard?.writeText(order.dispatchId)}
          >
            Copy ID
          </button>
        </div>
      )}

      <p className="order-date">
        Placed on{" "}
        {order.createdAt
          ? new Date(order.createdAt).toLocaleString("en-IN")
          : "date unavailable"}
        {order.updatedAt
          ? ` • Last updated ${new Date(order.updatedAt).toLocaleString("en-IN")}`
          : ""}
      </p>

      <div className="order-items-list">
        {(order.items || []).map((item, index) => (
          <article
            className="order-history-item"
            key={`${item.productName}-${item.selectedColor || ""}-${index}`}
          >
            <div>
              <h3>{item.productName}</h3>
              {item.selectedColor && <p>Shade: {item.selectedColor}</p>}
              <p>Quantity: {item.quantity}</p>
              <p>Unit price: {formatPrice(item.unitPrice)}</p>
            </div>

            <strong>{formatPrice(item.lineTotal)}</strong>
          </article>
        ))}
      </div>

      <div className="order-total-row">
        <span>Payment method</span>
        <strong>{order.paymentMethod}</strong>
      </div>

      <div className="order-total-row">
        <span>Total</span>
        <strong>{formatPrice(order.totalAmount)}</strong>
      </div>
    </section>
  );
}

export default function Orders({ authUser, onBack }) {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [myOrders, setMyOrders] = useState([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);

  const fetchMyOrders = useCallback(async () => {
    if (!authUser) {
      setMyOrders([]);
      return;
    }

    setLoadingMyOrders(true);
    try {
      const response = await fetch(`${API_URL}/my`, {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setMyOrders(Array.isArray(data) ? data : []);
      }
    } catch {
      // Keep individual lookup available even if list fetch fails.
    } finally {
      setLoadingMyOrders(false);
    }
  }, [authUser]);

  useEffect(() => {
    if (!authUser) {
      return undefined;
    }

    let active = true;

    fetch(`${API_URL}/my`, {
      credentials: "include",
    })
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        if (active) {
          setMyOrders(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        // Keep individual lookup available even if list fetch fails.
      });

    return () => {
      active = false;
    };
  }, [authUser]);

  async function findOrder(event) {
    event.preventDefault();
    setOrder(null);
    setError("");

    if (!/^\d+$/.test(orderId.trim())) {
      setError("Enter a valid numeric order ID.");
      return;
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      setError("Enter the 10-digit phone number used at checkout.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(orderId.trim())}?phone=${encodeURIComponent(phone.trim())}`,
        { credentials: "include" }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            "We couldn't find that order. Check your details and try again."
        );
      }

      setOrder(data);
    } catch (err) {
      setError(
        err.message || "Unable to look up your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="orders-page" id="main-content">
      <button type="button" className="back-to-shop-button" onClick={onBack}>
        ← Back to shopping
      </button>

      <section className="orders-header">
        <p className="eyebrow">YOUR TULIVO PURCHASES</p>
        <h1>Track your order</h1>
        <p>
          Check approval updates and your dispatch tracking ID individually with
          your Order ID and mobile number.
        </p>
      </section>

      <form className="order-lookup-form" onSubmit={findOrder}>
        <label htmlFor="orderId">Order ID</label>
        <input
          id="orderId"
          type="text"
          inputMode="numeric"
          value={orderId}
          onChange={(event) => setOrderId(event.target.value)}
          placeholder="For example, 1"
          required
        />

        <label htmlFor="orderPhone">Phone number</label>
        <input
          id="orderPhone"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(event) =>
            setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
          }
          placeholder="10-digit phone number"
          maxLength={10}
          required
        />

        <button
          className="checkout-button"
          type="submit"
          disabled={loading}
        >
          {loading ? "Searching..." : "Track Individual Order"}
        </button>
      </form>

      {error && (
        <p className="order-error" role="alert">
          {error}
        </p>
      )}

      {order && <OrderTrackingCard order={order} />}

      {authUser && (
        <section className="my-orders-section">
          <div className="my-orders-header">
            <div>
              <p className="eyebrow">SIGNED-IN HISTORY</p>
              <h2>Your Recent Orders</h2>
            </div>
            <button
              type="button"
              className="admin-refresh-button"
              onClick={fetchMyOrders}
              disabled={loadingMyOrders}
            >
              {loadingMyOrders ? "Refreshing..." : "Refresh Status"}
            </button>
          </div>

          {myOrders.length === 0 ? (
            <p className="empty-message">
              No orders linked to {authUser.email} yet. Use the lookup form
              above to track any order placed by phone number.
            </p>
          ) : (
            <div className="my-orders-list">
              {myOrders.map((item) => (
                <OrderTrackingCard key={item.orderId} order={item} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
