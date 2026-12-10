import { useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8080/api/orders";

export default function Orders({ onBack }) {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function formatPrice(price) {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  }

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
        `${API_URL}/${encodeURIComponent(orderId.trim())}?phone=${encodeURIComponent(phone.trim())}`
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "We couldn't find that order. Check your details and try again."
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
    <main className="orders-page">
      <button type="button" className="back-to-shop-button" onClick={onBack}>
        ← Back to shopping
      </button>

      <section className="orders-header">
        <p className="eyebrow">YOUR TULIVO PURCHASES</p>
        <h1>Track your order</h1>
        <p>
          Enter the order ID from your confirmation and the phone number
          used when placing the order.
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
          {loading ? "Searching..." : "Find my order"}
        </button>
      </form>

      {error && (
        <p className="order-error" role="alert">
          {error}
        </p>
      )}

      {order && (
        <section className="order-result">
          <div className="order-result-heading">
            <div>
              <p className="eyebrow">ORDER CONFIRMED</p>
              <h2>Order #{order.orderId}</h2>
            </div>
            <span className="order-status">{order.status}</span>
          </div>

          <p className="order-date">
            Placed on{" "}
            {order.createdAt
              ? new Date(order.createdAt).toLocaleString("en-IN")
              : "date unavailable"}
          </p>

          <div className="order-items-list">
            {(order.items || []).map((item, index) => (
              <article
                className="order-history-item"
                key={`${item.productName}-${item.selectedColor || ""}-${index}`}
              >
                <div>
                  <h3>{item.productName}</h3>
                  {item.selectedColor && (
                    <p>Color: {item.selectedColor}</p>
                  )}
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
      )}
    </main>
  );
}