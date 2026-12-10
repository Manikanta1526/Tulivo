
import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:8080/api/auth";

export default function Login({ onSuccess, onClose }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

      const endpoint =
        mode === "login" ? "/login" : "/register";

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
        setMessage("Account created successfully! Please log in.");
        setMode("login");
        setPassword("");
        return;
      }

      // Confirm the server recognizes the authenticated session.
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
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand">
          <span className="auth-brand-mark">T</span>
          <span>tulivo</span>
        </div>

        <div className="auth-visual-content">
          <span className="auth-eyebrow">A LITTLE MORE YOU</span>
          <h1>Find your next favourite.</h1>
          <p>
            Thoughtful finds, beautiful details, and a shopping
            experience made just for you.
          </p>
        </div>

        <div className="auth-visual-footer">
          DISCOVER SOMETHING BEAUTIFUL
        </div>
      </section>

      <section className="auth-panel">
        {onClose && (
          <button
            type="button"
            className="auth-close"
            onClick={onClose}
            aria-label="Close login"
          >
            ×
          </button>
        )}

        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="auth-brand-mark">T</span>
            <span>tulivo</span>
          </div>

          <span className="auth-eyebrow">
            {mode === "login" ? "WELCOME BACK" : "JOIN THE TULIVO COMMUNITY"}
          </span>

          <h2>
            {mode === "login"
              ? "Good to see you."
              : "Create your account."}
          </h2>

          <p className="auth-subtitle">
            {mode === "login"
              ? "Enter your details to continue shopping."
              : "Sign up to make your next visit personal."}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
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
                    mode === "login"
                      ? "current-password"
                      : "new-password"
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
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in to Tulivo"
                  : "Create my account"}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-terms">
            By continuing, you agree to use Tulivo responsibly and
            keep your account credentials secure.
          </p>
        </div>
      </section>
    </div>
  );
}
