import { useEffect, useState } from "react";
import { PRODUCT_ASSET_IMAGES, TULIVO_LOGO } from "./utils/products";
import "./Login.css";

const API_URL = "http://localhost:8080/api/auth";

const LOGIN_QUOTES = [
  "Hand-wrapped silk thread & kundan artistry.",
  "Every piece finished in intimate small batches.",
  "Direct studio updates from approval to dispatch.",
];

export default function Login({ onSuccess, onClose }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % LOGIN_QUOTES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  async function getCsrfToken() {
    const response = await fetch(`${API_URL}/csrf`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Unable to initialize secure login. Try again.");
    }

    const data = await response.json();
    return data.token;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (mode === "register" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (mode === "register" && password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const csrfToken = await getCsrfToken();
      const endpoint = mode === "login" ? "/login" : "/register";

      const body =
        mode === "login"
          ? { email: cleanEmail, password }
          : {
              fullName: fullName.trim(),
              email: cleanEmail,
              password,
            };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            (response.status === 409
              ? "An account with this email already exists."
              : "Something went wrong. Please try again.")
        );
      }

      if (mode === "register") {
        setMessage("Account created successfully! Please sign in.");
        setMode("login");
        setPassword("");
        return;
      }

      const userResponse = await fetch(`${API_URL}/me`, {
        credentials: "include",
      });

      if (!userResponse.ok) {
        throw new Error(
          "Login succeeded, but your session could not be verified. Please try again."
        );
      }

      const user = await userResponse.json();
      setMessage("Welcome back!");

      if (onSuccess) {
        onSuccess(user);
      }
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to Tulivo. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="auth-page"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Tulivo"
    >
      <section className="auth-visual">
        <div className="auth-visual-frame">
          <div className="auth-brand">
            <img
              src={TULIVO_LOGO}
              alt="Tulivo logo"
              className="auth-brand-logo"
            />
            <div>
              <span>
                TULIV<strong className="auth-brand-o">O</strong>
              </span>
              <small>The Finest Ever Made</small>
            </div>
          </div>

          <div className="auth-visual-content">
            <span className="auth-eyebrow">PRIVATE ATELIER ACCESS</span>
            <h1>
              Heirloom craft,
              <br />
              <em>made for keeps.</em>
            </h1>

            <p className="auth-live-quote" key={LOGIN_QUOTES[quoteIndex]}>
              {LOGIN_QUOTES[quoteIndex]}
            </p>

            <div className="auth-visual-gallery" aria-hidden="true">
              <div className="auth-gallery-tile">
                <img src={PRODUCT_ASSET_IMAGES.bridalBangles} alt="" />
                <span>Bridal Sets</span>
              </div>
              <div className="auth-gallery-tile offset">
                <img src={PRODUCT_ASSET_IMAGES.bangles} alt="" />
                <span>Silk Bangles</span>
              </div>
              <div className="auth-gallery-tile">
                <img src={PRODUCT_ASSET_IMAGES.earrings} alt="" />
                <span>Earrings</span>
              </div>
              <div className="auth-gallery-tile offset">
                <img src={PRODUCT_ASSET_IMAGES.sareePins} alt="" />
                <span>Saree Pins</span>
              </div>
            </div>
          </div>

          <div className="auth-hallmarks">
            <span>✦ Handcrafted in India</span>
            <span>✦ Member Pricing</span>
            <span>✦ Live Dispatch Tracking</span>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        {onClose && (
          <button
            type="button"
            className="auth-close"
            onClick={onClose}
            aria-label="Back to preview"
            title="Back to preview"
          >
            ×
          </button>
        )}

        <div className="auth-card">
          <div className="auth-mobile-brand">
            <img
              src={TULIVO_LOGO}
              alt="Tulivo logo"
              className="auth-brand-logo"
            />
            <div>
              <span>TULIVO</span>
              <small>The Finest Ever Made</small>
            </div>
          </div>

          <span className="auth-eyebrow">
            {mode === "login" ? "MEMBER SIGN IN" : "CREATE YOUR ACCOUNT"}
          </span>

          <h2>
            {mode === "login" ? "Enter the Atelier." : "Join Tulivo."}
          </h2>

          <p className="auth-subtitle">
            {mode === "login"
              ? "Sign in to view pricing, select shades, place orders, and track dispatches."
              : "Create a free member account to unlock the complete Tulivo experience."}
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Sign in
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "active" : ""}
              onClick={() => {
                setMode("register");
                setError("");
                setMessage("");
              }}
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <label>
                Full name
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={150}
                required
              />
            </label>

            <label>
              Password
              <div className="auth-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    mode === "register"
                      ? "At least 8 characters"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={mode === "register" ? 8 : undefined}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="auth-show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            {error && (
              <div className="auth-message auth-error" role="alert">
                {error}
              </div>
            )}

            {message && (
              <div className="auth-message auth-success" role="status">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? "Verifying..."
                : mode === "login"
                  ? "Unlock Tulivo Store"
                  : "Create Member Account"}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>

          {onClose && (
            <button
              type="button"
              className="auth-back-link"
              onClick={onClose}
            >
              ← Return to gallery preview
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
