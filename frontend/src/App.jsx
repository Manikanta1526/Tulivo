import Checkout from "./Checkout";
import { useEffect, useState } from "react";
import Orders from "./Orders";
import "./App.css";
import Login from "./Login";

const API_URL = "http://localhost:8080/api/products";
const CART_STORAGE_KEY = "tulivo-shopping-cart";

const categories = [
  "All Products",
  "Silk Thread Bangles",
  "Earrings",
  "Hairpins",
  "Saree Pins",
];

function App() {
  const [products, setProducts] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All Products");

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [notice, setNotice] = useState("");

  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);

  // Check whether the user already has an active login session.
  useEffect(() => {
    let active = true;

    fetch("http://localhost:8080/api/auth/me", {
      credentials: "include",
    })
      .then((response) => {
        if (!response.ok) {
          return null;
        }

        return response.json();
      })
      .then((user) => {
        if (active && user) {
          setAuthUser(user);
        }
      })
      .catch(() => {
        // Visitors can browse products without signing in.
      })
      .finally(() => {
        if (active) {
          setAuthChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Sign out and return to visitor mode.
  async function handleSignOut() {
    try {
      const csrfResponse = await fetch(
        "http://localhost:8080/api/auth/csrf",
        {
          credentials: "include",
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Could not initialize secure sign out.");
      }

      const csrfData = await csrfResponse.json();

      const response = await fetch(
        "http://localhost:8080/api/auth/logout",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "X-XSRF-TOKEN": csrfData.token,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Could not sign out. Please try again.");
      }

      setAuthUser(null);
      setCartOpen(false);
      setCheckoutOpen(false);
      setOrdersOpen(false);
      setSelectedProduct(null);
      setAuthOpen(false);
      setNotice("You have signed out successfully.");
    } catch (err) {
      setNotice(
        err.message || "Could not sign out. Please try again."
      );
    }
  }

  // Load products from the Spring Boot backend.
  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Could not load products.");
        }

        const data = await response.json();
        setProducts(data);
      } catch {
        setError(
          "We could not load products. Please check that the backend is running."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  // Save the cart whenever its contents change.
  useEffect(() => {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart)
      );
    } catch {
      setNotice("Your cart could not be saved in this browser.");
    }
  }, [cart]);

  const filteredProducts =
    selectedCategory === "All Products"
      ? products
      : products.filter(
          (product) =>
            product.category?.toLowerCase() ===
            selectedCategory.toLowerCase()
        );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );

  // Ask visitors to sign in when they try to shop.
  function requireSignIn() {
    setAuthOpen(true);
    setNotice(
      "Please sign in to view product details or make a purchase."
    );
  }

  function addToCart(product, quantityToAdd = 1) {
    if (!authUser) {
      requireSignIn();
      return;
    }

    if (Number(product.stockQuantity) <= 0) {
      setNotice("Sorry, this product is out of stock.");
      return;
    }

    const productColor = product.selectedColor || "";
    let stockLimitReached = false;

    setCart((currentCart) => {
      const existingItem = currentCart.find(
        (item) =>
          item.id === product.id &&
          (item.selectedColor || "") === productColor
      );

      const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

      const maximumStock = Number(product.stockQuantity);
      const quantityAvailable =
        maximumStock - currentQuantity;

      const quantityToActuallyAdd = Math.min(
        quantityToAdd,
        quantityAvailable
      );

      if (quantityToActuallyAdd <= 0) {
        stockLimitReached = true;
        return currentCart;
      }

      if (quantityToActuallyAdd < quantityToAdd) {
        stockLimitReached = true;
      }

      if (existingItem) {
        return currentCart.map((item) => {
          if (
            item.id === product.id &&
            (item.selectedColor || "") === productColor
          ) {
            return {
              ...item,
              quantity:
                item.quantity + quantityToActuallyAdd,
            };
          }

          return item;
        });
      }

      return [
        ...currentCart,
        {
          ...product,
          selectedColor: productColor,
          quantity: quantityToActuallyAdd,
        },
      ];
    });

    if (stockLimitReached) {
      setNotice(
        "You have reached the available stock for this item."
      );
    } else {
      setNotice(
        `${product.name}${
          productColor ? ` (${productColor})` : ""
        } added to your cart.`
      );
    }
  }

  function changeQuantity(productId, productColor, change) {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (
            item.id !== productId ||
            (item.selectedColor || "") !==
              (productColor || "")
          ) {
            return item;
          }

          const newQuantity = item.quantity + change;

          if (newQuantity <= 0) {
            return null;
          }

          const maximumStock = Number(item.stockQuantity);

          if (newQuantity > maximumStock) {
            return item;
          }

          return {
            ...item,
            quantity: newQuantity,
          };
        })
        .filter(Boolean)
    );
  }

  function removeFromCart(productId, productColor) {
    setCart((currentCart) =>
      currentCart.filter(
        (item) =>
          !(
            item.id === productId &&
            (item.selectedColor || "") ===
              (productColor || "")
          )
      )
    );

    setNotice("Item removed from your cart.");
  }

  function openProductDetails(product) {
    if (!authUser) {
      requireSignIn();
      return;
    }

    setSelectedProduct(product);
    setSelectedColor("");
    setDetailQuantity(1);

    setTimeout(() => {
      document
        .getElementById("product-details")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  }

  function formatPrice(price) {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  }

  if (authChecking) {
    return (
      <div
        className="auth-loading-screen"
        role="status"
        aria-live="polite"
      >
        <span className="auth-loading-brand">
          tulivo<span>.</span>
        </span>
        <p>Preparing your experience…</p>
      </div>
    );
  }

  if (ordersOpen && authUser) {
    return (
      <Orders onBack={() => setOrdersOpen(false)} />
    );
  }

  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href="#home">
          tulivo<span>.</span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#shop">Shop</a>
          <a href="#our-story">Our Story</a>

          {authUser && (
            <button
              type="button"
              className="orders-nav-button"
              onClick={() => setOrdersOpen(true)}
            >
              My Orders
            </button>
          )}
        </nav>

        {authUser && (
          <>
            <button
              type="button"
              className="orders-nav-button signout-nav-button"
              onClick={handleSignOut}
            >
              Sign out
            </button>

            <button
              type="button"
              className="cart-button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart, ${totalItems} items`}
            >
              <span aria-hidden="true">Bag</span>
              <span className="cart-count">{totalItems}</span>
            </button>
          </>
        )}
      </header>

      {notice && (
        <div className="cart-notice" role="status">
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <main>

                {/* Hero section */}
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">HANDCRAFTED WITH LOVE</p>

            <h1>
              Little details.
              <br />
              Lasting beauty.
            </h1>

            <p className="hero-description">
              Discover handcrafted accessories made to add
              something special to every moment.
            </p>

            <a href="#shop" className="hero-button">
              Explore Collection
            </a>
          </div>

          <div className="hero-image">
            <div className="hero-image-placeholder">
              <span></span>
            </div>
          </div>
        </section>

        {/* Product categories */}
        <section className="category-section" id="shop">
          <div className="section-heading">
            <p className="eyebrow">FIND YOUR FAVORITE</p>
            <h2>Shop by Category</h2>
          </div>

          <div className="category-list">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  selectedCategory === category
                    ? "category-button active"
                    : "category-button"
                }
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        {/* Product listing */}
        <section className="products-section">
          <div className="section-heading">
            <p className="eyebrow">MADE FOR YOUR MOMENTS</p>
            <h2>Our Collection</h2>
            <p>Find something beautiful for yourself or someone special.</p>
          </div>

          {loading && (
            <p className="loading-message">Loading products...</p>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <p className="empty-message">
              No products found in this category.
            </p>
          )}

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <button
                  type="button"
                  className="product-image-button"
                  onClick={() => openProductDetails(product)}
                  aria-label={`View ${product.name}`}
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="product-image"
                    />
                  ) : (
                    <div className="product-image-placeholder">
                      <span>Tulivo</span>
                    </div>
                  )}
                </button>

                <div className="product-card-info">
                  <h3>{product.name}</h3>

                  <p className="product-price">
                    {formatPrice(product.price)}
                  </p>

                  <button
                    type="button"
                    className="product-details-button"
                    onClick={() => openProductDetails(product)}
                  >
                    {authUser ? "View Details" : "Sign in to View Details"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Selected product details: signed-in users only */}
        {authUser && selectedProduct && (
          <section
            className="product-details-section"
            id="product-details"
          >
            <button
              type="button"
              className="back-button"
              onClick={() => setSelectedProduct(null)}
            >
              ← Back to Products
            </button>

            <div className="product-details-layout">
              <div className="product-details-image">
                {selectedProduct.imageUrl ? (
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                  />
                ) : (
                  <div className="product-image-placeholder">
                    <span>Tulivo</span>
                  </div>
                )}
              </div>

              <div className="product-details-info">
                <p className="eyebrow">TULIVO COLLECTION</p>
                <h2>{selectedProduct.name}</h2>

                <p className="product-price">
                  {formatPrice(selectedProduct.price)}
                </p>

                <p>
                  {selectedProduct.description ||
                    "A handcrafted accessory selected with care."}
                </p>

                <p>
                  Availability:{" "}
                  {Number(selectedProduct.stockQuantity) > 0
                    ? "In stock"
                    : "Out of stock"}
                </p>

                {Array.isArray(selectedProduct.colors) &&
                  selectedProduct.colors.length > 0 && (
                    <div className="color-selection">
                      <label htmlFor="product-color">
                        Choose a color
                      </label>

                      <select
                        id="product-color"
                        value={selectedColor}
                        onChange={(event) =>
                          setSelectedColor(event.target.value)
                        }
                      >
                        <option value="">Select a color</option>

                        {selectedProduct.colors.map((color) => (
                          <option key={color} value={color}>
                            {color}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                <div className="quantity-selection">
                  <label htmlFor="detail-quantity">Quantity</label>

                  <div className="quantity-controls">
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQuantity((quantity) =>
                          Math.max(1, quantity - 1)
                        )
                      }
                      disabled={detailQuantity <= 1}
                    >
                      −
                    </button>

                    <span>{detailQuantity}</span>

                    <button
                      type="button"
                      onClick={() =>
                        setDetailQuantity((quantity) =>
                          Math.min(
                            Number(selectedProduct.stockQuantity),
                            quantity + 1
                          )
                        )
                      }
                      disabled={
                        detailQuantity >=
                        Number(selectedProduct.stockQuantity)
                      }
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="add-to-cart-button"
                  disabled={
                    Number(selectedProduct.stockQuantity) <= 0
                  }
                  onClick={() => {
                    if (
                      Array.isArray(selectedProduct.colors) &&
                      selectedProduct.colors.length > 0 &&
                      !selectedColor
                    ) {
                      setNotice("Please select a color first.");
                      return;
                    }

                    addToCart(
                      {
                        ...selectedProduct,
                        selectedColor,
                      },
                      detailQuantity
                    );
                  }}
                >
                  Add to Bag
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Our story */}
        <section className="our-story-section" id="our-story">
          <div className="section-heading">
            <p className="eyebrow">A LITTLE ABOUT US</p>
            <h2>Made with care, chosen with love.</h2>
            <p>
              Tulivo celebrates thoughtful details, handcrafted
              beauty, and accessories that make everyday moments
              feel special.
            </p>
          </div>
        </section>
      </main>

      {/* Shopping bag: available only after sign-in */}
      {authUser && cartOpen && (
        <div
          className="cart-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setCartOpen(false);
            }
          }}
        >
          <aside className="cart-panel">
            <div className="cart-header">
              <h2>Your Bag ({totalItems})</h2>

              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-message">
                Your bag is empty. Explore our collection!
              </p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <article
                      className="cart-item"
                      key={`${item.id}-${item.selectedColor || ""}`}
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                        />
                      )}

                      <div className="cart-item-info">
                        <h3>{item.name}</h3>

                        {item.selectedColor && (
                          <p>Color: {item.selectedColor}</p>
                        )}

                        <p>{formatPrice(item.price)}</p>

                        <div className="quantity-controls">
                          <button
                            type="button"
                            onClick={() =>
                              changeQuantity(
                                item.id,
                                item.selectedColor,
                                -1
                              )
                            }
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            onClick={() =>
                              changeQuantity(
                                item.id,
                                item.selectedColor,
                                1
                              )
                            }
                            disabled={
                              item.quantity >=
                              Number(item.stockQuantity)
                            }
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="remove-item-button"
                          onClick={() =>
                            removeFromCart(
                              item.id,
                              item.selectedColor
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="cart-footer">
                  <div className="cart-subtotal">
                    <span>Subtotal</span>
                    <strong>{formatPrice(subtotal)}</strong>
                  </div>

                  <button
                    type="button"
                    className="checkout-button"
                    onClick={() => {
                      setCartOpen(false);
                      setCheckoutOpen(true);
                    }}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Checkout: available only after sign-in */}
      {authUser && checkoutOpen && (
        <Checkout
          cart={cart}
          onClose={() => setCheckoutOpen(false)}
          onOrderPlaced={() => {
            setCart([]);
            setCheckoutOpen(false);
            setNotice("Your order has been placed successfully.");
          }}
        />
      )}

      {/* Sign-in prompt: shown when a visitor tries to shop */}
      {authOpen && !authUser && (
        <Login
          onClose={() => setAuthOpen(false)}
          onSuccess={(user) => {
            setAuthUser(user);
            setAuthOpen(false);
            setNotice(`Welcome, ${user.fullName}!`);
          }}
        />
      )}

      <footer className="footer">
        <a className="brand" href="#home">
          tulivo<span>.</span>
        </a>

        <p>Handcrafted with love. Made for your moments.</p>

        <p>© {new Date().getFullYear()} Tulivo. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;