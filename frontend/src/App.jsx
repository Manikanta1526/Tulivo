import { useCallback, useEffect, useMemo, useState } from "react";
import AdminPanel from "./AdminPanel";
import Checkout from "./Checkout";
import Login from "./Login";
import Orders from "./Orders";
import {
  LiveMarqueePlacards,
  LiveStudioPlacard,
  RevealOnScroll,
  RotatingHeadlinePhrase,
  ScrollProgressBar,
  TiltCard,
} from "./components/ShowcaseEffects";
import {
  COLOR_SWATCH_MAP,
  CRAFT_SHOWCASE,
  FALLBACK_PRODUCTS,
  PRODUCT_ASSET_IMAGES,
  TULIVO_LOGO,
  formatPrice,
  parseProductColors,
  resolveProductImage,
} from "./utils/products";
import "./App.css";

const API_URL = "http://localhost:8080/api/products";
const AUTH_API_URL = "http://localhost:8080/api/auth";
const CART_STORAGE_KEY = "tulivo-shopping-cart";

function App() {
  const [products, setProducts] = useState([]);
  const [usingPreviewCatalog, setUsingPreviewCatalog] = useState(false);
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
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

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

    fetch(`${AUTH_API_URL}/me`, {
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
        // Visitors browse the preview catalog until signing in.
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

  const fetchProductsFromApi = useCallback(async () => {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error("Could not load products.");
    }
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchProductsFromApi();
      setProducts(data);
      setUsingPreviewCatalog(false);
    } catch {
      setProducts(FALLBACK_PRODUCTS);
      setUsingPreviewCatalog(true);
      setError(
        "Backend server is offline — showing our curated preview catalog. Start the backend to sync live stock and place orders."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchProductsFromApi]);

  useEffect(() => {
    let active = true;

    fetchProductsFromApi()
      .then((data) => {
        if (!active) return;
        setProducts(data);
        setUsingPreviewCatalog(false);
        setError("");
      })
      .catch(() => {
        if (!active) return;
        setProducts(FALLBACK_PRODUCTS);
        setUsingPreviewCatalog(true);
        setError(
          "Backend server is offline — showing our curated preview catalog. Start the backend to sync live stock and place orders."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchProductsFromApi]);

  // Save the cart whenever its contents change.
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota / private mode restrictions.
    }
  }, [cart]);

  // Auto-dismiss transient toast messages.
  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  // Close overlays with Escape key.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== "Escape") {
        return;
      }
      if (authOpen) {
        setAuthOpen(false);
      } else if (cartOpen) {
        setCartOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authOpen, cartOpen]);

  // Sign out and return to visitor preview mode.
  async function handleSignOut() {
    try {
      const csrfResponse = await fetch(`${AUTH_API_URL}/csrf`, {
        credentials: "include",
      });

      if (!csrfResponse.ok) {
        throw new Error("Could not initialize secure sign out.");
      }

      const csrfData = await csrfResponse.json();

      const response = await fetch(`${AUTH_API_URL}/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-XSRF-TOKEN": csrfData.token,
        },
      });

      if (!response.ok) {
        throw new Error("Could not sign out. Please try again.");
      }

      setAuthUser(null);
      setCartOpen(false);
      setCheckoutOpen(false);
      setOrdersOpen(false);
      setAdminOpen(false);
      setSelectedProduct(null);
      setAuthOpen(false);
      setNotice("You have signed out successfully.");
    } catch (err) {
      setNotice(err.message || "Could not sign out. Please try again.");
    }
  }

  const categories = useMemo(() => {
    const base = ["All Products"];
    const seen = new Set(base.map((c) => c.toLowerCase()));

    products.forEach((product) => {
      if (product.category && !seen.has(product.category.toLowerCase())) {
        seen.add(product.category.toLowerCase());
        base.push(product.category);
      }
    });

    return base;
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "All Products") {
      return products;
    }
    return products.filter(
      (product) =>
        product.category?.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [products, selectedCategory]);

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  function requireSignIn() {
    setAuthOpen(true);
    setNotice("Sign in to unlock full product details, pricing, and ordering.");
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

    const availableColors = parseProductColors(product);
    const productColor =
      product.selectedColor ||
      (availableColors.length === 1 ? availableColors[0] : "");
    const resolvedImage = resolveProductImage(product);

    let stockLimitReached = false;

    setCart((currentCart) => {
      const existingItem = currentCart.find(
        (item) =>
          item.id === product.id &&
          (item.selectedColor || "") === productColor
      );

      const currentQuantity = existingItem ? existingItem.quantity : 0;
      const maximumStock = Number(product.stockQuantity);
      const quantityAvailable = maximumStock - currentQuantity;
      const quantityToActuallyAdd = Math.min(quantityToAdd, quantityAvailable);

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
              imageUrl: resolvedImage,
              quantity: item.quantity + quantityToActuallyAdd,
            };
          }
          return item;
        });
      }

      return [
        ...currentCart,
        {
          ...product,
          imageUrl: resolvedImage,
          selectedColor: productColor,
          quantity: quantityToActuallyAdd,
        },
      ];
    });

    if (stockLimitReached) {
      setNotice("You have reached the available stock for this item.");
    } else {
      setNotice(
        `${product.name}${productColor ? ` (${productColor})` : ""} added to your bag.`
      );
    }
  }

  function changeQuantity(productId, productColor, change) {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (
            item.id !== productId ||
            (item.selectedColor || "") !== (productColor || "")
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
            (item.selectedColor || "") === (productColor || "")
          )
      )
    );
    setNotice("Item removed from your bag.");
  }

  function openProductDetails(product) {
    if (!authUser) {
      requireSignIn();
      return;
    }

    const colors = parseProductColors(product);
    setSelectedProduct(product);
    setSelectedColor(colors.length > 0 ? colors[0] : "");
    setDetailQuantity(1);

    setTimeout(() => {
      document.getElementById("product-details")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  }

  function handleCraftSelect(category) {
    setSelectedCategory(category);
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  if (authChecking) {
    return (
      <div
        className="auth-loading-screen"
        role="status"
        aria-live="polite"
      >
        <img src={TULIVO_LOGO} alt="Tulivo" className="loading-logo" />
        <div className="spinner" aria-hidden="true" />
        <span className="auth-loading-brand">
          TULIV<span className="brand-o">O</span>
        </span>
        <p>Preparing The Finest Ever Made…</p>
      </div>
    );
  }

  const isAdmin = authUser?.role === "ADMIN";
  const firstName = authUser?.fullName?.trim().split(/\s+/)[0] || "";
  const selectedProductColors = parseProductColors(selectedProduct);

  return (
    <div className="app">
      <ScrollProgressBar />

      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="announcement">
        Tulivo — The Finest Ever Made • Handcrafted in small batches •{" "}
        {authUser
          ? "Member Access Unlocked"
          : "Sign in to unlock pricing, shades & ordering"}
      </div>

      <header className="navbar">
        <a
          className="brand"
          href="#home"
          onClick={() => {
            setOrdersOpen(false);
            setAdminOpen(false);
          }}
        >
          <img
            src={TULIVO_LOGO}
            alt="Tulivo logo"
            className="brand-logo"
          />
          <span className="brand-text">
            TULIV<span className="brand-o">O</span>
            <small>The Finest Ever Made</small>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          <a
            href="#home"
            onClick={() => {
              setOrdersOpen(false);
              setAdminOpen(false);
            }}
          >
            Home
          </a>
          <a
            href="#shop"
            onClick={() => {
              setOrdersOpen(false);
              setAdminOpen(false);
            }}
          >
            Collection
          </a>
          <a
            href="#our-story"
            onClick={() => {
              setOrdersOpen(false);
              setAdminOpen(false);
            }}
          >
            Our Story
          </a>
          {authUser && (
            <button
              type="button"
              className={`orders-nav-button ${ordersOpen && !adminOpen ? "active" : ""}`}
              onClick={() => {
                setAdminOpen(false);
                setOrdersOpen((prev) => !prev);
              }}
            >
              Track Order
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              className={`orders-nav-button admin-nav-pill ${adminOpen ? "active" : ""}`}
              onClick={() => {
                setOrdersOpen(false);
                setAdminOpen((prev) => !prev);
              }}
            >
              Admin Studio
            </button>
          )}
        </nav>

        <div className="nav-actions">
          {authUser ? (
            <>
              {firstName && (
                <span className="nav-user-pill" title={authUser.email}>
                  Hi, {firstName}
                </span>
              )}
              <button
                type="button"
                className="nav-auth-button"
                onClick={handleSignOut}
              >
                Sign out
              </button>
              <button
                type="button"
                className="cart-button"
                onClick={() => setCartOpen(true)}
                aria-label={`Open shopping bag, ${totalItems} items`}
              >
                <span>Bag</span>
                <span className="cart-count">{totalItems}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="nav-signin-button"
              onClick={() => setAuthOpen(true)}
            >
              Sign in to Shop
            </button>
          )}
        </div>
      </header>

      {notice && (
        <div className="cart-notice" role="status" aria-live="polite">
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

      {adminOpen && isAdmin ? (
        <AdminPanel
          authUser={authUser}
          onBack={() => setAdminOpen(false)}
          onCatalogChanged={loadProducts}
          onNotice={setNotice}
        />
      ) : ordersOpen && authUser ? (
        <Orders authUser={authUser} onBack={() => setOrdersOpen(false)} />
      ) : (
        <main id="main-content">
          {/* Hero section */}
          <section className="hero" id="home">
            <div className="hero-content">
              <p className="eyebrow">HANDCRAFTED WITH LOVE</p>

              <h1>
                Little details.
                <br />
                <RotatingHeadlinePhrase />
              </h1>

              <p className="hero-description">
                Discover hand-wrapped silk thread bangles, bridal kundan sets,
                floral earrings, and antique saree pins crafted to add heirloom
                warmth to every celebration.
              </p>

              <div className="hero-actions">
                <a href="#shop" className="hero-button">
                  Explore Preview
                </a>
                {authUser ? (
                  <button
                    type="button"
                    className="hero-secondary-button"
                    onClick={() => setOrdersOpen(true)}
                  >
                    Track an Order
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hero-secondary-button"
                    onClick={() => setAuthOpen(true)}
                  >
                    Sign in for Full Access
                  </button>
                )}
              </div>

              <LiveStudioPlacard onSelectCategory={handleCraftSelect} />
            </div>

            <div className="hero-visual">
              <TiltCard className="hero-arch-tilt">
                <div className="hero-arch-frame">
                  <img
                    src={PRODUCT_ASSET_IMAGES.bridalBangles}
                    alt="Handcrafted magenta and plum bridal silk thread bangles with kundan and pearl work"
                  />
                </div>
              </TiltCard>

              <div className="hero-thumb-strip" aria-label="Featured collections">
                <button
                  type="button"
                  className="hero-thumb"
                  onClick={() => handleCraftSelect("Silk Thread Bangles")}
                  title="Silk Thread Bangles"
                >
                  <img
                    src={PRODUCT_ASSET_IMAGES.bangles}
                    alt="Silk thread bangles"
                  />
                  <span>Bangles</span>
                </button>

                <button
                  type="button"
                  className="hero-thumb"
                  onClick={() => handleCraftSelect("Earrings")}
                  title="Festive Earrings"
                >
                  <img
                    src={PRODUCT_ASSET_IMAGES.earrings}
                    alt="Floral stone earrings"
                  />
                  <span>Earrings</span>
                </button>

                <button
                  type="button"
                  className="hero-thumb"
                  onClick={() => handleCraftSelect("Saree Pins")}
                  title="Antique Saree Pins"
                >
                  <img
                    src={PRODUCT_ASSET_IMAGES.sareePins}
                    alt="Antique saree pins"
                  />
                  <span>Saree Pins</span>
                </button>
              </div>

              <div className="hero-badge">
                <span>ARTISAN STUDIO</span>
                <strong>4 Signature Crafts</strong>
              </div>
            </div>
          </section>

          {/* Moving live placard marquee */}
          <LiveMarqueePlacards />

          {/* Craft showcase strip */}
          <RevealOnScroll>
            <section className="craft-strip" aria-label="Curated categories">
              <div className="craft-grid">
                {CRAFT_SHOWCASE.map((item) => (
                  <button
                    type="button"
                    key={item.title}
                    className="craft-card"
                    onClick={() => handleCraftSelect(item.category)}
                  >
                    <div className="craft-card-thumb">
                      <img src={item.image} alt={item.title} />
                    </div>
                    <div className="craft-card-text">
                      <strong>{item.title}</strong>
                      <span>{item.subtitle}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </RevealOnScroll>

          {/* Category filter + Product listing */}
          <section className="shop-section" id="shop">
            <RevealOnScroll>
              <div className="section-heading">
                <p className="eyebrow">MADE FOR YOUR MOMENTS</p>
                <h2>Our Collection</h2>
                <p>
                  {authUser
                    ? "Select any piece below to choose shades, check availability, and add to your bag."
                    : "Browse our handcrafted showcase. Sign in to unlock full product details, pricing, shades, and ordering."}
                </p>
              </div>
            </RevealOnScroll>

            {!authUser && (
              <RevealOnScroll delayMs={60}>
                <div className="member-gate-banner">
                  <div>
                    <span className="eyebrow">PRIVATE BOUTIQUE ACCESS</span>
                    <strong>
                      Sign in to unlock prices, available shades, bag, checkout
                      &amp; live order tracking
                    </strong>
                  </div>
                  <button
                    type="button"
                    className="member-gate-button"
                    onClick={() => setAuthOpen(true)}
                  >
                    Sign in Now →
                  </button>
                </div>
              </RevealOnScroll>
            )}

            <div className="category-list" role="tablist" aria-label="Product categories">
              {categories.map((category) => {
                const count =
                  category === "All Products"
                    ? products.length
                    : products.filter(
                        (p) =>
                          p.category?.toLowerCase() === category.toLowerCase()
                      ).length;

                return (
                  <button
                    type="button"
                    key={category}
                    role="tab"
                    aria-selected={selectedCategory === category}
                    className={
                      selectedCategory === category
                        ? "category-chip active"
                        : "category-chip"
                    }
                    onClick={() => setSelectedCategory(category)}
                  >
                    <span>{category}</span>
                    <span className="category-chip-count">{count}</span>
                  </button>
                );
              })}
            </div>

            {error && authUser && (
              <div className="catalog-banner" role="status">
                <span>{error}</span>
                {usingPreviewCatalog && (
                  <button
                    type="button"
                    className="catalog-retry-button"
                    onClick={loadProducts}
                  >
                    Retry backend
                  </button>
                )}
              </div>
            )}

            {loading ? (
              <div className="product-grid" aria-label="Loading products">
                {[1, 2, 3, 4].map((slot) => (
                  <div className="product-card skeleton-card" key={slot}>
                    <div className="skeleton skeleton-image" />
                    <div className="skeleton skeleton-line" />
                    <div className="skeleton skeleton-line short" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <p className="empty-message">
                No products found in this category.
              </p>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((product, idx) => {
                  const imageSrc = resolveProductImage(product);
                  const stock = Number(product.stockQuantity ?? 0);
                  const colors = parseProductColors(product);

                  return (
                    <RevealOnScroll key={product.id} delayMs={idx * 70}>
                      <TiltCard className="product-tilt-wrap">
                        <article className="product-card">
                          <button
                            type="button"
                            className="product-image"
                            onClick={() => openProductDetails(product)}
                            aria-label={
                              authUser
                                ? `View ${product.name}`
                                : `Sign in to view ${product.name}`
                            }
                          >
                            <img src={imageSrc} alt={product.name} />
                            {product.label && (
                              <span className="product-label">
                                {product.label}
                              </span>
                            )}
                          </button>

                          <div className="product-info">
                            <div className="product-meta-row">
                              <span className="product-category">
                                {product.category}
                              </span>
                              {authUser && (
                                <span
                                  className={`stock-text ${
                                    stock <= 0 ? "out" : stock <= 10 ? "low" : ""
                                  }`}
                                >
                                  {stock <= 0
                                    ? "Out of stock"
                                    : stock <= 10
                                      ? `Only ${stock} left`
                                      : "In stock"}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              className="product-title-button"
                              onClick={() => openProductDetails(product)}
                            >
                              <h3>{product.name}</h3>
                            </button>

                            {authUser ? (
                              <>
                                <p className="product-description">
                                  {product.description ||
                                    "A handcrafted accessory selected with care."}
                                </p>

                                <div className="product-price-row">
                                  <span className="product-price">
                                    {formatPrice(product.price)}
                                  </span>
                                  {colors.length > 0 && (
                                    <span className="product-colors-count">
                                      {colors.length}{" "}
                                      {colors.length === 1 ? "shade" : "shades"}
                                    </span>
                                  )}
                                </div>

                                <div className="product-card-actions">
                                  <button
                                    type="button"
                                    className="view-details-button"
                                    onClick={() => openProductDetails(product)}
                                  >
                                    View Details
                                  </button>

                                  <button
                                    type="button"
                                    className="add-button"
                                    disabled={stock <= 0}
                                    onClick={() => openProductDetails(product)}
                                  >
                                    <span>
                                      {stock <= 0 ? "Sold Out" : "Select & Add"}
                                    </span>
                                    <span aria-hidden="true">→</span>
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="visitor-card-footer">
                                <p className="visitor-locked-note">
                                  Sign in to view price, shades &amp; craft details
                                </p>
                                <button
                                  type="button"
                                  className="visitor-unlock-button"
                                  onClick={() => openProductDetails(product)}
                                >
                                  <span>Unlock Details</span>
                                  <span aria-hidden="true">→</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      </TiltCard>
                    </RevealOnScroll>
                  );
                })}
              </div>
            )}
          </section>

          {/* Selected product details: signed-in users only */}
          {authUser && selectedProduct && (
            <section
              className="product-detail-section"
              id="product-details"
              aria-label="Product details"
            >
              <button
                type="button"
                className="back-to-shop-button"
                onClick={() => setSelectedProduct(null)}
              >
                ← Back to Collection
              </button>

              <div className="product-detail-layout">
                <div className="product-detail-image">
                  <img
                    src={resolveProductImage(selectedProduct)}
                    alt={selectedProduct.name}
                  />
                </div>

                <div className="product-detail-info">
                  <div className="detail-badges">
                    <span className="eyebrow">
                      {selectedProduct.category || "TULIVO COLLECTION"}
                    </span>
                    {selectedProduct.label && (
                      <span className="product-detail-label">
                        {selectedProduct.label}
                      </span>
                    )}
                  </div>

                  <h2>{selectedProduct.name}</h2>

                  <p className="product-detail-price">
                    {formatPrice(selectedProduct.price)}
                  </p>

                  <p className="product-detail-description">
                    {selectedProduct.description ||
                      "A handcrafted accessory selected with care."}
                  </p>

                  <p className="product-stock">
                    {Number(selectedProduct.stockQuantity) > 0
                      ? `In stock (${selectedProduct.stockQuantity} available)`
                      : "Currently out of stock"}
                  </p>

                  {selectedProductColors.length > 0 && (
                    <div className="detail-color-selector">
                      <p>
                        Shade:{" "}
                        <span>{selectedColor || "Select a shade"}</span>
                      </p>

                      <div className="detail-color-options">
                        {selectedProductColors.map((color) => {
                          const swatch =
                            COLOR_SWATCH_MAP[color.toLowerCase()] || "#c59238";

                          return (
                            <button
                              type="button"
                              key={color}
                              className={`detail-color-button ${
                                selectedColor === color ? "selected" : ""
                              }`}
                              onClick={() => setSelectedColor(color)}
                            >
                              <span
                                className="color-dot"
                                style={{ backgroundColor: swatch }}
                                aria-hidden="true"
                              />
                              <span>{color}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="detail-quantity">
                    <span>Quantity</span>

                    <div className="quantity-controls">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          setDetailQuantity((q) => Math.max(1, q - 1))
                        }
                        disabled={detailQuantity <= 1}
                      >
                        −
                      </button>

                      <span>{detailQuantity}</span>

                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          setDetailQuantity((q) =>
                            Math.min(
                              Number(selectedProduct.stockQuantity),
                              q + 1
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
                    className="checkout-button detail-add-button"
                    disabled={Number(selectedProduct.stockQuantity) <= 0}
                    onClick={() => {
                      if (
                        selectedProductColors.length > 0 &&
                        !selectedColor
                      ) {
                        setNotice("Please select a shade first.");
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
                    Add to Bag —{" "}
                    {formatPrice(
                      Number(selectedProduct.price) * detailQuantity
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Our story */}
          <RevealOnScroll>
            <section className="story-section" id="our-story">
              <div className="story-inner">
                <div className="story-gallery" aria-hidden="true">
                  <img
                    src={PRODUCT_ASSET_IMAGES.bangles}
                    alt=""
                    className="story-photo-main"
                  />
                  <img
                    src={PRODUCT_ASSET_IMAGES.sareePins}
                    alt=""
                    className="story-photo-accent"
                  />
                </div>

                <div className="story-copy">
                  <p className="eyebrow">A LITTLE ABOUT US</p>
                  <h2>Made with care, chosen with love.</h2>
                  <p>
                    Tulivo celebrates thoughtful details, handcrafted Indian
                    artistry, and everyday heirlooms that make festive and
                    bridal moments feel truly personal.
                  </p>
                  <p>
                    From hand-wrapped silk thread bangles to stone-studded
                    earrings and ornate saree pins, every piece is finished in
                    small batches with enduring charm.
                  </p>
                </div>
              </div>
            </section>
          </RevealOnScroll>
        </main>
      )}

      {/* Shopping bag drawer: available only after sign-in */}
      {authUser && cartOpen && (
        <div
          className="cart-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setCartOpen(false);
            }
          }}
        >
          <aside className="cart-drawer" aria-label="Shopping bag">
            <div className="cart-header">
              <div>
                <p className="eyebrow">TULIVO BAG</p>
                <h2>Your Bag ({totalItems})</h2>
              </div>

              <button
                type="button"
                className="cart-close"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <div className="empty-cart-icon" aria-hidden="true">
                  ✦
                </div>
                <h3>Your bag is waiting for something special</h3>
                <p>
                  Explore our handcrafted bangles, earrings, and saree pins to
                  begin your order.
                </p>
                <button
                  type="button"
                  className="checkout-button"
                  onClick={() => setCartOpen(false)}
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <article
                      className="cart-item"
                      key={`${item.id}-${item.selectedColor || ""}`}
                    >
                      <img
                        src={resolveProductImage(item)}
                        alt={item.name}
                      />

                      <div className="cart-item-details">
                        <h3>{item.name}</h3>

                        {item.selectedColor && (
                          <p className="cart-item-color">
                            Shade: {item.selectedColor}
                          </p>
                        )}

                        <p>{formatPrice(item.price)} each</p>

                        <div className="cart-item-controls-row">
                          <div className="quantity-controls">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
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
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() =>
                                changeQuantity(
                                  item.id,
                                  item.selectedColor,
                                  1
                                )
                              }
                              disabled={
                                item.quantity >= Number(item.stockQuantity)
                              }
                            >
                              +
                            </button>
                          </div>

                          <strong className="cart-item-total">
                            {formatPrice(Number(item.price) * item.quantity)}
                          </strong>
                        </div>

                        <button
                          type="button"
                          className="remove-item-button"
                          onClick={() =>
                            removeFromCart(item.id, item.selectedColor)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="subtotal-row">
                    <span>Subtotal</span>
                    <strong>{formatPrice(subtotal)}</strong>
                  </div>

                  <p className="shipping-note">
                    Cash on Delivery available. Final total is confirmed at
                    checkout.
                  </p>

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

                  <button
                    type="button"
                    className="continue-shopping-button"
                    onClick={() => setCartOpen(false)}
                  >
                    Continue Shopping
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
          formatPrice={formatPrice}
          onBack={() => setCheckoutOpen(false)}
          onOrderPlaced={() => {
            setCart([]);
            loadProducts();
            setNotice("Your order has been placed successfully.");
          }}
        />
      )}

      {/* Sign-in / Register modal */}
      {authOpen && !authUser && (
        <Login
          onClose={() => setAuthOpen(false)}
          onSuccess={(user) => {
            setAuthUser(user);
            setAuthOpen(false);
            if (user?.role === "ADMIN") {
              setOrdersOpen(false);
              setAdminOpen(true);
              setNotice(`Welcome, ${user.fullName}! Admin Studio is ready.`);
            } else {
              setNotice(`Welcome, ${user.fullName}! Full access unlocked.`);
            }
          }}
        />
      )}

      <footer className="footer">
        <div className="footer-inner">
          <a
            className="brand footer-brand"
            href="#home"
            onClick={() => {
              setOrdersOpen(false);
              setAdminOpen(false);
            }}
          >
            <img
              src={TULIVO_LOGO}
              alt="Tulivo logo"
              className="brand-logo"
            />
            <span className="brand-text">
              TULIV<span className="brand-o">O</span>
              <small>The Finest Ever Made</small>
            </span>
          </a>

          <p>Handcrafted with love. Made for your moments.</p>

          <div className="footer-links">
            <a
              href="#home"
              onClick={() => {
                setOrdersOpen(false);
                setAdminOpen(false);
              }}
            >
              Home
            </a>
            <a
              href="#shop"
              onClick={() => {
                setOrdersOpen(false);
                setAdminOpen(false);
              }}
            >
              Collection
            </a>
            <a
              href="#our-story"
              onClick={() => {
                setOrdersOpen(false);
                setAdminOpen(false);
              }}
            >
              Our Story
            </a>
            {authUser && (
              <button
                type="button"
                className="footer-link-button"
                onClick={() => {
                  setAdminOpen(false);
                  setOrdersOpen(true);
                }}
              >
                Track Order
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                className="footer-link-button"
                onClick={() => {
                  setOrdersOpen(false);
                  setAdminOpen(true);
                }}
              >
                Admin Studio
              </button>
            )}
          </div>
        </div>

        <div className="footer-bottom">
          © {new Date().getFullYear()} Tulivo — The Finest Ever Made. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default App;
