
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import type { SyntheticEvent } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  ArrowRight, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Eye, Heart, Minus, Plus,
  RotateCcw, Search, ShieldCheck, ShoppingBag, SlidersHorizontal, Star, Truck, X, Zap, RefreshCw, Headphones,
} from "lucide-react";

/* Theme classes come from index.css */

/* ---------------- TYPES + DATA ---------------- */

export type Product = {
  id: number;
  name: string;
  category: string;
  brand: string;
  fit: "Everyone" | "Women" | "Men";
  gender: "Women" | "Men" | null;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  image: string;
  tags: string;
  badge?: string;
  isNew?: boolean;
  stock?: number;
};

type Category = {
  id: number;
  name: string;
  description: string;
  image: string;
  displayOrder: number;
  itemCount: number;
};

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
  size: string;
  qty: number;
  quantity: number;
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const MAX_PRICE = 20000;
const PAGE = 12;

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const hide = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const heading = { fontFamily: "'Playfair Display', serif" };

const apparelSizes = ["XS", "S", "M", "L", "XL"];
const shoeSizes = ["6", "7", "8", "9", "10", "11"];

const sizesFor = (c: string) =>
  c.toLowerCase() === "apparel"
    ? apparelSizes
    : c.toLowerCase() === "footwear"
      ? shoeSizes
      : [];

// No hardcoded/seed products. The page loads products from PostgreSQL.
export const products: Product[] = [];

/* ---------------- HELPERS ---------------- */

const brands = ["Zoven", "Nordwood", "Aurelle", "Velora", "Lune"];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const off = (p: Product) =>
  p.originalPrice > 0
    ? Math.round((1 - p.price / p.originalPrice) * 100)
    : 0;

const load = <T,>(key: string, fb: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
};

const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
};

const fallback = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src =
    "https://placehold.co/600x750/F7ECF2/1F2559?text=Zoven";
};

const getAudience = (value: string): "Men" | "Women" | "" => {
  const text = value.toLowerCase().replace(/[’']/g, "");

  if (/\b(women|womens|woman|womans)\b/.test(text)) return "Women";
  if (/\b(men|mens|man|mans)\b/.test(text)) return "Men";

  return "";
};

const normalizeWords = (value: string): string[] => {
  const text = value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\bt[\s-]?shirts?\b/g, "tshirt")
    .replace(/\bdresses\b/g, "dress")
    .replace(/\bsandals\b/g, "sandal")
    .replace(/\bshoes\b/g, "shoe")
    .replace(/\bwatches\b/g, "watch")
    .replace(/\baccessories\b/g, "accessory")
    .replace(/\bsunglasses\b/g, "sunglass")
    .replace(/\bjeans\b/g, "jean");

  let words = text.split(/[^a-z0-9]+/).filter(Boolean);

  if (words.includes("fashion") && words.includes("accessory")) {
    words = words.filter((word) => word !== "fashion");
  }

  return words.map((word) => {
    if (word.endsWith("ies") && word.length > 4) {
      return word.slice(0, -3) + "y";
    }

    if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
      return word.slice(0, -1);
    }

    return word;
  });
};

