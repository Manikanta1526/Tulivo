import { useState } from "react";
import {
  formatPrice as defaultFormatPrice,
  resolveProductImage,
} from "./utils/products";
import "./App.css";

const ORDER_API_URL = "http://localhost:8080/api/orders";
const CSRF_API_URL = "http://localhost:8080/api/auth/csrf";

function Checkout({ cart, onBack, onClose, onOrderPlaced, formatPrice }) {
  const handleBack = onBack || onClose;
  const priceFormatter = formatPrice || defaultFormatPrice;

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    deliveryAddress: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (cart.length === 0) {
      setError("Your bag is empty.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setSubmitting(true);

    const requestBody = {
      customerName: form.customerName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      deliveryAddress: form.deliveryAddress.trim(),
      paymentMethod: "COD",
      items: cart.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        selectedColor: item.selectedColor || null,
      })),
    };

    try {
      const csrfResponse = await fetch(CSRF_API_URL, {
        credentials: "include",
      });
      const csrfData = csrfResponse.ok ? await csrfResponse.json() : {};

      const response = await fetch(ORDER_API_URL, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(csrfData.token ? { "X-XSRF-TOKEN": csrfData.token } : {}),
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseData?.message ||
            responseData?.detail ||
            "We could not place your order. Please try again."
        );
      }

      setOrder(responseData);
      if (onOrderPlaced) {
        onOrderPlaced();
      }
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Check that the backend is running."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (order) {
    return (
      <section className="checkout-page" aria-label="Order confirmation">
        <div className="order-success">
          <div className="success-icon" aria-hidden="true">
            ✓
          </div>
          <p className="eyebrow">THANK YOU FOR CHOOSING TULIVO</p>
          <h1>Your order is placed!</h1>
          <p>
            Thank you, {form.customerName}. Your order has been submitted
            successfully.
          </p>

          <div className="success-order-details">
            <p>
              <span>Order number</span>
              <strong>#{order.orderId}</strong>
            </p>
            <p>
              <span>Order status</span>
              <strong>{order.status}</strong>
            </p>
            <p>
              <span>Payment</span>
              <strong>Cash on Delivery</strong>
            </p>
            <p>
              <span>Order total</span>
              <strong>{priceFormatter(order.totalAmount)}</strong>
            </p>
          </div>

          <button
            type="button"
            className="checkout-button"
            onClick={handleBack}
          >
            Continue shopping
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page" aria-label="Checkout">
      <div className="checkout-container">
        <button
          type="button"
          className="back-to-shop-button"
          onClick={handleBack}
        >
          ← Back to store
        </button>

        <div className="checkout-heading">
          <p className="eyebrow">ALMOST YOURS</p>
          <h1>Checkout</h1>
          <p>Enter your delivery details to complete your order.</p>
        </div>

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={handleSubmit}>
            <h2>Delivery details</h2>

            <label htmlFor="customerName">Full name *</label>
            <input
              id="customerName"
              name="customerName"
              type="text"
              autoComplete="name"
              value={form.customerName}
              onChange={handleChange}
              maxLength={100}
              required
            />

            <label htmlFor="phone">Mobile number *</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern="[0-9]{10}"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={form.phone}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  phone: event.target.value.replace(/\D/g, "").slice(0, 10),
                }))
              }
              required
            />

            <label htmlFor="email">Email address (optional)</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={150}
              value={form.email}
              onChange={handleChange}
            />

            <label htmlFor="deliveryAddress">Full delivery address *</label>
            <textarea
              id="deliveryAddress"
              name="deliveryAddress"
              autoComplete="street-address"
              rows={4}
              maxLength={500}
              placeholder="House number, street, area, city, state and PIN code"
              value={form.deliveryAddress}
              onChange={handleChange}
              required
            />

            <div className="payment-choice">
              <h3>Payment method</h3>
              <div className="payment-option">
                <span className="payment-radio" aria-hidden="true">
                  ●
                </span>
                <div>
                  <strong>Cash on Delivery</strong>
                  <p>Pay when your order arrives.</p>
                </div>
              </div>
            </div>

            {error && (
              <p className="checkout-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="checkout-button place-order-button"
              disabled={submitting || cart.length === 0}
            >
              {submitting ? "Placing your order..." : "Place order"}
            </button>
          </form>

          <aside className="checkout-summary">
            <h2>Your order</h2>

            {cart.map((item) => (
              <div
                className="checkout-summary-item"
                key={`${item.id}-${item.selectedColor || "default"}`}
              >
                <img src={resolveProductImage(item)} alt={item.name} />

                <div className="checkout-summary-item-info">
                  <strong>{item.name}</strong>
                  {item.selectedColor && (
                    <span>Shade: {item.selectedColor}</span>
                  )}
                  <span>Quantity: {item.quantity}</span>
                </div>

                <strong>
                  {priceFormatter(Number(item.price) * item.quantity)}
                </strong>
              </div>
            ))}

            <div className="checkout-total-row">
              <span>Subtotal</span>
              <strong>{priceFormatter(subtotal)}</strong>
            </div>

            <p className="checkout-disclaimer">
              The final amount is calculated by the server using current product
              prices. Delivery charges, if applicable, are not included in this
              version.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default Checkout;
