
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight,
  Heart, MapPin, Maximize2, Minus, Plus, RotateCcw, Share2,
  ShieldCheck, ShoppingBag, Star, Truck, X, Zap,
} from "lucide-react";
import type { Product } from "./Products";
import ProductReviews from "./ProductReviews";

/* ---------------- TYPES + STORAGE ---------------- */

type ProductWithImages = Product & { images?: string[]; description?: string };

type BagLine = {
  id: number;
  name: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  img: string;
  color: string;
  size?: string;
  qty: number;
  quantity: number;
};

type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
};

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const load = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
};

const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable
  }
};

const inr = (price: number) =>
  `₹${Number(price || 0).toLocaleString("en-IN")}`;

const addToStoredBag = (
  p: Product,
  qty: number,
  size: string
): { ok: boolean; message?: string } => {
  if (p.stock === 0) {
    return { ok: false, message: "This product is out of stock" };
  }

  const bag = load<Partial<BagLine>[]>("bag", [])
    .map((item) => {
      const q = Number(item.qty ?? item.quantity) || 0;
      return { ...item, qty: q, quantity: q } as BagLine;
    })
    .filter(
      (item) =>
        item &&
        item.name &&
        Number.isFinite(item.price) &&
        item.qty > 0
    );

  const alreadyInBag = bag
    .filter((item) => item.id === p.id)
    .reduce((total, item) => total + item.qty, 0);

  if (p.stock !== undefined && alreadyInBag + qty > p.stock) {
    const left = Math.max(0, p.stock - alreadyInBag);

    return {
      ok: false,
      message:
        left === 0
          ? "You already have all available stock in your bag"
          : `Only ${left} more available`,
    };
  }

  const found = bag.find(
    (item) => item.id === p.id && (item.size ?? "") === size
  );

  let next: BagLine[];

  if (found) {
    next = bag.map((item) =>
      item === found
        ? {
            ...item,
            qty: item.qty + qty,
            quantity: item.qty + qty,
          }
        : item
    );
  } else {
    next = [
      ...bag,
      {
        id: p.id,
        name: p.name,
        title: p.name,
        brand: p.brand,
        category: p.category,
        price: p.price,
        originalPrice: p.originalPrice,
        image: p.image,
        img: p.image,
        color: "",
        ...(size ? { size } : {}),
        qty,
        quantity: qty,
      },
    ];
  }

  save("bag", next);

  window.dispatchEvent(
    new CustomEvent("bag-updated", {
      detail: next.reduce((total, item) => total + item.qty, 0),
    })
  );

  return { ok: true };
};

const getSizes = (product: Product): string[] => {
  if (product.category === "Apparel") {
    return ["XS", "S", "M", "L", "XL"];
  }

  if (product.category === "Footwear") {
    return ["6", "7", "8", "9", "10", "11"];
  }

  return [];
};

const imgFallback = (
  event: React.SyntheticEvent<HTMLImageElement>
) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src =
    "https://placehold.co/800x900/F7ECF2/1F2559?text=Image+Unavailable";
};

const fmtDay = (date: Date) =>
  date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