const matches = (p: Product, query: string): boolean => {
  const normalizedQuery = query
    .toLowerCase()
    .replace(/[’']/g, "")
    .trim();

  const productFit = String(p.fit ?? "").toLowerCase();

  const productTags = Array.isArray(p.tags)
    ? p.tags.join(" ")
    : String(p.tags ?? "");

  const searchableText = [
    p.name,
    p.category,
    p.brand,
    productTags,
  ].join(" ");

  const searchableLower = searchableText.toLowerCase();

  if (
    normalizedQuery === "womens dresses" ||
    normalizedQuery === "womens dress"
  ) {
    if (productFit !== "women" && productFit !== "everyone") return false;

    return (
      /\b(dress(es)?|sundress|gown|midi|maxi|skirt|jumpsuit|romper|kurti|frock)\b/i.test(searchableLower) ||
      (productFit === "women" &&
        p.category.trim().toLowerCase() === "apparel")
    );
  }

  if (
    normalizedQuery === "fashion accessories" ||
    normalizedQuery === "fashion accessory"
  ) {
    const cat = p.category.trim().toLowerCase();

    return (
      [
        "watches",
        "eyewear",
        "jewellery",
        "jewelry",
        "bags",
        "accessories",
      ].includes(cat) ||
      /\b(accessor(y|ies)|watch(es)?|sunglass(es)?|eyewear|jewellery|jewelry|wallet|hat|cap|belt|scarf|bag|earring|necklace|ring|bracelet)\b/i.test(searchableLower)
    );
  }

  const audience = getAudience(query);

  if (
    audience &&
    productFit !== audience.toLowerCase() &&
    productFit !== "everyone"
  ) {
    return false;
  }

  const cleanedQuery = query
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(
      /\b(women|womens|woman|womans|men|mens|man|mans|for|trending|best|sellers|new|arrivals)\b/g,
      " "
    );

  const searchWords = normalizeWords(cleanedQuery);

  if (searchWords.length === 0) return true;

  const productWords = normalizeWords(searchableText);

  return searchWords.every((word) => productWords.includes(word));
};

const matchesSubCategory = (p: Product, value: string): boolean => {
  const normalized = value
    .toLowerCase()
    .replace(/[’']/g, "")
    .trim();

  if (normalized === "womens dresses") {
    return matches(p, "Women's Dresses");
  }

  if (normalized === "fashion accessories") {
    return matches(p, "Fashion Accessories");
  }

  return matches(p, value);
};

const useCountdown = () => {
  const next = () => {
    const d = new Date();
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  };

  const [left, setLeft] = useState(() => next() - Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setLeft(next() - Date.now()));
    return () => window.clearInterval(t);
  }, []);

  const s = Math.max(0, Math.floor(left / 1000));

  return [
    Math.floor(s / 3600),
    Math.floor((s % 3600) / 60),
    s % 60,
  ].map((v) => String(v).padStart(2, "0"));
};

/* ---------------- CARDS ---------------- */

type CardProps = {
  product: Product;
  liked: boolean;
  onLike: () => void;
  onAdd: () => void;
  onBuy: () => void;
  onQuick: () => void;
};

const ProductCard = forwardRef<HTMLElement, CardProps>(
  ({ product: p, liked, onLike, onAdd, onBuy, onQuick }, ref) => (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.35, ease }}
      className="group flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_3px_rgba(31,37,89,0.08)] transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(214,69,138,0.18)]"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-beige">
        <Link to={`/products/${p.id}`} aria-label={p.name}>
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            onError={fallback}
            className="h-full w-full object-contain p-2 sm:p-3"
          />
        </Link>

        {(p.badge || p.isNew) && (
          <span
            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold ${
              p.badge ? "bg-rose text-white" : "bg-deep text-white"
            }`}
          >
            {p.badge ?? "New"}
          </span>
        )}

        <span className="absolute bottom-3 left-3 rounded-full bg-blush px-2.5 py-1 text-[11px] font-bold text-ink transition-opacity group-hover:opacity-0 lg:group-hover:pointer-events-none">
          {off(p)}% off
        </span>

        {p.stock !== undefined && p.stock > 0 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-red-600 transition-opacity group-hover:opacity-0">
            Only {p.stock} left
          </span>
        )}

        <motion.button
          whileTap={{ scale: 0.8 }}
          onClick={onLike}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={liked}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow ${
            liked ? "text-rose" : "text-deep"
          }`}
        >
          <Heart size={16} fill={liked ? "currentColor" : "none"} />
        </motion.button>

        <button
          onClick={onQuick}
          aria-label={`Quick view ${p.name}`}
          className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-full bg-white/95 py-2.5 text-xs font-bold text-deep transition duration-300 hover:bg-deep hover:text-white lg:translate-y-14 lg:group-hover:translate-y-0 lg:focus-visible:translate-y-0"
        >
          <Eye size={14} /> Quick view
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-xs text-ink/55">
          {p.brand} · {p.category}
        </p>

        <Link
          to={`/products/${p.id}`}
          className="mt-1 line-clamp-2 min-h-[40px] text-sm font-semibold leading-5 hover:text-rose"
        >
          {p.name}
        </Link>

        <div className="mt-2 flex items-center">
          <span className="flex items-center gap-1 text-xs font-semibold">
            <Star size={12} className="text-rose" fill="currentColor" />
            {p.rating}
            <span className="font-normal text-ink/50">({p.reviews})</span>
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-bold text-deep">
            {inr(p.price)}
          </span>
          <span className="text-xs text-ink/45 line-through">
            {inr(p.originalPrice)}
          </span>
        </div>

        <div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-2">
          <button
            onClick={onAdd}
            disabled={p.stock === 0}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-blush py-2.5 text-xs font-bold text-ink transition hover:bg-rose hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag size={14} />
            {p.stock === 0 ? "Out of stock" : "Add to bag"}
          </button>
          <button
            onClick={onBuy}
            disabled={p.stock === 0}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-deep py-2.5 text-xs font-bold text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Zap size={14} />
            Buy now
          </button>
        </div>
      </div>
    </motion.article>
  )
);

ProductCard.displayName = "ProductCard";

const MiniCard = ({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: () => void;
}) => (
  <div className="group w-[170px] shrink-0 snap-start overflow-hidden rounded-3xl bg-white sm:w-[210px]">
    <Link
      to={`/products/${product.id}`}
      className="relative block aspect-square overflow-hidden bg-beige"
    >
      <img
        src={product.image}
        alt={product.name}
        loading="lazy"
        onError={fallback}
        className="h-full w-full object-contain p-2"
      />
      <span className="absolute left-2 top-2 rounded-full bg-rose px-2.5 py-1 text-[11px] font-bold text-white">
        {off(product)}% off
      </span>
    </Link>

    <div className="p-3">
      <Link
        to={`/products/${product.id}`}
        className="line-clamp-1 text-sm font-semibold hover:text-rose"
      >
        {product.name}
      </Link>

      <div className="mt-1 flex items-center justify-between">
        <span className="text-sm font-bold text-deep">
          {inr(product.price)}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAdd();
          }}
          disabled={product.stock === 0}
          aria-label={`Add ${product.name} to bag`}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-blush text-ink transition hover:bg-rose hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  </div>
);

