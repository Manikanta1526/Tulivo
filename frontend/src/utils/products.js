import banglesImg from "../assets/bangles.jpeg";
import bridalBanglesImg from "../assets/bridal bangles.jpeg";
import earringsImg from "../assets/ear rings.jpeg";
import sareePinsImg from "../assets/saree pins.jpeg";
import tulivoLogo from "../assets/tulivo-logo.jpg";

export const BACKEND_ORIGIN = "http://localhost:8080";

export const TULIVO_LOGO = tulivoLogo;

export const PRODUCT_ASSET_IMAGES = {
  bangles: banglesImg,
  bridalBangles: bridalBanglesImg,
  earrings: earringsImg,
  sareePins: sareePinsImg,
};

/**
 * Resolve each product image:
 * - Custom backend uploads (/api/uploads/...) or custom URLs added via Admin are used directly.
 * - Original Unsplash seed URLs or missing URLs map to Tulivo's 4 real studio assets.
 */
export function resolveProductImage(product) {
  if (!product) {
    return banglesImg;
  }

  const rawUrl = typeof product.imageUrl === "string" ? product.imageUrl.trim() : "";

  if (rawUrl && !rawUrl.includes("images.unsplash.com")) {
    if (rawUrl.startsWith("/api/")) {
      return `${BACKEND_ORIGIN}${rawUrl}`;
    }
    return rawUrl;
  }

  const text = `${product.name || ""} ${product.label || ""} ${product.category || ""}`.toLowerCase();

  if (text.includes("bridal")) {
    return bridalBanglesImg;
  }
  if (text.includes("earring") || text.includes("ear ring") || text.includes("stud")) {
    return earringsImg;
  }
  if (text.includes("saree") || text.includes("pin") || text.includes("brooch")) {
    return sareePinsImg;
  }
  if (text.includes("bangle")) {
    return banglesImg;
  }

  return banglesImg;
}

export function parseProductColors(product) {
  if (!product) {
    return [];
  }

  if (Array.isArray(product.colors)) {
    return product.colors.map((c) => String(c).trim()).filter(Boolean);
  }

  if (typeof product.availableColors === "string" && product.availableColors.trim()) {
    return product.availableColors
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
  }

  return [];
}

export function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

export const COLOR_SWATCH_MAP = {
  red: "#c44545",
  maroon: "#75222c",
  green: "#2f6b47",
  pink: "#d95d82",
  blue: "#2e548a",
  gold: "#d69636",
  silver: "#b8bdc2",
  ivory: "#f2eadc",
  purple: "#5d2d6b",
  black: "#2b2426",
  coral: "#c45b4e",
};

export const CRAFT_SHOWCASE = [
  {
    title: "Silk Thread Bangles",
    subtitle: "Hand-wrapped zari & mirror work",
    image: banglesImg,
    category: "Silk Thread Bangles",
  },
  {
    title: "Bridal Bangle Sets",
    subtitle: "Kundan stones & pearl detailing",
    image: bridalBanglesImg,
    category: "Silk Thread Bangles",
  },
  {
    title: "Festive Earrings",
    subtitle: "Floral stone-studded classics",
    image: earringsImg,
    category: "Earrings",
  },
  {
    title: "Antique Saree Pins",
    subtitle: "Ornate gold-finish drape accents",
    image: sareePinsImg,
    category: "Saree Pins",
  },
];

export const FALLBACK_PRODUCTS = [
  {
    id: 1,
    name: "Classic Silk Thread Bangles",
    description:
      "Handcrafted silk thread bangles accented with golden zari weave and delicate mirror work for everyday elegance.",
    category: "Silk Thread Bangles",
    price: 299.0,
    imageUrl: banglesImg,
    availableColors: "Red, Green, Pink, Blue",
    stockQuantity: 30,
    label: "BESTSELLER",
  },
  {
    id: 2,
    name: "Traditional Gold-Tone Earrings",
    description:
      "Intricate floral stone-studded earrings crafted to brighten festive and traditional celebrations.",
    category: "Earrings",
    price: 249.0,
    imageUrl: earringsImg,
    availableColors: "Gold",
    stockQuantity: 20,
    label: "POPULAR",
  },
  {
    id: 3,
    name: "Elegant Bridal Bangle Set",
    description:
      "Rich magenta and royal plum silk thread bangles embellished with kundan stones and pearl chains for bridal celebrations.",
    category: "Silk Thread Bangles",
    price: 899.0,
    imageUrl: bridalBanglesImg,
    availableColors: "Red, Maroon, Green",
    stockQuantity: 10,
    label: "BRIDAL",
  },
  {
    id: 4,
    name: "Traditional Saree Pins",
    description:
      "Ornate antique gold-finish saree pins set with vibrant jewel-toned stones for effortless, graceful draping.",
    category: "Saree Pins",
    price: 199.0,
    imageUrl: sareePinsImg,
    availableColors: "Gold, Silver",
    stockQuantity: 25,
    label: "NEW",
  },
];