/* ---------------- PAGE ---------------- */

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [allProducts, setAllProducts] = useState<ProductWithImages[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const product = useMemo(
    () =>
      allProducts.find(
        (item) => Number(item.id) === Number(id)
      ),
    [allProducts, id]
  );

  const [size, setSize] = useState("");
  const [sizeError, setSizeError] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [wishlist, setWishlist] = useState<number[]>(() =>
    load<number[]>("wishlist", [])
  );

  const [activeTab, setActiveTab] = useState("description");
  const [toast, setToast] = useState("");

  const [reviewSummary, setReviewSummary] =
    useState<ReviewSummary>({
      averageRating: 0,
      totalReviews: 0,
    });

  const [activeImage, setActiveImage] = useState(0);
  const [zooming, setZooming] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [lightbox, setLightbox] = useState(false);

  const [pincode, setPincode] = useState(() =>
    load<string>("pincode", "")
  );

  const [delivery, setDelivery] = useState<{
    from: string;
    to: string;
  } | null>(null);

  const [pinError, setPinError] = useState("");
  const [skipped, setSkipped] = useState<number[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [showSticky, setShowSticky] = useState(false);

  const ctaRef = useRef<HTMLDivElement>(null);

  /* Fetch products ONLY from backend */

  useEffect(() => {
    let active = true;

    const fetchProducts = async () => {
      setLoadingProducts(true);
      setFetchError("");

      try {
        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
          throw new Error("Unable to fetch products from server");
        }

        const data = await response.json();

        if (!Array.isArray(data.products)) {
          throw new Error("Invalid products response from server");
        }

        if (active) {
          setAllProducts(data.products);
        }
      } catch (error) {
        console.error("Product fetching error:", error);

        if (active) {
          setFetchError(
            error instanceof Error
              ? error.message
              : "Unable to load products"
          );
          setAllProducts([]);
        }
      } finally {
        if (active) {
          setLoadingProducts(false);
        }
      }
    };

    fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  /* Reset product-specific information */

  useEffect(() => {
    if (!product) return;

    setSize("");
    setSizeError(false);
    setQuantity(1);
    setActiveImage(0);
    setActiveTab("description");
    setSkipped([]);
    setLightbox(false);
    setReviewSummary({
      averageRating: 0,
      totalReviews: 0,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    document.title = `${product.name} | ZentroCart`;

    const previous = load<number[]>("recentlyViewed", []);

    setRecent(
      previous.filter((itemId) => itemId !== product.id).slice(0, 6)
    );

    save(
      "recentlyViewed",
      [
        product.id,
        ...previous.filter((itemId) => itemId !== product.id),
      ].slice(0, 12)
    );
  }, [product?.id]);

  /* Fetch review summary from backend */

  useEffect(() => {
    if (!product?.id) return;

    let active = true;

    const fetchReviewSummary = async () => {
      try {
        const response = await fetch(
          `${API_URL}/reviews/${product.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to fetch review summary"
          );
        }

        if (!active) return;

        setReviewSummary({
          averageRating: Number(data.averageRating || 0),
          totalReviews: Number(data.totalReviews || 0),
        });
      } catch (error) {
        if (active) {
          console.error("Review summary error:", error);
        }
      }
    };

    fetchReviewSummary();

    return () => {
      active = false;
    };
  }, [product?.id]);

  useEffect(() => {
    save("wishlist", wishlist);
    window.dispatchEvent(new Event("wishlist-updated"));
  }, [wishlist]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /* Sticky add-to-bag bar */

  useEffect(() => {
    const element = ctaRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowSticky(
          !entry.isIntersecting &&
            entry.boundingClientRect.top < 0
        );
      },
      { threshold: 0 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [product?.id]);

  /* Images come from backend product record only */

  const images = useMemo(() => {
    if (!product) return [];

    const productImages = Array.isArray(product.images)
      ? product.images.filter(
          (image) => typeof image === "string" && image.trim() !== ""
        )
      : [];

    if (productImages.length > 0) {
      return productImages.map((src, index) => ({
        src,
        label: `Image ${index + 1}`,
      }));
    }

    if (product.image) {
      return [
        {
          src: product.image,
          label: "Product image",
        },
      ];
    }

    return [];
  }, [product]);

  const current = images[activeImage] ?? images[0];

  /* Lightbox keyboard controls */

  useEffect(() => {
    if (!lightbox) return;

    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);

      if (event.key === "ArrowRight" && images.length > 0) {
        setActiveImage((index) => (index + 1) % images.length);
      }

      if (event.key === "ArrowLeft" && images.length > 0) {
        setActiveImage(
          (index) => (index - 1 + images.length) % images.length
        );
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, images.length]);

  /* Related products - backend data only */

  const relatedProducts = useMemo(() => {
    if (!product) return [];

    return allProducts
      .filter(
        (item) =>
          item.id !== product.id &&
          item.category === product.category
      )
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
  }, [allProducts, product]);

  /* Same brand products - backend data only */

  const sameBrand = useMemo(() => {
    if (!product) return [];

    return allProducts
      .filter(
        (item) =>
          item.id !== product.id &&
          item.brand === product.brand &&
          item.category !== product.category
      )
      .slice(0, 4);
  }, [allProducts, product]);

  /* Bundle products - backend data only */

  const bundleItems = useMemo(() => {
    if (!product) return [];

    return allProducts
      .filter(
        (item) =>
          item.id !== product.id &&
          item.category !== product.category &&
          item.stock !== 0
      )
      .sort(
        (a, b) =>
          b.rating - a.rating || b.reviews - a.reviews
      )
      .slice(0, 2);
  }, [allProducts, product]);

  /* Recently viewed products - backend data only */

  const recentProducts = useMemo(
    () =>
      recent
        .map((recentId) =>
          allProducts.find((item) => item.id === recentId)
        )
        .filter(
          (item): item is ProductWithImages => Boolean(item)
        ),
    [recent, allProducts]
  );

  /* Derived values */

  const sizes = product ? getSizes(product) : [];

  const discount =
    product && product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.price) /
            product.originalPrice) *
            100
        )
      : 0;

  const savings = product
    ? product.originalPrice - product.price
    : 0;

  const isWishlisted = product
    ? wishlist.includes(product.id)
    : false;

  const outOfStock = product?.stock === 0;
  const maxStock = product?.stock ?? 99;

  const lowStock =
    product?.stock !== undefined &&
    product.stock > 0 &&
    product.stock <= 6;

  const sku = product
    ? `ZC-${String(product.id).padStart(4, "0")}`
    : "";

  const bundleSelected = bundleItems.filter(
    (item) => !skipped.includes(item.id)
  );

  const bundleTotal =
    (product?.price ?? 0) +
    bundleSelected.reduce(
      (total, item) => total + item.price,
      0
    );

  /* Actions */

  const toggleWishlist = () => {
    if (!product) return;

    if (!localStorage.getItem("token")) {
      sessionStorage.setItem("zentrocart-redirect", "/wishlist");
      navigate("/login");
      return;
    }

    const pid = Number(product.id);
    const exists = wishlist.some((itemId) => Number(itemId) === pid);

    setWishlist((currentList) =>
      exists
        ? currentList.filter((itemId) => Number(itemId) !== pid)
        : [...currentList.map(Number), pid]
    );

    setToast(
      exists
        ? "Removed from wishlist"
        : "Saved to your wishlist"
    );
  };

  const validate = () => {
    if (sizes.length > 0 && !size) {
      setSizeError(true);
      setToast("Please select a size");
      return false;
    }

    return true;
  };

  const addToBag = (): boolean => {
    if (!product || !validate()) return false;

    const result = addToStoredBag(product, quantity, size);

    setToast(
      result.ok
        ? `${quantity > 1 ? `${quantity} × ` : ""}${product.name} added to your bag`
        : result.message ?? "Could not add to bag"
    );

    return result.ok;
  };

  const buyNow = () => {
    if (!product || !validate()) return;

    const result = addToStoredBag(product, quantity, size);

    if (result.ok) {
      navigate("/cart");
    } else {
      setToast(result.message ?? "Could not add to bag");
    }
  };

  const addBundle = () => {
    if (!product) return;

    if (sizes.length > 0 && !size) {
      setSizeError(true);
      setToast("Please select a size for this item first");
      return;
    }

    const lines: [Product, string][] = [
      [product, size],
      ...bundleSelected.map(
        (item): [Product, string] => [item, ""]
      ),
    ];

    let added = 0;

    for (const [item, selectedSize] of lines) {
      if (addToStoredBag(item, 1, selectedSize).ok) {
        added++;
      }
    }

    setToast(
      added === lines.length
        ? `${added} items added to your bag`
        : `${added} of ${lines.length} items added`
    );
  };

  const checkPincode = () => {
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setDelivery(null);
      setPinError("Enter a valid 6-digit pincode");
      return;
    }

    setPinError("");
    save("pincode", pincode);

    setDelivery({
      from: fmtDay(addDays(3)),
      to: fmtDay(addDays(5)),
    });
  };

  const share = async () => {
    if (!product) return;

    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setToast("Link copied to clipboard");
      }
    } catch {
      // Share cancelled
    }
  };

  const onZoomMove = (
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    setOrigin(
      `${((event.clientX - rect.left) / rect.width) * 100}% ${((event.clientY - rect.top) / rect.height) * 100}%`
    );
  };

  const goImage = (direction: 1 | -1) => {
    if (images.length <= 1) return;

    setActiveImage(
      (index) =>
        (index + direction + images.length) % images.length
    );
  };

  const tabs = [
    ["description", "Description"],
    ["specs", "Specifications"],
    ["reviews", `Reviews (${reviewSummary.totalReviews})`],
    ["delivery", "Delivery"],
  ];

  /* Product card */

  const ProductTile = ({
    item,
    index,
  }: {
    item: Product;
    index: number;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.07 }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl"
    >
      <Link
        to={`/products/${item.id}`}
        className="flex flex-1 flex-col"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-beige">
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            onError={imgFallback}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />

          {(item.badge || item.isNew) && (
            <span
              className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold text-white ${
                item.badge ? "bg-rose" : "bg-deep"
              }`}
            >
              {item.badge ?? "New"}
            </span>
          )}

          {item.originalPrice > 0 && (
            <span className="absolute bottom-3 left-3 rounded-full bg-blush px-2.5 py-1 text-[11px] font-bold text-ink">
              {Math.round(
                (1 - item.price / item.originalPrice) * 100
              )}
              % off
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] text-ink/55">
            <span className="truncate font-bold uppercase tracking-wider text-deep/70">
              {item.brand}
            </span>

            <span className="flex shrink-0 items-center gap-1">
              <Star size={11} className="fill-rose text-rose" />
              {item.rating}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-deep group-hover:text-rose">
            {item.name}
          </h3>

          <div className="mt-auto flex items-baseline gap-2 pt-3">
            <span className="text-base font-bold text-deep">
              {inr(item.price)}
            </span>

            {item.originalPrice > item.price && (
              <span className="text-xs text-ink/40 line-through">
                {inr(item.originalPrice)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );

  /* ---------------- LOADING ---------------- */

  if (loadingProducts) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-cream">
        <p className="text-sm font-semibold text-deep">
          Loading product details...
        </p>
      </div>
    );
  }

  /* ---------------- API ERROR ---------------- */

  if (fetchError) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 text-center">
        <ShoppingBag size={45} className="text-rose" />

        <h1 className="mt-5 text-2xl font-semibold text-deep">
          Unable to load products
        </h1>

        <p className="mt-3 max-w-md text-sm text-ink/60">
          {fetchError}. Please check your backend server and try again.
        </p>

        <button
          onClick={() => window.location.reload()}
          className="mt-7 rounded-full bg-rose px-7 py-3 text-sm font-bold text-white hover:bg-deep"
        >
          Try again
        </button>
      </div>
    );
  }

  /* ---------------- NOT FOUND ---------------- */

  if (!product) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 py-16 text-center text-ink">
        <ShoppingBag size={48} className="text-rose" />

        <h1 className="mt-5 text-3xl font-semibold text-deep">
          Product not found
        </h1>

        <p className="mt-3 text-sm text-ink/60">
          This product is not available in the database.
        </p>

        <Link
          to="/products"
          className="mt-8 rounded-full bg-rose px-7 py-3 text-sm font-bold text-white transition hover:bg-deep"
        >
          Browse all products
        </Link>
      </div>
    );
  }

  /* ---------------- PRODUCT PAGE ---------------- */

  return (
    <div className="min-h-screen bg-cream pb-24 text-ink lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}

        <nav
          aria-label="Breadcrumb"
          className="mb-7 flex flex-wrap items-center gap-2 text-xs text-ink/50"
        >
          <Link to="/" className="hover:text-rose">Home</Link>
          <span>/</span>
          <Link to="/products" className="hover:text-rose">Products</Link>
          <span>/</span>

          <Link
            to={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-rose"
          >
            {product.category}
          </Link>

          <span>/</span>
          <span className="line-clamp-1 font-semibold text-deep">
            {product.name}
          </span>
        </nav>

        {/* Product section */}

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Gallery */}

          <motion.div
            initial={{ opacity: 0, x: -25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55 }}
            className="self-start lg:sticky lg:top-6"
          >
            <div className="flex flex-col-reverse gap-4 sm:flex-row">
              {images.length > 1 && (
                <div className="flex gap-3 sm:flex-col">
                  {images.map((img, index) => (
                    <button
                      key={`${img.src}-${index}`}
                      onClick={() => setActiveImage(index)}
                      aria-label={`Show ${img.label}`}
                      aria-pressed={activeImage === index}
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 bg-beige transition sm:h-20 sm:w-20 ${
                        activeImage === index
                          ? "border-rose shadow-sm"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img.src}
                        alt=""
                        onError={imgFallback}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1">
                <div
                  className="relative aspect-[4/4.6] cursor-zoom-in overflow-hidden rounded-3xl bg-beige shadow-sm"
                  onMouseEnter={() => setZooming(true)}
                  onMouseLeave={() => setZooming(false)}
                  onMouseMove={onZoomMove}
                  onClick={() => current && setLightbox(true)}
                >
                  {current ? (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={activeImage}
                        src={current.src}
                        alt={product.name}
                        onError={imgFallback}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out"
                        style={{
                          transform: `scale(${zooming ? 1.6 : 1})`,
                          transformOrigin: zooming
                            ? origin
                            : "50% 50%",
                        }}
                      />
                    </AnimatePresence>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-ink/50">
                      No product image available
                    </div>
                  )}

                  {(product.badge || product.isNew) && (
                    <span
                      className={`absolute left-5 top-5 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white ${
                        product.badge ? "bg-rose" : "bg-deep"
                      }`}
                    >
                      {product.badge ?? "New arrival"}
                    </span>
                  )}

                  {discount > 0 && (
                    <span className="absolute bottom-5 left-5 rounded-full bg-blush px-3 py-1.5 text-xs font-bold text-ink">
                      {discount}% off
                    </span>
                  )}

                  <span className="pointer-events-none absolute bottom-5 right-5 hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-deep sm:flex">
                    <Maximize2 size={13} />
                    Hover to zoom, click to enlarge
                  </span>
                </div>

                <div className="absolute right-4 top-4 flex flex-col gap-2">
                  <button
                    onClick={toggleWishlist}
                    aria-label="Toggle wishlist"
                    aria-pressed={isWishlisted}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg transition hover:scale-110"
                  >
                    <Heart
                      size={19}
                      className={
                        isWishlisted
                          ? "fill-rose text-rose"
                          : "text-deep"
                      }
                    />
                  </button>

                  <button
                    onClick={share}
                    aria-label="Share this product"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-deep shadow-lg transition hover:scale-110 hover:text-rose"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Product information */}

          <motion.div
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="flex flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/products?brand=${encodeURIComponent(product.brand)}`}
                  className="text-xs font-bold uppercase tracking-[0.2em] text-deep/70 hover:text-rose"
                >
                  {product.brand} · {product.category}
                </Link>

                {product.fit && (
                  <span className="rounded-full bg-lilac/35 px-2.5 py-0.5 text-[11px] font-semibold text-deep">
                    {product.fit}
                  </span>
                )}
              </div>

              <span className="text-[11px] text-ink/40">
                SKU {sku}
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-semibold leading-tight text-deep sm:text-4xl lg:text-[2.75rem]">
              {product.name}
            </h1>

            {/* Rating */}

            <button
              onClick={() => setActiveTab("reviews")}
              className="mt-4 flex w-fit flex-wrap items-center gap-3 text-left"
            >
              <span className="flex items-center gap-1 rounded-full bg-deep px-3 py-1.5 text-xs font-bold text-white">
                {(reviewSummary.totalReviews > 0
                  ? reviewSummary.averageRating
                  : product.rating
                ).toFixed(1)}
                <Star size={12} className="fill-rose text-rose" />
              </span>

              <span className="text-xs text-ink/60 underline-offset-4 hover:text-rose hover:underline">
                {reviewSummary.totalReviews > 0
                  ? `${reviewSummary.totalReviews.toLocaleString("en-IN")} customer reviews`
                  : `${product.reviews.toLocaleString("en-IN")} reviews`}
              </span>
            </button>

            {/* Price */}

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-bold text-deep">
                {inr(product.price)}
              </span>

              {product.originalPrice > product.price && (
                <span className="text-lg text-ink/35 line-through">
                  {inr(product.originalPrice)}
                </span>
              )}

              {discount > 0 && (
                <span className="rounded-full bg-blush px-3 py-1.5 text-xs font-bold text-ink">
                  {discount}% off
                </span>
              )}
            </div>

            {savings > 0 && (
              <p className="mt-2 text-sm font-semibold text-rose">
                You save {inr(savings)} on this order
              </p>
            )}

            <p className="mt-1 text-xs text-ink/45">
              Inclusive of all taxes
            </p>

            <div className="my-7 h-px bg-deep/10" />

            {/* Size */}

            {sizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <p
                    className={`text-sm font-bold ${
                      sizeError ? "text-red-600" : "text-deep"
                    }`}
                  >
                    {product.category === "Footwear"
                      ? "Size (UK)"
                      : "Size"}

                    {sizeError && (
                      <span className="font-medium">
                        : please select one
                      </span>
                    )}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {sizes.map((selectedSize) => (
                    <button
                      key={selectedSize}
                      onClick={() => {
                        setSize(selectedSize);
                        setSizeError(false);
                      }}
                      aria-pressed={size === selectedSize}
                      className={`min-w-[52px] rounded-full border px-4 py-2.5 text-xs font-bold transition ${
                        size === selectedSize
                          ? "border-rose bg-rose text-white"
                          : sizeError
                            ? "border-red-300 bg-white text-ink"
                            : "border-deep/15 bg-white text-ink hover:border-rose"
                      }`}
                    >
                      {selectedSize}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stock */}

            <div className="mt-6">
              {outOfStock ? (
                <p className="text-sm font-bold text-red-600">
                  Currently out of stock
                </p>
              ) : lowStock ? (
                <div>
                  <p className="text-sm font-semibold text-red-600">
                    Hurry, only {product.stock} left in stock
                  </p>

                  <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-beige">
                    <div
                      className="h-full rounded-full bg-rose"
                      style={{
                        width: `${Math.max(
                          8,
                          ((product.stock ?? 0) / 10) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ) : product.stock === undefined ? (
                <p className="text-sm font-semibold text-deep">
                  Stock information unavailable
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-sm font-semibold text-deep">
                  <Check size={15} className="text-rose" />
                  In stock and ready to ship
                </p>
              )}
            </div>

            {/* Quantity and buttons */}

            <div
              ref={ctaRef}
              className="mt-6 flex flex-col gap-3 sm:flex-row"
            >
              <div className="flex h-[52px] items-center justify-between rounded-full border border-deep/15 bg-white px-3 sm:w-36">
                <button
                  onClick={() =>
                    setQuantity((currentQty) =>
                      Math.max(1, currentQty - 1)
                    )
                  }
                  disabled={quantity <= 1}
                  className="p-2 text-deep disabled:opacity-30"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>

                <span className="text-sm font-bold" aria-live="polite">
                  {quantity}
                </span>

                <button
                  onClick={() =>
                    setQuantity((currentQty) =>
                      Math.min(maxStock, currentQty + 1)
                    )
                  }
                  disabled={quantity >= maxStock || outOfStock}
                  className="p-2 text-deep disabled:opacity-30"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                onClick={addToBag}
                disabled={outOfStock}
                className="flex h-[52px] flex-1 items-center justify-center gap-3 rounded-full bg-rose px-7 text-sm font-bold text-white transition hover:bg-deep hover:shadow-lg disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                <ShoppingBag size={18} />
                {outOfStock ? "Out of stock" : "Add to bag"}
              </button>

              <button
                onClick={buyNow}
                disabled={outOfStock}
                className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-deep bg-white px-7 text-sm font-bold text-deep transition hover:bg-deep hover:text-white disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400 disabled:hover:bg-white"
              >
                <Zap size={17} />
                Buy now
              </button>
            </div>

            {/* Delivery check */}

            <div className="mt-6 rounded-3xl border border-deep/10 bg-white p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-deep">
                <MapPin size={17} className="text-rose" />
                Check delivery
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  value={pincode}
                  onChange={(event) => {
                    setPincode(
                      event.target.value.replace(/\D/g, "").slice(0, 6)
                    );
                    setPinError("");
                    setDelivery(null);
                  }}
                  onKeyDown={(event) =>
                    event.key === "Enter" && checkPincode()
                  }
                  inputMode="numeric"
                  placeholder="Enter 6-digit pincode"
                  aria-label="Delivery pincode"
                  className="h-11 min-w-0 flex-1 rounded-full border border-deep/15 bg-cream px-4 text-sm outline-none focus:border-rose"
                />

                <button
                  onClick={checkPincode}
                  className="h-11 rounded-full bg-deep px-6 text-sm font-bold text-white transition hover:bg-rose"
                >
                  Check
                </button>
              </div>

              {pinError && (
                <p className="mt-2 text-xs font-semibold text-red-600">
                  {pinError}
                </p>
              )}

              {delivery && (
                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="flex items-center gap-2 font-semibold text-deep">
                    <Truck size={16} className="text-rose" />
                    Estimated delivery {delivery.from} to {delivery.to}
                  </p>
                </div>
              )}
            </div>

            {/* Trust information */}

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-deep/10 pt-6">
              {[
                { icon: Truck, title: "Delivery" },
                { icon: RotateCcw, title: "Returns" },
                { icon: ShieldCheck, title: "Secure payment" },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col items-center gap-1.5 text-center"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blush text-deep">
                    <item.icon size={19} />
                  </span>

                  <p className="text-xs font-bold text-deep">
                    {item.title}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Frequently bought together */}

        {bundleItems.length > 0 && (
          <section className="mt-16 rounded-3xl border border-deep/10 bg-white p-5 shadow-sm sm:p-8">
            <p className="font-script text-3xl text-rose">
              Complete the look
            </p>

            <h2 className="text-2xl font-semibold text-deep sm:text-3xl">
              Frequently bought together
            </h2>

            <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center">
              <div className="flex flex-1 flex-wrap items-center gap-3 sm:gap-4">
                {[product, ...bundleItems].map((item, index) => {
                  const isMain = index === 0;
                  const included =
                    isMain || !skipped.includes(item.id);

                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 sm:gap-4"
                    >
                      {index > 0 && (
                        <Plus size={18} className="text-ink/35" />
                      )}

                      <label
                        className={`block w-[120px] cursor-pointer sm:w-[150px] ${
                          included ? "" : "opacity-45"
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden rounded-2xl bg-beige">
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={imgFallback}
                            className="h-full w-full object-cover"
                          />

                          {!isMain && (
                            <input
                              type="checkbox"
                              checked={included}
                              onChange={() =>
                                setSkipped((currentList) =>
                                  currentList.includes(item.id)
                                    ? currentList.filter(
                                        (itemId) => itemId !== item.id
                                      )
                                    : [...currentList, item.id]
                                )
                              }
                              aria-label={`Include ${item.name}`}
                              className="absolute right-2 top-2 h-5 w-5 accent-rose"
                            />
                          )}
                        </div>

                        <p className="mt-2 line-clamp-1 text-xs font-semibold text-deep">
                          {isMain ? "This item" : item.name}
                        </p>

                        <p className="text-xs font-bold text-deep">
                          {inr(item.price)}
                        </p>
                      </label>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-3xl bg-cream p-5 lg:w-72">
                <p className="text-xs text-ink/60">
                  Total for {1 + bundleSelected.length} items
                </p>

                <p className="mt-1 text-3xl font-bold text-deep">
                  {inr(bundleTotal)}
                </p>

                <button
                  onClick={addBundle}
                  disabled={outOfStock}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-rose py-3.5 text-sm font-bold text-white transition hover:bg-deep disabled:bg-gray-400"
                >
                  <ShoppingBag size={16} />
                  Add {1 + bundleSelected.length} to bag
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Tabs */}

        <section className="mt-16 border-t border-deep/10 pt-10">
          <div
            role="tablist"
            className="flex flex-wrap gap-x-8 gap-y-2 border-b border-deep/10"
          >
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`relative pb-4 text-sm font-bold transition ${
                  activeTab === key
                    ? "text-rose"
                    : "text-ink/45 hover:text-deep"
                }`}
              >
                {label}

                {activeTab === key && (
                  <motion.span
                    layoutId="product-tab"
                    className="absolute bottom-0 left-0 h-0.5 w-full bg-rose"
                  />
                )}
              </button>
            ))}
          </div>

          <div className="py-8">
            {/* Description */}

            {activeTab === "description" && (
              <motion.div
                key="description"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl"
              >
                <h2 className="text-2xl font-semibold text-deep">
                  {product.name}
                </h2>

                <p className="mt-4 whitespace-pre-line text-sm leading-8 text-ink/75">
                  {product.description?.trim() ||
                    `${product.name} by ${product.brand}, from our ${product.category.toLowerCase()} collection.`}
                </p>
              </motion.div>
            )}

            {/* Specifications */}

            {activeTab === "specs" && (
              <motion.div
                key="specs"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl space-y-1"
              >
                {[
                  ["Product", product.name],
                  ["Brand", product.brand],
                  ["Category", product.category],
                  ...(product.fit ? [["Fit", product.fit]] : []),
                  ["SKU", sku],
                  [
                    "Customer rating",
                    `${(reviewSummary.totalReviews > 0
                      ? reviewSummary.averageRating
                      : product.rating
                    ).toFixed(1)} / 5`,
                  ],
                  ...(sizes.length
                    ? [["Available sizes", sizes.join(", ")]]
                    : []),
                  [
                    "Availability",
                    outOfStock ? "Out of stock" : "In stock",
                  ],
                  [
                    "Stock",
                    product.stock === undefined
                      ? "Not available"
                      : String(product.stock),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-col gap-1 border-b border-deep/10 py-3 sm:flex-row sm:justify-between"
                  >
                    <span className="text-sm font-semibold text-deep">
                      {label}
                    </span>

                    <span className="text-sm text-ink/70 sm:text-right">
                      {value}
                    </span>
                  </div>
                ))}
              </motion.div>
            )}

            {/* Customer reviews */}

            {activeTab === "reviews" && (
              <motion.div
                key="reviews"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <ProductReviews
                  productId={String(product.id)}
                  onSummaryChange={setReviewSummary}
                />
              </motion.div>
            )}

            {/* Delivery */}

            {activeTab === "delivery" && (
              <motion.div
                key="delivery"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl rounded-3xl border border-deep/10 bg-white p-6"
              >
                <h3 className="text-base font-bold text-deep">
                  Delivery information
                </h3>

                <p className="mt-3 text-sm leading-7 text-ink/65">
                  Enter your pincode in the delivery section above to
                  view an estimated delivery date.
                </p>
              </motion.div>
            )}
          </div>
        </section>

        {/* Related products */}

        {relatedProducts.length > 0 && (
          <section className="border-t border-deep/10 py-12">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="font-script text-3xl text-rose">
                  You may also like
                </p>

                <h2 className="text-3xl font-semibold text-deep">
                  More in {product.category}
                </h2>
              </div>

              <Link
                to={`/products?category=${encodeURIComponent(product.category)}`}
                className="hidden items-center gap-2 text-sm font-bold text-deep hover:text-rose sm:flex"
              >
                View all <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {relatedProducts.map((item, index) => (
                <ProductTile
                  key={item.id}
                  item={item}
                  index={index}
                />
              ))}
            </div>
          </section>
        )}

        {/* Same brand */}

        {sameBrand.length > 0 && (
          <section className="border-t border-deep/10 py-12">
            <div className="mb-8">
              <p className="font-script text-3xl text-rose">
                From the same brand
              </p>

              <h2 className="text-3xl font-semibold text-deep">
                More from {product.brand}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {sameBrand.map((item, index) => (
                <ProductTile
                  key={item.id}
                  item={item}
                  index={index}
                />
              ))}
            </div>
          </section>
        )}

        {/* Recently viewed */}

        {recentProducts.length > 0 && (
          <section className="border-t border-deep/10 py-12">
            <p className="font-script text-3xl text-rose">
              Just checked
            </p>

            <h2 className="mb-8 text-3xl font-semibold text-deep">
              Recently viewed
            </h2>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-6">
              {recentProducts.map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${item.id}`}
                  className="group"
                >
                  <div className="aspect-square overflow-hidden rounded-3xl bg-beige">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      onError={imgFallback}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>

                  <p className="mt-2 line-clamp-1 text-xs font-semibold text-deep group-hover:text-rose">
                    {item.name}
                  </p>

                  <p className="text-xs font-bold text-deep">
                    {inr(item.price)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="pb-8">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm font-bold text-deep transition-all hover:gap-3 hover:text-rose"
          >
            <ArrowLeft size={16} />
            Back to all products
          </Link>
        </div>
      </div>

      {/* Sticky mobile bar */}

      <AnimatePresence>
        {showSticky && !outOfStock && (
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            transition={{ type: "tween", duration: 0.25 }}
            className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-deep/10 bg-white px-4 py-3 shadow-lg lg:hidden"
          >
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-xs font-semibold text-deep">
                {product.name}
              </p>

              <p className="text-base font-bold text-deep">
                {inr(product.price)}
              </p>
            </div>

            <button
              onClick={addToBag}
              className="flex h-11 items-center gap-2 rounded-full bg-rose px-6 text-sm font-bold text-white transition hover:bg-deep"
            >
              <ShoppingBag size={16} />
              Add to bag
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox */}

      <AnimatePresence>
        {lightbox && current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} images`}
            onClick={() => setLightbox(false)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <button
              onClick={() => setLightbox(false)}
              aria-label="Close"
              className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-deep transition hover:text-rose"
            >
              <X size={20} />
            </button>

            {images.length > 1 && (
              <>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    goImage(-1);
                  }}
                  aria-label="Previous image"
                  className="absolute left-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-deep transition hover:text-rose sm:left-8"
                >
                  <ChevronLeft size={22} />
                </button>

                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    goImage(1);
                  }}
                  aria-label="Next image"
                  className="absolute right-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-deep transition hover:text-rose sm:right-8"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}

            <div
              onClick={(event) => event.stopPropagation()}
              className="max-h-[88vh] max-w-3xl overflow-hidden rounded-3xl bg-beige"
            >
              <img
                src={current.src}
                alt={product.name}
                onError={imgFallback}
                className="max-h-[88vh] w-full object-contain"
              />
            </div>

            <p className="absolute bottom-5 text-xs font-semibold text-white/80">
              {activeImage + 1} / {images.length} · {current.label}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}

      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            role="status"
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 20, x: "-50%" }}
            className={`fixed left-1/2 z-[120] flex items-center gap-2 rounded-full bg-deep px-6 py-3.5 text-sm font-medium text-white shadow-xl ${
              showSticky
                ? "bottom-24 lg:bottom-6"
                : "bottom-6"
            }`}
          >
            <Check size={17} className="text-blush" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductDetails;
