import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BACKEND_ORIGIN,
  formatPrice,
  resolveProductImage,
} from "./utils/products";
import "./App.css";

const ADMIN_API_URL = `${BACKEND_ORIGIN}/api/admin`;
const CSRF_API_URL = `${BACKEND_ORIGIN}/api/auth/csrf`;

const INITIAL_PRODUCT_FORM = {
  name: "",
  category: "Silk Thread Bangles",
  price: "",
  stockQuantity: "10",
  availableColors: "",
  label: "NEW",
  description: "",
  imageUrl: "",
};

export default function AdminPanel({
  authUser,
  onBack,
  onCatalogChanged,
  onNotice,
}) {
  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [dispatchInputs, setDispatchInputs] = useState({});
  const [busyOrderId, setBusyOrderId] = useState(null);

  const [productForm, setProductForm] = useState(INITIAL_PRODUCT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [stockDrafts, setStockDrafts] = useState({});
  const [busyProductId, setBusyProductId] = useState(null);

  async function getCsrfToken() {
    const response = await fetch(CSRF_API_URL, {
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Could not verify security token.");
    }
    const data = await response.json();
    return data.token;
  }

  const fetchAdminPayload = useCallback(async () => {
    const [ordersRes, productsRes] = await Promise.all([
      fetch(`${ADMIN_API_URL}/orders`, { credentials: "include" }),
      fetch(`${ADMIN_API_URL}/products`, { credentials: "include" }),
    ]);

    if (ordersRes.status === 401 || ordersRes.status === 403) {
      throw new Error("Admin access is required to view this dashboard.");
    }

    if (!ordersRes.ok || !productsRes.ok) {
      throw new Error("Could not load admin dashboard data.");
    }

    const [ordersData, productsData] = await Promise.all([
      ordersRes.json(),
      productsRes.json(),
    ]);

    return {
      safeOrders: Array.isArray(ordersData) ? ordersData : [],
      safeProducts: Array.isArray(productsData) ? productsData : [],
    };
  }, []);

  const applyAdminData = useCallback(({ safeOrders, safeProducts }) => {
    setOrders(safeOrders);
    setProducts(safeProducts);

    const nextDispatch = {};
    safeOrders.forEach((order) => {
      nextDispatch[order.orderId] = order.dispatchId || "";
    });
    setDispatchInputs(nextDispatch);

    const nextStock = {};
    safeProducts.forEach((product) => {
      nextStock[product.id] = String(product.stockQuantity ?? 0);
    });
    setStockDrafts(nextStock);
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const payload = await fetchAdminPayload();
      applyAdminData(payload);
    } catch (err) {
      setError(err.message || "Unable to load admin workspace.");
    } finally {
      setLoading(false);
    }
  }, [fetchAdminPayload, applyAdminData]);

  useEffect(() => {
    let active = true;

    fetchAdminPayload()
      .then((payload) => {
        if (!active) return;
        applyAdminData(payload);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load admin workspace.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchAdminPayload, applyAdminData]);

  const metrics = useMemo(() => {
    const placed = orders.filter((o) => o.status === "PLACED").length;
    const approved = orders.filter((o) => o.status === "APPROVED").length;
    const dispatched = orders.filter((o) => o.status === "DISPATCHED").length;
    const revenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      total: orders.length,
      placed,
      approved,
      dispatched,
      revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") {
      return orders;
    }
    return orders.filter((order) => order.status === statusFilter);
  }, [orders, statusFilter]);

  async function handleApproveOrder(orderId) {
    setBusyOrderId(orderId);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(
        `${ADMIN_API_URL}/orders/${orderId}/approve`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "X-XSRF-TOKEN": csrfToken,
          },
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not approve order.");
      }

      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? data : o))
      );
      onNotice?.(`Order #${orderId} approved for the customer.`);
    } catch (err) {
      onNotice?.(err.message || "Could not approve order.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleDispatchOrder(orderId) {
    const dispatchId = (dispatchInputs[orderId] || "").trim();
    if (!dispatchId) {
      onNotice?.("Please enter a dispatch ID before dispatching.");
      return;
    }

    setBusyOrderId(orderId);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(
        `${ADMIN_API_URL}/orders/${orderId}/dispatch`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": csrfToken,
          },
          body: JSON.stringify({ dispatchId }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not save dispatch ID.");
      }

      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? data : o))
      );
      onNotice?.(
        `Order #${orderId} dispatched with ID "${data.dispatchId}".`
      );
    } catch (err) {
      onNotice?.(err.message || "Could not dispatch order.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleOrderStatusChange(orderId, status) {
    setBusyOrderId(orderId);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(
        `${ADMIN_API_URL}/orders/${orderId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": csrfToken,
          },
          body: JSON.stringify({
            status,
            dispatchId: (dispatchInputs[orderId] || "").trim() || null,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not update order status.");
      }

      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? data : o))
      );
      onNotice?.(`Order #${orderId} updated to ${status}.`);
    } catch (err) {
      onNotice?.(err.message || "Could not update order status.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingImage(true);
    try {
      const csrfToken = await getCsrfToken();
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${ADMIN_API_URL}/uploads`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-XSRF-TOKEN": csrfToken,
        },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not upload image.");
      }

      setProductForm((prev) => ({
        ...prev,
        imageUrl: data.url,
      }));
      onNotice?.("Product image uploaded successfully.");
    } catch (err) {
      onNotice?.(err.message || "Image upload failed.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleCreateProduct(event) {
    event.preventDefault();

    if (!productForm.name.trim()) {
      onNotice?.("Product name is required.");
      return;
    }

    const numericPrice = Number(productForm.price);
    const numericQty = Number(productForm.stockQuantity);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      onNotice?.("Enter a valid price greater than zero.");
      return;
    }

    if (!Number.isInteger(numericQty) || numericQty < 0) {
      onNotice?.("Enter a valid stock quantity (0 or more).");
      return;
    }

    setCreatingProduct(true);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(`${ADMIN_API_URL}/products`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify({
          name: productForm.name.trim(),
          category: productForm.category.trim(),
          price: numericPrice,
          stockQuantity: numericQty,
          availableColors: productForm.availableColors.trim(),
          label: productForm.label.trim() || "NEW",
          description: productForm.description.trim(),
          imageUrl: productForm.imageUrl.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not add product.");
      }

      setProducts((prev) => [...prev, data]);
      setStockDrafts((prev) => ({
        ...prev,
        [data.id]: String(data.stockQuantity ?? 0),
      }));
      setProductForm(INITIAL_PRODUCT_FORM);
      onCatalogChanged?.();
      onNotice?.(`"${data.name}" added to Tulivo storefront.`);
    } catch (err) {
      onNotice?.(err.message || "Could not add product.");
    } finally {
      setCreatingProduct(false);
    }
  }

  async function handleUpdateStock(productId) {
    const qty = Number(stockDrafts[productId]);
    if (!Number.isInteger(qty) || qty < 0) {
      onNotice?.("Quantity must be a whole number (0 or more).");
      return;
    }

    setBusyProductId(productId);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(`${ADMIN_API_URL}/products/${productId}`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify({ stockQuantity: qty }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not update quantity.");
      }

      setProducts((prev) => prev.map((p) => (p.id === productId ? data : p)));
      onCatalogChanged?.();
      onNotice?.(`Updated stock for "${data.name}" to ${data.stockQuantity}.`);
    } catch (err) {
      onNotice?.(err.message || "Could not update quantity.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleDeleteProduct(product) {
    if (
      !window.confirm(
        `Delete "${product.name}" from your storefront? Past customer orders will keep their item details.`
      )
    ) {
      return;
    }

    setBusyProductId(product.id);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(`${ADMIN_API_URL}/products/${product.id}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "X-XSRF-TOKEN": csrfToken,
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not delete product.");
      }

      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      onCatalogChanged?.();
      onNotice?.(`"${product.name}" deleted.`);
    } catch (err) {
      onNotice?.(err.message || "Could not delete product.");
    } finally {
      setBusyProductId(null);
    }
  }

  const previewSrc = productForm.imageUrl
    ? resolveProductImage({
        name: productForm.name,
        category: productForm.category,
        imageUrl: productForm.imageUrl,
      })
    : "";

  return (
    <main className="admin-page" id="main-content">
      <div className="admin-top-bar">
        <button type="button" className="back-to-shop-button" onClick={onBack}>
          ← Back to storefront
        </button>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={loadAdminData}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      <section className="admin-header">
        <p className="eyebrow">TULIVO ADMIN STUDIO</p>
        <h1>Store &amp; Order Management</h1>
        <p>
          Signed in as <strong>{authUser?.email}</strong>. Review placed orders,
          approve purchases, attach dispatch tracking IDs, and manage your
          product catalog.
        </p>
      </section>

      <section className="admin-metrics" aria-label="Store metrics">
        <div className="admin-metric-card">
          <span>Total Orders</span>
          <strong>{metrics.total}</strong>
        </div>
        <div className="admin-metric-card highlight">
          <span>Awaiting Approval</span>
          <strong>{metrics.placed}</strong>
        </div>
        <div className="admin-metric-card">
          <span>Approved</span>
          <strong>{metrics.approved}</strong>
        </div>
        <div className="admin-metric-card">
          <span>Dispatched</span>
          <strong>{metrics.dispatched}</strong>
        </div>
        <div className="admin-metric-card">
          <span>Order Value</span>
          <strong>{formatPrice(metrics.revenue)}</strong>
        </div>
      </section>

      <div className="admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "orders"}
          className={activeTab === "orders" ? "active" : ""}
          onClick={() => setActiveTab("orders")}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "products"}
          className={activeTab === "products" ? "active" : ""}
          onClick={() => setActiveTab("products")}
        >
          Products &amp; Inventory ({products.length})
        </button>
      </div>

      {error && (
        <p className="order-error" role="alert">
          {error}
        </p>
      )}

      {activeTab === "orders" && (
        <section className="admin-orders-section">
          <div className="admin-filter-row">
            {["ALL", "PLACED", "APPROVED", "DISPATCHED", "DELIVERED", "CANCELLED"].map(
              (status) => (
                <button
                  type="button"
                  key={status}
                  className={`category-chip ${
                    statusFilter === status ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "ALL" ? "All Orders" : status}
                </button>
              )
            )}
          </div>

          {!loading && filteredOrders.length === 0 ? (
            <div className="admin-empty-box">
              No orders found in this view.
            </div>
          ) : (
            <div className="admin-orders-list">
              {filteredOrders.map((order) => (
                <article className="admin-order-card" key={order.orderId}>
                  <div className="admin-order-head">
                    <div>
                      <span className="eyebrow">ORDER #{order.orderId}</span>
                      <h3>{order.customerName}</h3>
                      <p className="admin-order-meta">
                        Phone: <strong>{order.phone}</strong>
                        {order.email ? ` • ${order.email}` : ""}
                        {order.accountEmail &&
                        order.accountEmail !== order.email
                          ? ` • Account: ${order.accountEmail}`
                          : ""}
                      </p>
                      <p className="admin-order-meta">
                        Placed:{" "}
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleString("en-IN")
                          : "—"}
                      </p>
                    </div>

                    <div className="admin-order-status-col">
                      <span
                        className={`order-status ${(order.status || "").toLowerCase()}`}
                      >
                        {order.status}
                      </span>
                      <strong className="admin-order-total">
                        {formatPrice(order.totalAmount)}
                      </strong>
                      <span className="admin-payment-tag">
                        {order.paymentMethod}
                      </span>
                    </div>
                  </div>

                  <div className="admin-order-address">
                    <strong>Delivery Address:</strong> {order.deliveryAddress}
                  </div>

                  <div className="admin-order-items">
                    {(order.items || []).map((item, idx) => (
                      <div
                        className="admin-order-item-row"
                        key={`${order.orderId}-${idx}`}
                      >
                        <span>
                          {item.productName}
                          {item.selectedColor ? ` (${item.selectedColor})` : ""}{" "}
                          × {item.quantity}
                        </span>
                        <strong>{formatPrice(item.lineTotal)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="admin-order-actions">
                    {order.status === "PLACED" && (
                      <button
                        type="button"
                        className="admin-approve-button"
                        disabled={busyOrderId === order.orderId}
                        onClick={() => handleApproveOrder(order.orderId)}
                      >
                        {busyOrderId === order.orderId
                          ? "Updating..."
                          : "✓ Accept & Approve Order"}
                      </button>
                    )}

                    {order.status !== "CANCELLED" && (
                      <div className="admin-dispatch-box">
                        <label
                          htmlFor={`dispatch-${order.orderId}`}
                          className="sr-only"
                        >
                          Dispatch ID for order {order.orderId}
                        </label>
                        <input
                          id={`dispatch-${order.orderId}`}
                          type="text"
                          placeholder="Enter Dispatch / Tracking ID (e.g. INDPOST-88412)"
                          value={dispatchInputs[order.orderId] || ""}
                          onChange={(e) =>
                            setDispatchInputs((prev) => ({
                              ...prev,
                              [order.orderId]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="admin-dispatch-button"
                          disabled={busyOrderId === order.orderId}
                          onClick={() => handleDispatchOrder(order.orderId)}
                        >
                          {order.dispatchId
                            ? "Update Dispatch ID"
                            : "Dispatch Order"}
                        </button>
                      </div>
                    )}

                    <div className="admin-secondary-actions">
                      {order.status === "DISPATCHED" && (
                        <button
                          type="button"
                          className="admin-outline-button"
                          disabled={busyOrderId === order.orderId}
                          onClick={() =>
                            handleOrderStatusChange(order.orderId, "DELIVERED")
                          }
                        >
                          Mark Delivered
                        </button>
                      )}
                      {order.status !== "DELIVERED" &&
                        order.status !== "CANCELLED" && (
                          <button
                            type="button"
                            className="admin-danger-outline"
                            disabled={busyOrderId === order.orderId}
                            onClick={() =>
                              handleOrderStatusChange(
                                order.orderId,
                                "CANCELLED"
                              )
                            }
                          >
                            Cancel Order
                          </button>
                        )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "products" && (
        <section className="admin-products-section">
          <div className="admin-products-grid">
            <form className="admin-product-form" onSubmit={handleCreateProduct}>
              <h2>Add New Product</h2>
              <p className="admin-form-subtitle">
                Add product details, colors, price, stock quantity, and upload
                an image.
              </p>

              <label htmlFor="admin-prod-name">Product name *</label>
              <input
                id="admin-prod-name"
                type="text"
                placeholder="e.g. Royal Kundan Silk Bangles"
                value={productForm.name}
                onChange={(e) =>
                  setProductForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />

              <div className="admin-form-two-col">
                <div>
                  <label htmlFor="admin-prod-category">Category *</label>
                  <input
                    id="admin-prod-category"
                    list="tulivo-categories"
                    placeholder="Silk Thread Bangles"
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    required
                  />
                  <datalist id="tulivo-categories">
                    <option value="Silk Thread Bangles" />
                    <option value="Earrings" />
                    <option value="Saree Pins" />
                    <option value="Bridal Sets" />
                  </datalist>
                </div>

                <div>
                  <label htmlFor="admin-prod-label">Tag / Badge</label>
                  <input
                    id="admin-prod-label"
                    type="text"
                    placeholder="NEW / BESTSELLER / BRIDAL"
                    value={productForm.label}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        label: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="admin-form-two-col">
                <div>
                  <label htmlFor="admin-prod-price">Price (₹) *</label>
                  <input
                    id="admin-prod-price"
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="499"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div>
                  <label htmlFor="admin-prod-qty">Stock Quantity *</label>
                  <input
                    id="admin-prod-qty"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="20"
                    value={productForm.stockQuantity}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        stockQuantity: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <label htmlFor="admin-prod-colors">
                Available Colors (comma-separated)
              </label>
              <input
                id="admin-prod-colors"
                type="text"
                placeholder="Red, Green, Gold, Maroon"
                value={productForm.availableColors}
                onChange={(e) =>
                  setProductForm((prev) => ({
                    ...prev,
                    availableColors: e.target.value,
                  }))
                }
              />

              <label htmlFor="admin-prod-image-file">Upload Product Image</label>
              <div className="admin-upload-row">
                <input
                  id="admin-prod-image-file"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                />
                {uploadingImage && (
                  <span className="admin-upload-status">Uploading...</span>
                )}
              </div>

              <label htmlFor="admin-prod-image-url">
                Or Paste Image URL
              </label>
              <input
                id="admin-prod-image-url"
                type="text"
                placeholder="/api/uploads/... or https://..."
                value={productForm.imageUrl}
                onChange={(e) =>
                  setProductForm((prev) => ({
                    ...prev,
                    imageUrl: e.target.value,
                  }))
                }
              />

              {previewSrc && (
                <div className="admin-image-preview">
                  <img src={previewSrc} alt="New product preview" />
                </div>
              )}

              <label htmlFor="admin-prod-desc">Description</label>
              <textarea
                id="admin-prod-desc"
                rows={3}
                placeholder="Describe craftsmanship, finish, and occasion..."
                value={productForm.description}
                onChange={(e) =>
                  setProductForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />

              <button
                type="submit"
                className="checkout-button"
                disabled={creatingProduct || uploadingImage}
              >
                {creatingProduct ? "Adding Product..." : "+ Add Product to Store"}
              </button>
            </form>

            <div className="admin-catalog-list">
              <h2>Existing Catalog ({products.length})</h2>

              {products.map((product) => (
                <article className="admin-product-row" key={product.id}>
                  <img
                    src={resolveProductImage(product)}
                    alt={product.name}
                  />

                  <div className="admin-product-row-info">
                    <div className="admin-product-row-head">
                      <h3>{product.name}</h3>
                      <strong>{formatPrice(product.price)}</strong>
                    </div>

                    <p className="admin-order-meta">
                      {product.category}
                      {product.label ? ` • ${product.label}` : ""}
                      {product.availableColors
                        ? ` • Colors: ${product.availableColors}`
                        : ""}
                    </p>

                    <div className="admin-product-row-controls">
                      <div className="admin-stock-editor">
                        <label htmlFor={`stock-${product.id}`}>Qty:</label>
                        <input
                          id={`stock-${product.id}`}
                          type="number"
                          min="0"
                          value={stockDrafts[product.id] ?? "0"}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="admin-outline-button"
                          disabled={busyProductId === product.id}
                          onClick={() => handleUpdateStock(product.id)}
                        >
                          Save Qty
                        </button>
                      </div>

                      <button
                        type="button"
                        className="admin-danger-outline"
                        disabled={busyProductId === product.id}
                        onClick={() => handleDeleteProduct(product)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