const Rail = ({
  items,
  onAdd,
  dark = false,
}: {
  items: Product[];
  onAdd: (p: Product) => void;
  dark?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        {[-1, 1].map((d) => (
          <button
            key={d}
            onClick={() =>
              ref.current?.scrollBy({
                left: d * 440,
                behavior: "smooth",
              })
            }
            aria-label={d < 0 ? "Scroll left" : "Scroll right"}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              dark
                ? "border-white/30 hover:bg-rose hover:border-rose"
                : "border-deep/30 text-deep hover:bg-deep hover:text-white"
            }`}
          >
            {d < 0 ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
          </button>
        ))}
      </div>

      <div
        ref={ref}
        className={`flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain sm:gap-4 ${hide}`}
      >
        {items.map((p) => (
          <MiniCard
            key={p.id}
            product={p}
            onAdd={() => onAdd(p)}
          />
        ))}
      </div>
    </div>
  );
};

/* ---------------- PAGE ---------------- */

type Chip = {
  key: string;
  label: string;
  clear: () => void;
};

const Products = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  // Live products from PostgreSQL.
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState("");

  // Dynamic active categories from Admin Dashboard.
  const [categoriesData, setCategoriesData] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoadingProducts(true);
        setProductError("");

        const response = await fetch(`${API_BASE_URL}/products`);

        if (!response.ok) {
          throw new Error(`Products request failed: ${response.status}`);
        }

        const data: {
          success: boolean;
          products?: Product[];
          message?: string;
        } = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
          throw new Error(data.message || "Invalid products response");
        }

        setProducts(data.products);
      } catch (error) {
        console.error("Products fetch error:", error);

        setProductError(
          "Unable to load products. Check that the backend server is running and try again."
        );
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/products/categories`
        );

        if (!response.ok) {
          throw new Error(`Categories request failed: ${response.status}`);
        }

        const data: {
          success: boolean;
          categories?: Category[];
          message?: string;
        } = await response.json();

        if (!data.success || !Array.isArray(data.categories)) {
          throw new Error(data.message || "Invalid categories response");
        }

        setCategoriesData(data.categories);
      } catch (error) {
        console.error("Categories fetch error:", error);
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  // Category names are taken from the active categories API.
  const categories = useMemo(
    () => [
      "All Products",
      ...categoriesData.map((item) => item.name),
    ],
    [categoriesData]
  );

  const catParam = params.get("category") || "All Products";
  const catKnown = categories.includes(catParam);
  const category = catKnown ? catParam : "All Products";

  const subCategory =
    !catKnown && catParam !== "All Products" ? catParam : "";

  const selectedCategory = categoriesData.find(
    (item) =>
      item.name.toLowerCase() === category.toLowerCase()
  );

  const categoryDescription =
    selectedCategory?.description?.trim() ||
    "Thoughtfully curated fashion & accessories for men and women. Free exchanges within 7 days.";

  const search = params.get("search") || "";
  const sortRaw = params.get("sort") || "featured";
  const sortBy = sortRaw === "new" ? "newest" : sortRaw;

  const maxPrice = Number(params.get("maxPrice")) || MAX_PRICE;
  const minPrice = Number(params.get("minPrice")) || 0;
  const minRating = Number(params.get("rating")) || 0;
  const minDiscount = Number(params.get("discount")) || 0;
  const onlyNew = params.get("new") === "1";
  const fitFor = params.get("for") || "";

  const selectedBrands = useMemo(
    () =>
      (params.get("brands") || "")
        .split(",")
        .filter((b) => brands.includes(b)),
    [params]
  );

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        Object.entries(changes).forEach(([k, v]) => {
          if (v === null || v === "") next.delete(k);
          else next.set(k, v);
        });

        return next;
      },
      { replace: true }
    );

  const setSearch = (value: string) =>
    update({
      search: value,
      ...(subCategory ? { category: null } : {}),
    });

  const toggleBrand = (b: string) => {
    const next = selectedBrands.includes(b)
      ? selectedBrands.filter((x) => x !== b)
      : [...selectedBrands, b];

    update({
      brands: next.length ? next.join(",") : null,
    });
  };

  const [limit, setLimit] = useState(PAGE);
  const [showFilters, setShowFilters] = useState(false);

  const [wishlist, setWishlist] = useState<number[]>(() =>
    load<number[]>("wishlist", [])
  );

  const [bag, setBag] = useState<BagLine[]>(() =>
    load<Partial<BagLine>[]>("bag", [])
      .map((i) => {
        const q = Number(i.qty ?? i.quantity) || 0;

        return {
          ...i,
          color: i.color ?? "",
          size: i.size ?? "",
          qty: q,
          quantity: q,
        } as BagLine;
      })
      .filter(
        (i) =>
          i &&
          i.name &&
          Number.isFinite(i.price) &&
          i.qty > 0
      )
  );

  const [recent, setRecent] = useState<number[]>([]);
  const [quick, setQuick] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState("");
  const [toast, setToast] = useState("");
  const [showTop, setShowTop] = useState(false);

  const [h, m, s] = useCountdown();

  const asideRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [stickyTop, setStickyTop] = useState(24);

  useEffect(() => {
    const calc = () => {
      const header = document.querySelector("header") as HTMLElement | null;
      const pos = header ? getComputedStyle(header).position : "";

      const nav =
        header && (pos === "sticky" || pos === "fixed")
          ? Math.round(header.getBoundingClientRect().height) + 16
          : 24;

      const panelH = panelRef.current?.offsetHeight ?? 0;

      setStickyTop(
        Math.min(nav, window.innerHeight - panelH - 24)
      );
    };

    calc();
    window.addEventListener("resize", calc);

    const ro = new ResizeObserver(calc);

    if (panelRef.current) ro.observe(panelRef.current);

    let el = asideRef.current?.parentElement ?? null;

    while (el && el !== document.documentElement) {
      const o = getComputedStyle(el);

      if (
        /(hidden|auto|scroll)/.test(
          o.overflow + o.overflowX + o.overflowY
        )
      ) {
        console.warn(
          "Filters sidebar can't stick: this parent has overflow hidden/auto. Use overflow-x-clip:",
          el
        );
        break;
      }

      el = el.parentElement;
    }

    return () => {
      window.removeEventListener("resize", calc);
      ro.disconnect();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim();

    const result = products.filter((p) => {
      const categoryMatch =
        category === "All Products" ||
        p.category.trim().toLowerCase() ===
          category.trim().toLowerCase();

      const subCategoryMatch =
        !subCategory || matchesSubCategory(p, subCategory);

      const searchMatch = !q || matches(p, q);

      const selectedFit = fitFor.toLowerCase();
      const productFit = String(p.fit ?? "").toLowerCase();

      const fitMatch =
        !selectedFit ||
        selectedFit === "everyone" ||
        productFit === selectedFit ||
        productFit === "everyone";

      return (
        categoryMatch &&
        subCategoryMatch &&
        searchMatch &&
        fitMatch &&
        p.price <= maxPrice &&
        p.price >= minPrice &&
        p.rating >= minRating &&
        off(p) >= minDiscount &&
        (!onlyNew || p.isNew) &&
        (selectedBrands.length === 0 ||
          selectedBrands.includes(p.brand))
      );
    });

    if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "deals") {
      result.sort((a, b) => off(b) - off(a));
    } else if (sortBy === "newest") {
      result.sort(
        (a, b) => Number(!!b.isNew) - Number(!!a.isNew)
      );
    }

    return result;
  }, [
    products,
    category,
    subCategory,
    search,
    sortBy,
    maxPrice,
    minPrice,
    minRating,
    minDiscount,
    onlyNew,
    fitFor,
    selectedBrands,
  ]);

  useEffect(() => {
    setLimit(PAGE);
  }, [
    category,
    subCategory,
    search,
    sortBy,
    maxPrice,
    minPrice,
    minRating,
    minDiscount,
    onlyNew,
    fitFor,
    selectedBrands,
  ]);

  useEffect(() => {
    if (!toast) return;

    const t = window.setTimeout(() => setToast(""), 2400);

    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuick(null);
        setShowFilters(false);
      }
    };

    const onScroll = () => setShowTop(window.scrollY > 900);

    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow =
      quick || showFilters ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [quick, showFilters]);

  useEffect(() => {
    save("wishlist", wishlist);
    window.dispatchEvent(new Event("wishlist-updated"));
  }, [wishlist]);

  useEffect(() => {
    save("bag", bag);

    window.dispatchEvent(
      new CustomEvent("bag-updated", {
        detail: bag.reduce((t, i) => t + (i.qty || 0), 0),
      })
    );
  }, [bag]);

  const toggleWish = (product: Product) => {
    if (!localStorage.getItem("token")) {
      sessionStorage.setItem("zentrocart-redirect", "/wishlist");
      navigate("/login");
      return;
    }

    const pid = Number(product.id);
    const exists = wishlist.some((id) => Number(id) === pid);

    setWishlist((cur) =>
      exists
        ? cur.filter((id) => Number(id) !== pid)
        : [...cur.map(Number), pid]
    );

    setToast(
      exists ? "Removed from wishlist" : "Saved to your wishlist"
    );
  };

  // Cart lines are unique by product and size.
  const addToBag = (
    product: Product,
    quantity = 1,
    chosenSize?: string
  ): boolean => {
    if (product.stock === 0) {
      setToast("This product is out of stock");
      return false;
    }

    const sizes = sizesFor(product.category);

    const defaultSize = sizes.includes("M")
      ? "M"
      : sizes.includes("8")
        ? "8"
        : sizes[0] ?? "";

    const finalSize = sizes.length
      ? chosenSize || defaultSize
      : "";

    const same = (i: BagLine) =>
      i.id === product.id && (i.size ?? "") === finalSize;

    const existing = bag.find(same);
    const nextQty = (existing?.qty ?? 0) + quantity;

    if (
      product.stock !== undefined &&
      nextQty > product.stock
    ) {
      setToast(`Only ${product.stock} available in stock`);
      return false;
    }

    const nextBag = existing
      ? bag.map((i) =>
          i === existing
            ? {
                ...i,
                qty: nextQty,
                quantity: nextQty,
              }
            : i
        )
      : [
          ...bag,
          {
            id: product.id,
            name: product.name,
            title: product.name,
            brand: product.brand,
            category: product.category,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image,
            img: product.image,
            color: "",
            size: finalSize,
            qty: quantity,
            quantity,
          },
        ];

    save("bag", nextBag);
    setBag(nextBag);

    setToast(`${product.name} added to your bag`);
    return true;
  };

  const buyNow = (
    product: Product,
    quantity = 1,
    chosenSize?: string
  ) => {
    if (addToBag(product, quantity, chosenSize)) {
      navigate("/checkout");
    }
  };

  const openQuick = (product: Product) => {
    setQuick(product);
    setQty(1);
    setSize("");

    setRecent((c) =>
      [product.id, ...c.filter((id) => id !== product.id)].slice(0, 6)
    );
  };

  const clearAll = () => setParams({}, { replace: true });

  const chips: Chip[] = [
    ...(category !== "All Products"
      ? [
          {
            key: "cat",
            label: category,
            clear: () => update({ category: null }),
          },
        ]
      : []),

    ...(subCategory
      ? [
          {
            key: "subcat",
            label: subCategory,
            clear: () => update({ category: null }),
          },
        ]
      : []),

    ...(search
      ? [
          {
            key: "search",
            label: `"${search}"`,
            clear: () => setSearch(""),
          },
        ]
      : []),

    ...(fitFor
      ? [
          {
            key: "for",
            label: `For ${fitFor.toLowerCase()}`,
            clear: () => update({ for: null }),
          },
        ]
      : []),

    ...(maxPrice < MAX_PRICE
      ? [
          {
            key: "max",
            label: `Under ${inr(maxPrice)}`,
            clear: () => update({ maxPrice: null }),
          },
        ]
      : []),

    ...(minPrice > 0
      ? [
          {
            key: "min",
            label: `Above ${inr(minPrice)}`,
            clear: () => update({ minPrice: null }),
          },
        ]
      : []),

    ...selectedBrands.map((b) => ({
      key: `brand-${b}`,
      label: b,
      clear: () => toggleBrand(b),
    })),

    ...(minRating > 0
      ? [
          {
            key: "rating",
            label: `${minRating}+ stars`,
            clear: () => update({ rating: null }),
          },
        ]
      : []),

    ...(minDiscount > 0
      ? [
          {
            key: "discount",
            label: `${minDiscount}%+ off`,
            clear: () => update({ discount: null }),
          },
        ]
      : []),

    ...(onlyNew
      ? [
          {
            key: "new",
            label: "New arrivals",
            clear: () => update({ new: null }),
          },
        ]
      : []),
  ];

  const visible = filtered.slice(0, limit);

  const topDeals = [...products]
    .sort((a, b) => off(b) - off(a))
    .slice(0, 8);

  const trendingNow = [...products]
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 8);

  const recentProducts = recent
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as Product[];

  const countIn = (name: string) => {
    if (name === "All Products") return products.length;

    const categoryItem = categoriesData.find(
      (item) =>
        item.name.toLowerCase() === name.toLowerCase()
    );

    return categoryItem?.itemCount ?? 0;
  };

  const title =
    subCategory ||
    (category === "All Products" ? "All products" : category);

  const radio = (on: boolean) => (
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
        on ? "border-rose bg-rose" : "border-ink/25"
      }`}
    >
      {on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
    </span>
  );

  const group = "text-base font-semibold text-deep";

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className={`mb-3 ${group}`}>Category</h3>

        <div className="space-y-2.5">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() =>
                update({
                  category: item === "All Products" ? null : item,
                  search: null,
                })
              }
              className={`flex w-full items-center justify-between text-left text-sm transition ${
                category === item
                  ? "font-semibold text-rose"
                  : "text-ink/65 hover:text-rose"
              }`}
            >
              <span className="flex items-center gap-2">
                {category === item && <Check size={15} />}
                {item}
              </span>

              <span className="text-xs text-ink/45">
                {countIn(item)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-beige" />

      <div>
        <h3 className={`mb-3 ${group}`}>Shop for</h3>

        <div className="flex flex-wrap gap-2">
          {["Everyone", "Women", "Men"].map((f) => {
            const on =
              (f === "Everyone" && !fitFor) || fitFor === f;

            return (
              <button
                key={f}
                onClick={() => update({ for: f })}
                aria-pressed={on}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  on
                    ? "bg-rose text-white"
                    : "bg-beige text-ink hover:bg-blush"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-beige" />

      <div>
        <h3 className={`mb-3 ${group}`}>Price</h3>

        <input
          type="range"
          min={500}
          max={MAX_PRICE}
          step={100}
          value={maxPrice}
          onChange={(e) =>
            update({
              maxPrice:
                Number(e.target.value) >= MAX_PRICE
                  ? null
                  : e.target.value,
            })
          }
          aria-label="Maximum price"
          className="w-full cursor-pointer accent-rose"
        />

        <div className="mt-2 flex items-center justify-between text-xs text-ink/55">
          <span>₹500</span>

          <span className="rounded-full bg-beige px-3 py-1 font-semibold text-deep">
            Up to {inr(maxPrice)}
          </span>

          <span>{inr(MAX_PRICE)}</span>
        </div>
      </div>

      <div className="h-px bg-beige" />

      <div>
        <h3 className={`mb-3 ${group}`}>Brand</h3>

        <div className="space-y-2.5">
          {brands.map((b) => (
            <label
              key={b}
              className="flex cursor-pointer items-center justify-between text-sm text-ink/70"
            >
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b)}
                  onChange={() => toggleBrand(b)}
                  className="h-4 w-4 accent-rose"
                />
                {b}
              </span>

              <span className="text-xs text-ink/45">
                {products.filter((p) => p.brand === b).length}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="h-px bg-beige" />

      <div>
        <h3 className={`mb-3 ${group}`}>Customer rating</h3>

        <div className="space-y-2.5">
          {[4.5, 4, 3.5, 0].map((r) => (
            <button
              key={r}
              onClick={() =>
                update({ rating: r ? String(r) : null })
              }
              className={`flex w-full items-center gap-2.5 text-sm ${
                minRating === r
                  ? "font-semibold text-rose"
                  : "text-ink/65"
              }`}
            >
              {radio(minRating === r)}

              {r === 0 ? (
                "All ratings"
              ) : (
                <span className="flex items-center gap-1">
                  {r}+ <Star size={13} fill="#D6458A" stroke="#D6458A" />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-beige" />

      <div>
        <h3 className={`mb-3 ${group}`}>Discount</h3>

        <div className="space-y-2.5">
          {[0, 25, 30].map((d) => (
            <button
              key={d}
              onClick={() =>
                update({ discount: d ? String(d) : null })
              }
              className={`flex w-full items-center gap-2.5 text-sm ${
                minDiscount === d
                  ? "font-semibold text-rose"
                  : "text-ink/65"
              }`}
            >
              {radio(minDiscount === d)}
              {d === 0 ? "Any discount" : `${d}% or more`}
            </button>
          ))}
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-ink/70">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) =>
              update({ new: e.target.checked ? "1" : null })
            }
            className="h-4 w-4 accent-rose"
          />
          New arrivals only
        </label>
      </div>

      <button
        onClick={clearAll}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-deep/20 py-3 text-sm font-semibold text-deep transition hover:bg-beige"
      >
        <RotateCcw size={15} />
        Clear all filters
      </button>
    </div>
  );

  const quickSizes = quick ? sizesFor(quick.category) : [];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-cream text-ink">

        {/* HEADER BANNER */}
        <section className="relative overflow-hidden bg-beige">
          <div
            aria-hidden
            className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-lilac/50 blur-3xl"
          />

          <div
            aria-hidden
            className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-blush/70 blur-3xl"
          />

          <div className="relative mx-auto max-w-[1440px] px-4 pb-8 pt-7 sm:px-8 lg:px-12">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-ink/60"
            >
              <Link to="/" className="hover:text-rose">
                Home
              </Link>

              <span>/</span>

              <span className="font-semibold text-deep">
                {title}
              </span>
            </nav>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
              <div>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease }}
                  className="font-script -rotate-2 text-5xl text-rose"
                >
                  Curated for you
                </motion.p>

                <motion.h1
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease }}
                  className="text-4xl font-semibold text-deep sm:text-6xl"
                >
                  {title}
                </motion.h1>

                <p className="mt-2 max-w-lg text-sm leading-6 text-ink/65 sm:text-base">
                  {categoryDescription}
                </p>
              </div>

              <div className="flex gap-8">
                {[
                  [`${products.length}+`, "Styles"],
                  ["4.7", "Avg. rating"],
                  ["₹999", "Free shipping"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <p
                      className="text-2xl font-semibold text-deep"
                      style={{
                        ...heading,
                        fontVariantNumeric: "lining-nums",
                      }}
                    >
                      {v}
                    </p>

                    <p className="text-xs text-ink/60">{l}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* DYNAMIC CATEGORY CIRCLES */}
            <div
              className={`-mx-3 mt-5 flex gap-4 overflow-x-auto px-3 pb-2 pt-4 sm:gap-6 ${hide}`}
            >
              {categories.map((item, i) => {
                const active = category === item;

                const categoryItem = categoriesData.find(
                  (cat) =>
                    cat.name.toLowerCase() === item.toLowerCase()
                );

                return (
                  <motion.button
                    key={item}
                    onClick={() =>
                      update({
                        category:
                          item === "All Products" ? null : item,
                        search: null,
                      })
                    }
                    aria-pressed={active}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: i * 0.05,
                      duration: 0.5,
                      ease,
                    }}
                    className="group flex w-[76px] shrink-0 flex-col items-center gap-2 sm:w-24"
                  >
                    <span
                      className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-beige transition-all duration-300 group-hover:-translate-y-1 sm:h-20 sm:w-20 ${
                        active ? "ring-rose" : "ring-transparent"
                      }`}
                    >
                      {item !== "All Products" &&
                      categoryItem?.image ? (
                        <img
                          src={categoryItem.image}
                          alt={item}
                          onError={fallback}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-deep text-white">
                          <ShoppingBag size={24} />
                        </span>
                      )}
                    </span>

                    <span
                      className={`text-center text-xs font-semibold leading-tight ${
                        active ? "text-rose" : "text-ink/70"
                      }`}
                    >
                      {item}

                      <span className="block font-normal text-ink/45">
                        {countIn(item)} items
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">

          {/* TODAY'S DEALS */}
          <AnimatePresence initial={false}>
            {chips.length === 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease }}
                className="overflow-hidden"
              >
                <div className="mb-10 rounded-[2rem] bg-deep p-5 text-white sm:p-8">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose">
                        <Zap size={20} />
                      </span>

                      <div>
                        <h2 className="text-2xl font-semibold sm:text-3xl">
                          Today's top deals
                        </h2>

                        <p className="text-sm tabular-nums text-white/65">
                          Ends in {h}h {m}m {s}s
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => update({ sort: "deals" })}
                      className="hidden text-sm font-semibold text-blush underline underline-offset-4 sm:block"
                    >
                      See all deals
                    </button>
                  </div>

                  <Rail
                    items={topDeals}
                    onAdd={(p) => addToBag(p)}
                    dark
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TOOLBAR */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-deep sm:text-3xl">
                Explore the collection
              </h2>

              <p className="mt-1 text-sm text-ink/60">
                Showing{" "}
                <span className="font-semibold text-ink">
                  {filtered.length}
                </span>{" "}
                of {products.length} styles
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-12 items-center gap-3 rounded-full border border-deep/10 bg-white px-4 focus-within:border-rose sm:w-72">
                <Search size={18} className="shrink-0 text-ink/45" />

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search styles, brands..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={16} className="text-ink/45" />
                  </button>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowFilters(true)}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-deep/10 bg-white px-5 text-sm font-semibold text-deep lg:hidden"
                >
                  <SlidersHorizontal size={16} />
                  Filters

                  {chips.length > 0 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose text-[11px] text-white">
                      {chips.length}
                    </span>
                  )}
                </button>

                <div className="flex h-12 flex-1 items-center gap-2 rounded-full border border-deep/10 bg-white px-4 sm:flex-none">
                  <ArrowUpDown size={16} className="text-ink/45" />

                  <select
                    value={sortBy}
                    onChange={(e) =>
                      update({
                        sort:
                          e.target.value === "featured"
                            ? null
                            : e.target.value,
                      })
                    }
                    aria-label="Sort products"
                    className="w-full cursor-pointer bg-transparent pr-2 text-sm outline-none"
                  >
                    <option value="featured">Featured</option>
                    <option value="newest">Newest first</option>
                    <option value="deals">Biggest discount</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                    <option value="rating">Top rated</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* CHIPS */}
          <div className="mt-4 flex min-h-[8px] flex-wrap items-center gap-2 border-b border-beige pb-4">
            <AnimatePresence>
              {chips.map((c) => (
                <motion.button
                  key={c.key}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                  onClick={c.clear}
                  aria-label={`Remove filter ${c.label}`}
                  className="flex items-center gap-1.5 rounded-full bg-deep px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose"
                >
                  {c.label}
                  <X size={12} />
                </motion.button>
              ))}
            </AnimatePresence>

            {chips.length > 1 && (
              <button
                onClick={clearAll}
                className="text-xs font-semibold text-rose underline underline-offset-4"
              >
                Clear all
              </button>
            )}
          </div>

          {/* SIDEBAR + GRID */}
          <div className="mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]">
            <aside
              ref={asideRef}
              style={{ top: stickyTop }}
              className="hidden self-start lg:sticky lg:block"
            >
              <div
                ref={panelRef}
                className="rounded-3xl bg-white p-6"
              >
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-deep">
                    Filters
                  </h2>

                  <SlidersHorizontal
                    size={18}
                    className="text-rose"
                  />
                </div>

                {filterPanel}
              </div>
            </aside>

            <div>
              {loadingProducts ? (
                <div className="flex min-h-[400px] items-center justify-center rounded-[2rem] bg-white">
                  <p className="text-sm font-semibold text-deep">
                    Loading your collection...
                  </p>
                </div>
              ) : productError ? (
                <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[2rem] bg-white px-6 text-center">
                  <p className="text-sm font-semibold text-red-600">
                    {productError}
                  </p>

                  <button
                    onClick={() => window.location.reload()}
                    className="mt-5 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white transition hover:bg-deep"
                  >
                    Try again
                  </button>
                </div>
              ) : filtered.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 xl:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {visible.map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          liked={wishlist.includes(p.id)}
                          onLike={() => toggleWish(p)}
                          onAdd={() => addToBag(p)}
                          onBuy={() => buyNow(p)}
                          onQuick={() => openQuick(p)}
                        />
                      ))}
                    </AnimatePresence>
                  </div>

                  <div className="mt-10 flex flex-col items-center gap-3">
                    <p className="text-sm text-ink/60">
                      You've viewed {visible.length} of{" "}
                      {filtered.length} styles
                    </p>

                    <div className="h-1.5 w-56 overflow-hidden rounded-full bg-beige">
                      <motion.div
                        animate={{
                          width: `${
                            (visible.length / filtered.length) * 100
                          }%`,
                        }}
                        transition={{ duration: 0.6, ease }}
                        className="h-full rounded-full bg-rose"
                      />
                    </div>

                    {filtered.length > limit && (
                      <button
                        onClick={() => setLimit((c) => c + PAGE)}
                        className="mt-2 rounded-full border border-deep px-8 py-3 text-sm font-bold text-deep transition hover:bg-deep hover:text-white"
                      >
                        Load more styles
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-deep/20 bg-white px-5 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-deep">
                    <Search size={26} />
                  </span>

                  <h3 className="mt-5 text-2xl font-semibold text-deep">
                    No styles found
                  </h3>

                  <p className="mt-2 max-w-sm text-sm leading-6 text-ink/60">
                    Nothing matches your filters. Remove one or start again.
                  </p>

                  <button
                    onClick={clearAll}
                    className="mt-6 rounded-full bg-rose px-7 py-3 text-sm font-bold text-white transition hover:bg-deep"
                  >
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RECENTLY VIEWED */}
        <AnimatePresence>
          {recentProducts.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto max-w-[1440px] px-4 pb-6 sm:px-8 lg:px-12"
            >
              <h2 className="mb-4 text-2xl font-semibold text-deep sm:text-3xl">
                Recently viewed
              </h2>

              <Rail
                items={recentProducts}
                onAdd={(p) => addToBag(p)}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* TRENDING */}
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease }}
            className="rounded-[2rem] bg-lilac/40 p-5 sm:p-8"
          >
            <div className="mb-2 flex items-end justify-between gap-4">
              <div>
                <p className="font-script text-4xl text-rose">
                  Loved by everyone
                </p>

                <h2 className="text-2xl font-semibold text-deep sm:text-3xl">
                  Trending this week
                </h2>
              </div>

              <button
                onClick={() => {
                  update({ sort: "rating" });
                  window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }}
                className="flex items-center gap-1.5 text-sm font-bold text-deep"
              >
                Top rated <ArrowRight size={15} />
              </button>
            </div>

            <Rail
              items={trendingNow}
              onAdd={(p) => addToBag(p)}
            />
          </motion.div>
        </section>

        {/* BENEFITS */}
        <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 px-4 py-12 sm:grid-cols-2 sm:gap-4 sm:px-8 sm:py-16 lg:grid-cols-4 lg:px-12">
          {[
            {
              icon: Truck,
              title: "Free shipping",
              description: "On orders above ₹999",
            },
            {
              icon: RefreshCw,
              title: "Easy exchanges",
              description: "7 days, free pick-up",
            },
            {
              icon: ShieldCheck,
              title: "Secure payments",
              description: "UPI, cards and COD",
            },
            {
              icon: Headphones,
              title: "Friendly support",
              description: "We reply within hours",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: i * 0.08,
                duration: 0.55,
                ease,
              }}
              className="flex items-center gap-3 rounded-3xl bg-white p-3.5 sm:p-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-deep">
                <item.icon size={20} />
              </span>

              <div>
                <p className="text-xs font-bold sm:text-sm">
                  {item.title}
                </p>

                <p className="text-[11px] text-ink/60 sm:text-xs">
                  {item.description}
                </p>
              </div>
            </motion.div>
          ))}
        </section>

        {/* MOBILE FILTER DRAWER */}
        <AnimatePresence>
          {showFilters && (
            <>
              <motion.button
                key="bg"
                type="button"
                aria-label="Close filters"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowFilters(false)}
                className="fixed inset-0 z-[80] bg-ink/50 lg:hidden"
              />

              <motion.div
                key="drawer"
                role="dialog"
                aria-label="Filters"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{
                  type: "tween",
                  duration: 0.3,
                  ease,
                }}
                className="fixed right-0 top-0 z-[90] flex h-full w-[min(88vw,380px)] flex-col bg-white shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between border-b border-beige p-5">
                  <h2 className="text-xl font-semibold text-deep">
                    Filters
                  </h2>

                  <button
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-beige text-deep"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {filterPanel}
                </div>

                <div className="border-t border-beige p-5">
                  <button
                    onClick={() => setShowFilters(false)}
                    className="w-full rounded-full bg-rose py-3.5 text-sm font-bold text-white"
                  >
                    Show {filtered.length} styles
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* QUICK VIEW */}
        <AnimatePresence>
          {quick && (
            <motion.div
              key="qv"
              role="dialog"
              aria-modal="true"
              aria-label={quick.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuick(null)}
              className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-6"
            >
              <motion.div
                initial={{ y: 60, opacity: 0, scale: 0.97 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 60, opacity: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 26,
                }}
                onClick={(e) => e.stopPropagation()}
                className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl md:grid-cols-2"
              >
                <button
                  onClick={() => setQuick(null)}
                  aria-label="Close quick view"
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"
                >
                  <X size={17} />
                </button>

                <img
                  src={quick.image}
                  alt={quick.name}
                  onError={fallback}
                  className="h-64 w-full bg-beige object-contain p-3 md:h-full"
                />

                <div className="p-6 sm:p-8">
                  <p className="text-xs text-ink/55">
                    {quick.brand} · {quick.category}
                  </p>

                  <h3 className="mt-1 text-2xl font-semibold text-deep">
                    {quick.name}
                  </h3>

                  <div className="mt-3 flex items-center gap-2">
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      <Star
                        size={13}
                        className="text-rose"
                        fill="currentColor"
                      />
                      {quick.rating}
                    </span>

                    <span className="text-xs text-ink/55">
                      {quick.reviews} reviews
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-deep">
                      {inr(quick.price)}
                    </span>

                    <span className="text-sm text-ink/45 line-through">
                      {inr(quick.originalPrice)}
                    </span>

                    <span className="text-xs font-bold text-rose">
                      {off(quick)}% off
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-6 text-ink/65">
                    Curated for men and women. Free delivery above ₹999
                    and free exchanges within 7 days.
                  </p>

                  {quickSizes.length > 0 && (
                    <>
                      <p className="mt-5 text-xs font-bold">
                        Size{size ? `: ${size}` : ""}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {quickSizes.map((sz) => (
                          <button
                            key={sz}
                            onClick={() => setSize(sz)}
                            aria-pressed={size === sz}
                            className={`h-10 min-w-10 rounded-full px-3 text-xs font-bold transition ${
                              size === sz
                                ? "bg-rose text-white"
                                : "bg-beige hover:bg-blush"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      <Link
                        to="/size-guide"
                        onClick={() => setQuick(null)}
                        className="mt-2 inline-block text-xs font-semibold text-deep underline underline-offset-4"
                      >
                        Size guide
                      </Link>
                    </>
                  )}

                  <p className="mt-5 text-xs font-bold">
                    Quantity
                  </p>

                  <div className="mt-2 flex items-center gap-4">
                    <div className="flex items-center gap-4 rounded-full border border-deep/15 px-4 py-2">
                      <button
                        onClick={() =>
                          setQty((v) => Math.max(1, v - 1))
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>

                      <span className="min-w-4 text-center text-sm font-semibold">
                        {qty}
                      </span>

                      <button
                        onClick={() =>
                          setQty((v) =>
                            Math.min(v + 1, quick.stock ?? 99)
                          )
                        }
                        aria-label="Increase quantity"
                        disabled={
                          quick.stock !== undefined &&
                          qty >= quick.stock
                        }
                        className="disabled:opacity-30"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    {quick.stock !== undefined && (
                      <span className="text-xs text-ink/55">
                        {quick.stock > 0
                          ? `${quick.stock} available`
                          : "Out of stock"}
                      </span>
                    )}
                  </div>

                  {quick.stock !== undefined &&
                    quick.stock > 0 &&
                    quick.stock <= 5 && (
                      <p className="mt-2 text-xs font-semibold text-red-600">
                        Hurry, only {quick.stock} left in stock
                      </p>
                    )}

                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      onClick={() => {
                        if (quickSizes.length && !size) {
                          setToast("Pick a size first");
                          return;
                        }

                        addToBag(quick, qty, size);
                        setQuick(null);
                      }}
                      disabled={quick.stock === 0}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-rose py-3.5 text-sm font-bold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShoppingBag size={17} />
                      {quick.stock === 0
                        ? "Out of stock"
                        : "Add to bag"}
                    </button>

                    <button
                      onClick={() => {
                        if (quickSizes.length && !size) {
                          setToast("Pick a size first");
                          return;
                        }

                        setQuick(null);
                        buyNow(quick, qty, size);
                      }}
                      disabled={quick.stock === 0}
                      className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-deep bg-white py-3.5 text-sm font-bold text-deep transition hover:bg-deep hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Zap size={17} />
                      Buy now
                    </button>
                  </div>

                  <Link
                    to={`/products/${quick.id}`}
                    onClick={() => setQuick(null)}
                    className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-deep"
                  >
                    View product details
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOAST + BACK TO TOP */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key="toast"
              role="status"
              initial={{
                opacity: 0,
                y: 20,
                x: "-50%",
              }}
              animate={{
                opacity: 1,
                y: 0,
                x: "-50%",
              }}
              exit={{
                opacity: 0,
                y: 20,
                x: "-50%",
              }}
              className="fixed bottom-6 left-1/2 z-[120] flex items-center gap-2 rounded-full bg-deep px-6 py-3.5 text-sm font-medium text-white shadow-xl"
            >
              <Check size={17} className="text-blush" />
              {toast}
            </motion.div>
          )}

          {showTop && (
            <motion.button
              key="top"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                })
              }
              aria-label="Back to top"
              className="fixed bottom-6 right-5 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-rose text-white shadow-lg transition hover:bg-deep sm:right-8"
            >
              <ArrowUp size={19} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default Products;
