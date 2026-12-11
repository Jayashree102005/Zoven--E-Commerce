import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AnimatePresence, motion, MotionConfig, useInView, useMotionValue,
  useScroll, useSpring, useTransform,
} from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Eye, Headphones, Heart, Minus, Plus, RefreshCw, ShieldCheck, ShoppingBag, Star, Truck, X, Zap } from "lucide-react";
import type { Product } from "./Products";
import ZovenLoader from "../components/common/ZovenLoader";
/* Theme classes (bg-deep, bg-rose, bg-lilac, bg-blush, bg-sage, bg-beige, bg-cream, text-ink, font-script)
   come from the @theme block in index.css. */

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const img = (id: string, w = 900) => `https://images.unsplash.com/${id}?w=${w}&auto=format&fit=crop`;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const hide = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/* Tries your transparent PNG first (put files in /public/banners), falls back to the photo. */
const Pic = ({ png, src, alt, className = "" }: { png?: string; src: string; alt: string; className?: string }) => {
  const [bad, setBad] = useState(false);
  return <img src={bad || !png ? src : png} alt={alt} loading="lazy" onError={() => setBad(true)} className={className} />;
};

/* ---------- DATA ---------- */
const cats = [
  { n: "Apparel", c: "120+ pieces", i: "photo-1523381210434-271e8be1f52b" },
  { n: "Footwear", c: "80+ pairs", i: "photo-1542291026-7eec264c27ff" },
  { n: "Bags", c: "65+ styles", i: "photo-1584917865442-de89df76afd3" },
  { n: "Watches", c: "40+ styles", i: "photo-1523275335684-37898b6baf30" },
  { n: "Eyewear", c: "50+ frames", i: "photo-1572635196237-14b3f281503f" },
  { n: "Jewellery", c: "90+ pieces", i: "photo-1515562141207-7a88fb7ce338" },
];
const vibes = [
  { n: "Minimal", d: "Clean lines, quiet colours.", local: "/vibes/minimal.jpg", i: "photo-1490481651871-ab68de25d43d" },
  { n: "Street", d: "Layers, sneakers, attitude.", local: "/vibes/street.jpg", i: "photo-1529139574466-a303027c1d8b" },
  { n: "Classic", d: "Tailored pieces that last.", local: "/vibes/classic.jpg", i: "photo-1507679799987-c73779587ccf" },
  { n: "Evening", d: "Shine for after-dark plans.", local: "/vibes/evening.jpg", i: "photo-1496747611176-843222e1e57c" },
];
const apparelSizes = ["XS", "S", "M", "L", "XL"];
const shoeSizes = ["6", "7", "8", "9", "10", "11"];
const sizesFor = (c: string) => (c === "Apparel" ? apparelSizes : c === "Footwear" ? shoeSizes : []);

type BagLine = {
  id: number; name: string; title: string; brand: string; category: string;
  price: number; originalPrice: number; image: string; img: string;
  color: string; size: string; qty: number; quantity: number;
};

const readBag = (): BagLine[] => {
  try {
    const raw = localStorage.getItem("bag");
    const parsed = raw ? (JSON.parse(raw) as Partial<BagLine>[]) : [];
    return parsed
      .map((i) => {
        const q = Number(i.qty ?? i.quantity) || 0;
        return { ...i, size: i.size ?? "", qty: q, quantity: q } as BagLine;
      })
      .filter((i) => i && i.name && Number.isFinite(i.price) && i.qty > 0);
  } catch {
    return [];
  }
};

const writeBag = (bag: BagLine[]) => {
  try { localStorage.setItem("bag", JSON.stringify(bag)); } catch { /* storage unavailable */ }
  window.dispatchEvent(new CustomEvent("bag-updated", { detail: bag.reduce((t, i) => t + (i.qty || 0), 0) }));
};

const marquee = ["Free shipping above ₹999", "Easy exchanges", "Style for Men & Women", "Fresh drops every week", "Curated fashion & accessories"];
const reviews = [
  { t: "The everyday leather tote is gorgeous—great structure and fits all my daily essentials.", n: "Ananya R.", c: "Chennai" },
  { t: "Sizing guide was spot on and the exchange took two clicks. Love the sneakers.", n: "Karthik S.", c: "Bengaluru" },
  { t: "Love how easy it is to shop for both men's and women's styles in one place. Everything feels thoughtfully curated.", n: "Sam P.", c: "Mumbai" },
];

const perks = [
  { i: Truck, t: "Free shipping", d: "On orders above ₹999" },
  { i: RefreshCw, t: "Easy exchanges", d: "7 days, free pick-up" },
  { i: ShieldCheck, t: "Secure payments", d: "UPI, cards and COD" },
  { i: Headphones, t: "Friendly support", d: "We reply within hours" },
];
const brands = ["Aurelle", "Nordwood", "Velora", "Maison Lune", "Terra & Tide", "Lumen", "Kinfolk Co."];
const budgets = [
  { t: "Under", a: "₹499", tag: "Pocket friendly", d: "Small steals & daily extras", to: "/products?maxPrice=499", pill: "bg-blush text-deep", accent: "bg-blush/35" },
  { t: "Under", a: "₹999", tag: "Everyday picks", d: "Tees, shades & everyday rings", to: "/products?maxPrice=999", pill: "bg-lilac/60 text-deep", accent: "bg-lilac/30" },
  { t: "Under", a: "₹1,999", tag: "Best value", d: "Hoodies, totes & watches", to: "/products?maxPrice=1999", pill: "bg-rose text-white", accent: "bg-beige" },
  { t: "Above", a: "₹2,000+", tag: "Premium edit", d: "Jackets, sneakers & statements", to: "/products?minPrice=2000", pill: "bg-blush text-deep", dark: true },
];
const lookItems = [
  { id: 18, x: "50%", y: "7.5%" }, { id: 1, x: "45%", y: "26%" },
  { id: 11, x: "63%", y: "33%" }, { id: 8, x: "72%", y: "88%" },
];
const lookbook = ["photo-1515886657613-9f3515b0c78f", "photo-1490481651871-ab68de25d43d", "photo-1529139574466-a303027c1d8b", "photo-1496747611176-843222e1e57c", "photo-1469334031218-e382a71b716b", "photo-1507679799987-c73779587ccf"];
const API_URL = import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

type HomepageCMS = {
  hero?: {
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    description?: string;
    primaryButton?: string;
    secondaryButton?: string;
  };
  vibes?: Array<{
    id: string;
    title: string;
    subtitle: string;
    image: string;
    isActive: boolean;
  }>;
  freshPicks?: { productIds: number[] | null; isActive: boolean };
  deals?: {
    isActive: boolean;
    productId?: number;
    productIds?: number[] | null;
    dealPrice?: number;
    dealPrices?: Record<string, number>;
    startDate?: string;
    endDate?: string;
  };
  budgetCards?: Array<{
    id: string;
    title: string;
    tag: string;
    description: string;
    minPrice?: number;
    maxPrice?: number;
    isActive: boolean;
  }>;
  coupon?: {
    eyebrow?: string;
    title?: string;
    heading?: string;
    description?: string;
    code?: string;
    minimumOrder?: number;
    discountType?: "percentage" | "fixed";
    discountValue?: number;
    startDate?: string;
    endDate?: string;
    usageLimit?: number;
    isActive?: boolean;
  };
  styledByYou?: { productIds: number[] | null; isActive: boolean };
};

/* ---------- SMALL PIECES ---------- */
const Card = ({ p, liked, onLike, onAdd, onBuy, onQuick }: { p: Product; liked: boolean; onLike: () => void; onAdd: () => void; onBuy: () => void; onQuick: () => void }) => (
  <div className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_3px_rgba(31,37,89,0.08)] transition-shadow hover:shadow-[0_18px_40px_rgba(214,69,138,0.18)]">
    <div className="relative aspect-[4/5] overflow-hidden bg-beige">
      <Link to={`/products/${p.id}`} aria-label={p.name}>
        <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
      </Link>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep/20 via-transparent to-white/15 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      {(p.badge || p.isNew) && <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold text-white ${p.badge ? "bg-rose" : "bg-deep"}`}>{p.badge ?? "New"}</span>}
      <motion.button whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.85 }} transition={{ type: "spring", stiffness: 380, damping: 20 }} onClick={onLike} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked} className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow transition-colors duration-300 ${liked ? "text-rose" : "text-deep hover:text-rose"}`}>
        <Heart size={17} fill={liked ? "currentColor" : "none"} className="transition-transform duration-300" />
      </motion.button>
      <button onClick={onQuick} aria-label={`Quick view ${p.name}`} className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-full bg-white/95 py-2.5 text-xs font-bold text-deep transition duration-300 hover:bg-deep hover:text-white lg:translate-y-14 lg:group-hover:translate-y-0 lg:focus-visible:translate-y-0">
        <Eye size={14} /> Quick view
      </button>
    </div>
    <div className="flex flex-1 flex-col p-4">
      <p className="text-xs text-ink/55">{p.category}</p>
      <Link to={`/products/${p.id}`} className="mt-1 line-clamp-1 text-sm font-semibold hover:text-rose">{p.name}</Link>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-bold text-deep">{inr(p.price)}</span>
        <span className="text-xs text-ink/45 line-through">{inr(p.originalPrice)}</span>
        <span className="ml-auto flex items-center gap-1 text-xs font-semibold"><Star size={12} className="text-rose" fill="currentColor" />{p.rating}</span>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button onClick={onAdd} className="flex items-center justify-center gap-1.5 rounded-full bg-blush py-2.5 text-xs font-bold text-ink transition hover:bg-rose hover:text-white">
          <ShoppingBag size={14} /> Add to bag
        </button>
        <button onClick={onBuy} className="flex items-center justify-center gap-1.5 rounded-full bg-deep py-2.5 text-xs font-bold text-white transition hover:bg-rose">
          <Zap size={14} /> Buy now
        </button>
      </div>
    </div>
  </div>
);

const useCountdown = () => {
  const [t] = useState(() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); });
  const [left, setLeft] = useState(t - Date.now());
  useEffect(() => { const i = setInterval(() => setLeft(Math.max(0, t - Date.now())), 1000); return () => clearInterval(i); }, [t]);
  const x = Math.floor(left / 1000);
  return [Math.floor(x / 3600), Math.floor((x % 3600) / 60), x % 60].map((n) => String(n).padStart(2, "0"));
};

const Lookbook = ({ items }: { items: Product[] }) => {
  const track = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const offsetRef = useRef(0);
  const drag = useRef({ down: false, startX: 0, startOffset: 0, moved: false });

  useEffect(() => {
    const el = track.current;
    if (!el || items.length === 0) return;

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;

      const half = el.scrollWidth / 2;
      if (half > 0) {
        if (!pausedRef.current && !drag.current.down) {
          offsetRef.current += dt * 0.06;
        }
        if (offsetRef.current >= half) offsetRef.current -= half;
        if (offsetRef.current < 0) offsetRef.current += half;
        el.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [items.length]);

  const loopItems = items.length > 0 ? [...items, ...items] : [];

  return (
    <div
      className="overflow-hidden"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => {
        drag.current.down = false;
        pausedRef.current = false;
      }}
      onTouchStart={() => { pausedRef.current = true; }}
      onTouchEnd={() => { pausedRef.current = false; }}
    >
      <div
        ref={track}
        onMouseDown={(e) => {
          drag.current = {
            down: true,
            startX: e.pageX,
            startOffset: offsetRef.current,
            moved: false,
          };
        }}
        onMouseMove={(e) => {
          if (!drag.current.down) return;
          const dx = e.pageX - drag.current.startX;
          if (Math.abs(dx) > 5) drag.current.moved = true;
          offsetRef.current = drag.current.startOffset - dx;
        }}
        onMouseUp={() => {
          drag.current.down = false;
        }}
        className="flex w-max cursor-grab gap-4 px-4 will-change-transform select-none active:cursor-grabbing sm:px-8"
      >
        {loopItems.map((item, k) => (
          <Link
            key={`${item.id}-${k}`}
            to={`/products/${item.id}`}
            draggable={false}
            onClick={(e) => {
              if (drag.current.moved) e.preventDefault();
            }}
            className={`group relative h-[420px] w-[260px] shrink-0 overflow-hidden rounded-[2rem] bg-beige sm:h-[480px] sm:w-[320px] ${k % 2 ? "mt-10" : ""}`}
          >
            <img src={item.image || img(lookbook[k % lookbook.length], 700)} alt={item.name} draggable={false} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-deep/85 via-deep/40 to-transparent" />
            <span className="font-script absolute bottom-4 left-5 text-3xl text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">#wearZoven</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

/* ---------- PAGE ---------- */
const Home = () => {
  const navigate = useNavigate();
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [homepageContent, setHomepageContent] = useState<HomepageCMS | null>(null);
  type Category = {
    id: number;
    name: string;
    description: string;
    image: string;
    displayOrder: number;
    itemCount: number;
  };

  const [categories, setCategories] = useState<Category[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [cmsLoading, setCmsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [wish, setWish] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem("wishlist") || "[]"); } catch { return []; } });
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState("All");
  const [editFor, setEditFor] = useState<"Women" | "Men">("Women");
  const [vibe, setVibe] = useState(0);
  const [rev, setRev] = useState(0);
  const [quick, setQuick] = useState<Product | null>(null);
  const [size, setSize] = useState("M");
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const [hh, mm, ss] = useCountdown();

  useEffect(() => {
    const loadHomepageContent = async () => {
      try {
        const response = await fetch(`${API_URL}/admin/homepage-cms/public`);
        const data = await response.json();
        if (response.ok && data?.success && data?.content && typeof data.content === "object") {
          setHomepageContent(data.content as HomepageCMS);
        }
      } catch (error) {
        // Keep the existing homepage defaults if CMS content is unavailable.
        console.error("Homepage CMS loading error:", error);
      } finally {
        setCmsLoading(false);
      }
    };

    loadHomepageContent();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setProductsLoading(true);
        setProductsError("");

        const response = await fetch(`${API_URL}/products`);
        const data: {
          success: boolean;
          products?: Product[];
          message?: string;
        } = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.products)) {
          throw new Error(data.message || "Unable to load products");
        }

        setCatalogProducts(data.products);
      } catch (error) {
        setProductsError(
          error instanceof Error ? error.message : "Unable to load products"
        );
      } finally {
        setProductsLoading(false);
      }
    };

    const loadCategories = async () => {
      try {
        const response = await fetch(`${API_URL}/products/categories`);
        const data: {
          success: boolean;
          categories?: Category[];
          message?: string;
        } = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.categories)) {
          throw new Error(data.message || "Unable to load categories");
        }

        setCategories(data.categories);
      } catch (error) {
        console.error("Categories loading error:", error);
        setCategories([]);
      }
    };

    loadProducts();
    loadCategories();
  }, []);

  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  // hero
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 18 }), sy = useSpring(my, { stiffness: 70, damping: 18 });
  const px = useTransform(sx, (v) => v * 30), py = useTransform(sy, (v) => v * 30);
  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5);
  };


  // collections rail
  const rail = useRef<HTMLDivElement>(null);
  const railInView = useInView(rail, { once: true, margin: "-60px" });
  const [canScroll, setCanScroll] = useState({ left: false, right: true });
  const drag = useRef({ down: false, startX: 0, startLeft: 0, moved: false });

  const syncRail = () => {
    const el = rail.current;
    if (!el) return;
    setCanScroll({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  const scrollRail = (dir: -1 | 1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap || "20") || 20;
    const step = card ? card.offsetWidth + gap : 340;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  useEffect(() => {
    syncRail();
    window.addEventListener("resize", syncRail);
    return () => window.removeEventListener("resize", syncRail);
  }, []);

  // sale parallax
  const sale = useRef<HTMLElement>(null);
  const { scrollYProgress: sl } = useScroll({ target: sale, offset: ["start end", "end start"] });
  const saleY = useTransform(sl, [0, 1], ["-10%", "10%"]);

  useEffect(() => { const t = setInterval(() => setRev((r) => (r + 1) % reviews.length), 5000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2200); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setQuick(null);
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);

  const like = (id: number) => {
    if (!localStorage.getItem("token")) { sessionStorage.setItem("zentrocart-redirect", "/wishlist"); navigate("/login"); return; }
    const pid = Number(id);
    const exists = wish.some((x) => Number(x) === pid);
    setWish((cur) => {
      const next = exists ? cur.filter((x) => Number(x) !== pid) : [...cur.map(Number), pid];
      localStorage.setItem("wishlist", JSON.stringify(next));
      window.dispatchEvent(new Event("wishlist-updated"));
      return next;
    });
    setToast(exists ? "Removed from wishlist" : "Saved to your wishlist");
  };
  const openQuick = (p: Product) => {
    const s = sizesFor(p.category);
    setQuick(p);
    setQty(1);
    setSize(s[0] ?? "");
  };

  const add = (p: Product, quantity = 1, chosenSize?: string): boolean => {
    if (p.stock === 0) { setToast("This product is out of stock"); return false; }
    const avail = sizesFor(p.category);
    const defaultSize = avail.includes("M") ? "M" : avail.includes("8") ? "8" : avail[0] ?? "";
    const finalSize = avail.length ? chosenSize || defaultSize : "";
    const bag = readBag();
    const selectedColor = "";
    const existing = bag.find((i) => i.id === p.id && i.color === selectedColor && i.size === finalSize);
    const nextQty = (existing?.qty ?? 0) + quantity;
    if (p.stock !== undefined && nextQty > p.stock) {
      setToast(`Only ${p.stock} available in stock`);
      return false;
    }
    const nextBag = existing
      ? bag.map((i) => (i === existing ? { ...i, qty: nextQty, quantity: nextQty } : i))
      : [...bag, {
        id: p.id, name: p.name, title: p.name, brand: p.brand, category: p.category,
        price: p.price, originalPrice: p.originalPrice, image: p.image, img: p.image,
        color: selectedColor, size: finalSize, qty: quantity, quantity,
      }];
    writeBag(nextBag);
    setToast(`${quantity > 1 ? `${quantity} × ` : ""}${p.name} added to bag`);
    return true;
  };

  const buyNow = (p: Product, quantity = 1, chosenSize?: string) => {
    if (add(p, quantity, chosenSize)) {
      navigate("/checkout");
    }
  };

  const addFullLook = () => {
    let bag = readBag();
    let added = 0;
    for (const l of lookDisplayProducts) {
      const p = l.product;
      if (!p || p.stock === 0) continue;
      const avail = sizesFor(p.category);
      const finalSize = avail.includes("M") ? "M" : avail[0] ?? "";
      const selectedColor = "";
      const existing = bag.find((i) => i.id === p.id && i.color === selectedColor && i.size === finalSize);
      const nextQty = (existing?.qty ?? 0) + 1;
      if (p.stock !== undefined && nextQty > p.stock) continue;
      bag = existing
        ? bag.map((i) => (i === existing ? { ...i, qty: nextQty, quantity: nextQty } : i))
        : [...bag, {
          id: p.id, name: p.name, title: p.name, brand: p.brand, category: p.category,
          price: p.price, originalPrice: p.originalPrice, image: p.image, img: p.image,
          color: selectedColor, size: finalSize, qty: 1, quantity: 1,
        }];
      added++;
    }
    writeBag(bag);
    setToast(added > 0 ? "The full look added to bag" : "Items in this look are out of stock");
  };

  const byId = (id: number): Product => {
    const found = catalogProducts.find((p) => Number(p.id) === id);

    if (found) return found;

    // The loading/empty checks below ensure this array is not empty before rendering.
    return catalogProducts[(Math.max(1, id) - 1) % catalogProducts.length]!;
  };

  // Fresh Picks automatic products — Gender based
  const products = (() => {
    const genderProducts = catalogProducts.filter(
      (p) => String(p.gender ?? "").toLowerCase() === editFor.toLowerCase()
    );

    const base = cats
      .map((c) =>
        genderProducts.find(
          (p) => p.category.toLowerCase() === c.n.toLowerCase()
        )
      )
      .filter((p): p is Product => Boolean(p));

    const pickedIds = new Set(base.map((p) => Number(p.id)));

    const remaining = genderProducts.filter(
      (p) => !pickedIds.has(Number(p.id))
    );

    return [...base, ...remaining].slice(0, 8);
  })();

  const automaticDealProducts = [...catalogProducts]
    .sort(
      (a, b) =>
        (b.originalPrice - b.price) / Math.max(1, b.originalPrice) -
        (a.originalPrice - a.price) / Math.max(1, a.originalPrice)
    )
    .slice(0, 3);

  const dealStart = homepageContent?.deals?.startDate
    ? new Date(homepageContent.deals.startDate).getTime()
    : 0;
  const dealEnd = homepageContent?.deals?.endDate
    ? new Date(homepageContent.deals.endDate).getTime() + 24 * 60 * 60 * 1000 - 1
    : Number.POSITIVE_INFINITY;
  const dealIsActive =
    homepageContent?.deals?.isActive !== false &&
    Date.now() >= dealStart &&
    Date.now() <= dealEnd;

  const cmsDealIds =
    dealIsActive && Array.isArray(homepageContent?.deals?.productIds)
      ? homepageContent.deals.productIds
      : dealIsActive && homepageContent?.deals?.productId
        ? [homepageContent.deals.productId]
        : null;

  const cmsDealProducts =
    cmsDealIds && cmsDealIds.length > 0
      ? cmsDealIds
        .map((id) => catalogProducts.find((p) => Number(p.id) === Number(id)))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
      : [];

  const topDealProducts =
    cmsDealProducts.length > 0 ? cmsDealProducts : automaticDealProducts;

  const getDealPrice = (p: (typeof catalogProducts)[number]) => {
    if (cmsDealProducts.length === 0) return p.price;
    const perProductPrice = homepageContent?.deals?.dealPrices?.[String(p.id)];
    if (perProductPrice !== undefined && Number(perProductPrice) > 0) {
      return Number(perProductPrice);
    }
    if (homepageContent?.deals?.dealPrice && Number(homepageContent.deals.dealPrice) > 0) {
      return Number(homepageContent.deals.dealPrice);
    }
    return p.price;
  };

  const freshPicksIsActive = homepageContent?.freshPicks?.isActive !== false;
  const styledByYouIsActive = homepageContent?.styledByYou?.isActive !== false;

  const homepageVibes = Array.isArray(homepageContent?.vibes)
    ? homepageContent!.vibes!
      .filter((item) => item.isActive)
      .map((item, index) => ({
        n: item.title,
        d: item.subtitle,
        local: item.image || vibes[index % vibes.length].local,
        i: vibes[index % vibes.length]?.i ?? vibes[0].i,
      }))
    : vibes;

  const homepageBudgetCards = Array.isArray(homepageContent?.budgetCards)
    ? homepageContent!.budgetCards!.filter((item) => item.isActive)
    : null;

  const cmsBudgetStyles = [
    { pill: "bg-blush text-deep", accent: "bg-blush/35", dark: false },
    { pill: "bg-lilac/60 text-deep", accent: "bg-lilac/30", dark: false },
    { pill: "bg-rose text-white", accent: "bg-beige", dark: false },
    { pill: "bg-blush text-deep", accent: "bg-beige", dark: true },
  ];

  const displayBudgetCards = homepageBudgetCards
    ? homepageBudgetCards.map((item, index) => ({
      t: item.title,
      a: item.maxPrice !== undefined
        ? inr(item.maxPrice)
        : item.minPrice !== undefined
          ? `${inr(item.minPrice)}+`
          : item.title,
      tag: item.tag,
      d: item.description,
      to: `/products?${item.maxPrice !== undefined ? `maxPrice=${item.maxPrice}` : item.minPrice !== undefined ? `minPrice=${item.minPrice}` : ""}`,
      ...cmsBudgetStyles[index % cmsBudgetStyles.length],
    }))
    : budgets;

  const cmsCoupon = homepageContent?.coupon;
  const couponMinimumText = cmsCoupon?.minimumOrder
    ? `On orders above ${inr(cmsCoupon.minimumOrder)}.`
    : "";
  const couponIsActive = cmsCoupon?.isActive !== false;

  const freshPickIds = homepageContent?.freshPicks?.productIds;

  const cmsFreshPicks =
    homepageContent?.freshPicks?.isActive !== false &&
      Array.isArray(freshPickIds)
      ? freshPickIds
        .map((id) =>
          catalogProducts.find(
            (p) => Number(p.id) === Number(id)
          )
        )
        .filter(
          (p): p is Product =>
            Boolean(p) &&
            String(p?.gender ?? "").toLowerCase() === editFor.toLowerCase()
        )
      : products;

  const styledIds = homepageContent?.styledByYou?.productIds;
  const styledProducts = homepageContent?.styledByYou?.isActive !== false && Array.isArray(styledIds)
    ? styledIds
      .map((id) => catalogProducts.find((p) => Number(p.id) === Number(id)))
      .filter((p): p is Product => Boolean(p))
    : catalogProducts.slice(0, 6);

  const lookProducts = (() => {
    const picks: Product[] = [];
    for (const cat of ["Eyewear", "Apparel", "Bags", "Footwear"]) {
      const found = catalogProducts.find((p) => p.category === cat && !picks.includes(p));
      if (found) picks.push(found);
    }
    for (const p of catalogProducts) {
      if (picks.length >= 4) break;
      if (!picks.includes(p)) picks.push(p);
    }
    return picks;
  })();

  const lookDisplayProducts = lookItems.map((l, idx) => ({
    ...l,
    product: lookProducts[idx] ?? byId(l.id),
  }));

  const shown =
    tab === "All"
      ? cmsFreshPicks
      : cmsFreshPicks.filter((p) => p.category === tab);

  const view = { initial: { opacity: 0, y: 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.7, ease } };

  if (productsLoading || cmsLoading) {
    return <ZovenLoader label="Curating your style..." />;
  }

  if (productsError || catalogProducts.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-5">
        <div className="max-w-md text-center">
          <h2 className="text-2xl font-semibold text-deep">
            Unable to load products
          </h2>
          <p className="mt-3 text-sm text-ink/60">
            {productsError || "No products found in the database."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip bg-cream text-ink">
        <motion.div style={{ scaleX: bar }} className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-rose" />

        {/* HERO */}
        <section
          onMouseMove={onMove}
          className="relative overflow-hidden bg-gradient-to-br from-[#FDE9F2] via-[#FFF9F6] to-[#EDE2FB] text-deep"
        >
          {/* Background decorations */}
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blush/55 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -right-24 top-12 h-[440px] w-[440px] rounded-full bg-lilac/45 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute left-[38%] top-[18%] hidden text-4xl text-rose/45 md:block">✦</div>

          <div className="relative mx-auto grid max-w-[1400px] items-center gap-4 px-5 pt-4 md:grid-cols-[0.92fr_1.3fr] lg:px-10">

            {/* LEFT CONTENT - ORIGINAL FONT SIZES */}
            <div className="relative z-10 pb-8 md:py-10">

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease }}
                className="font-script -rotate-3 text-5xl text-rose sm:text-6xl"
              >
                {homepageContent?.hero?.eyebrow || "New season"}
              </motion.p>

              <h1 className="mt-2 text-5xl font-semibold leading-[1.03] sm:text-7xl">
                {(homepageContent?.hero?.title || "Styled for\nmen & women.")
                  .split("\n")
                  .map((line, i) => (
                    <span key={`${line}-${i}`} className="block overflow-hidden pb-1">
                      <motion.span
                        initial={{ y: "110%" }}
                        animate={{ y: 0 }}
                        transition={{
                          delay: 0.15 + i * 0.12,
                          duration: 0.9,
                          ease,
                        }}
                        className="block"
                      >
                        {line}
                      </motion.span>
                    </span>
                  ))}
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.7, ease }}
                className="mt-5 max-w-md text-base leading-7 text-ink/70"
              >
                {homepageContent?.hero?.description || "Apparel, footwear, bags, watches, eyewear and jewellery. Curated collections for men and women."}
              </motion.p>

              {/* ORIGINAL BUTTONS */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65, duration: 0.7, ease }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link
                  to="/products?sort=new"
                  className="group inline-flex items-center gap-3 rounded-full bg-rose py-2.5 pl-6 pr-2.5 text-sm font-bold text-white shadow-lg shadow-rose/25 transition hover:-translate-y-1 hover:bg-deep"
                >
                  {homepageContent?.hero?.primaryButton || "Shop the collection"}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-rose transition-transform group-hover:rotate-45">
                    <ArrowUpRight size={16} />
                  </span>
                </Link>

                <Link
                  to="/categories"
                  className="rounded-full border border-deep/25 bg-white/60 px-6 py-3 text-sm font-bold backdrop-blur-sm transition hover:bg-deep hover:text-white"
                >
                  {homepageContent?.hero?.secondaryButton || "Browse categories"}
                </Link>
              </motion.div>

              {/* ORIGINAL STATS */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
                className="mt-10 flex flex-wrap gap-x-10 gap-y-4"
              >
                {[
                  { a: "50K+", b: "Happy customers" },
                  { a: "4.8★", b: "Average rating" },
                  { a: "7 days", b: "Free exchanges" },
                ].map((x) => (
                  <div key={x.b}>
                    <p className="text-2xl font-semibold text-deep">{x.a}</p>
                    <p className="text-xs text-ink/60">{x.b}</p>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* RIGHT SIDE - FULL MODEL IMAGE */}
            <motion.div
              style={{ x: px, y: py }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 1, ease }}
              className="relative flex h-[340px] w-full items-end justify-end self-end sm:h-[420px] lg:h-[500px] xl:h-[540px]"
            >
              {/* Decorative ring behind woman */}
              <motion.div
                animate={{ scale: [1, 1.03, 1] }}
                transition={{ duration: 6, repeat: Infinity }}
                className="pointer-events-none absolute -right-12 top-2 h-[340px] w-[340px] rounded-full border border-rose/30 sm:h-[460px] sm:w-[460px]"
              />

              {/* Transparent PNG cutout aligned flush to bottom */}
              <div className="relative flex h-full w-full items-end justify-end">
                <Pic
                  png="/banners/hero.png"
                  src={img("photo-1469334031218-e382a71b716b", 1000)}
                  alt="Men and women wearing the latest fashion collection"
                  className="h-full w-full object-contain object-bottom md:object-right-bottom"
                />
              </div>

              {/* Rotating badge */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
                className="absolute right-2 top-0 z-10 h-24 w-24 sm:right-4 sm:top-2 sm:h-28 sm:w-28"
              >
                <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-md">
                  <circle cx="50" cy="50" r="48" className="fill-rose" />
                  <defs>
                    <path
                      id="c"
                      d="M50,50 m-34,0 a34,34 0 1,1 68,0 a34,34 0 1,1 -68,0"
                    />
                  </defs>
                  <text className="fill-white text-[9.5px] font-bold">
                    <textPath href="#c">
                      style for men &amp; women • style for men &amp; women •
                    </textPath>
                  </text>
                </svg>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* MARQUEE */}
        <div className="overflow-hidden bg-blush py-4" aria-hidden>
          <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ duration: 28, repeat: Infinity, ease: "linear" }} className="flex w-max">
            {[...marquee, ...marquee, ...marquee, ...marquee].map((m, i) => (
              <span key={i} className="mx-6 flex items-center gap-12 whitespace-nowrap text-lg font-semibold text-deep sm:text-xl">{m}<span className="font-script text-3xl text-rose">✦</span></span>
            ))}
          </motion.div>
        </div>

        {/* FIND YOUR VIBE */}
        <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8">
          <motion.div {...view} className="mb-10 text-center">
            <p className="font-script text-5xl text-rose">Be yourself</p>
            <h2 className="text-4xl font-semibold text-deep sm:text-6xl">Find your vibe</h2>
          </motion.div>
          <div className="flex h-[640px] flex-col gap-3 md:h-[560px] md:flex-row">
            {homepageVibes.map((v, i) => {
              const on = vibe === i;
              return (
                <motion.button key={v.n} onMouseEnter={() => setVibe(i)} onClick={() => setVibe(i)} aria-pressed={on} animate={{ flexGrow: on ? 4 : 1 }} transition={{ duration: 0.7, ease }} style={{ flexBasis: 0 }} className="group relative min-h-0 overflow-hidden rounded-[2rem] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose">
                  <img
                    src={v.local}
                    alt={v.n}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = img(v.i, 1000);
                    }}
                    className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ${on ? "scale-100" : "scale-110"}`}
                  />
                  <div className={`absolute inset-0 transition-colors duration-500 ${on ? "bg-gradient-to-t from-deep/85 via-transparent to-transparent" : "bg-deep/55"}`} />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    <h3 className={`font-semibold transition-all duration-500 ${on ? "text-4xl" : "text-2xl md:[writing-mode:vertical-rl]"}`}>{v.n}</h3>
                    <AnimatePresence>
                      {on && (
                        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                          <p className="mt-1 text-sm text-white/80">{v.d}</p>
                          <Link to={`/products?vibe=${v.n}`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-blush px-5 py-2.5 text-xs font-bold text-ink hover:bg-white">Shop {v.n} <ArrowRight size={14} /></Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* PERKS */}
        <section className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 px-4 pb-16 sm:px-8 lg:grid-cols-4">
          {perks.map((p, i) => (
            <motion.div key={p.t} {...view} transition={{ delay: i * 0.08, duration: 0.6, ease }} className="flex items-center gap-3 rounded-3xl bg-white p-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blush text-deep"><p.i size={20} /></span>
              <div><h3 className="font-sans text-sm font-bold">{p.t}</h3><p className="text-xs text-ink/60">{p.d}</p></div>
            </motion.div>
          ))}
        </section>

        {/* COLLECTIONS (scroll rail) */}
        <section className="bg-deep py-20 text-white">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <motion.div {...view} className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-script text-5xl text-blush">The collections</p>
                <h2 className="text-4xl font-semibold sm:text-5xl">Shop by category</h2>
              </div>
              <div className="flex gap-2">
                {([-1, 1] as const).map((d) => {
                  const enabled = d < 0 ? canScroll.left : canScroll.right;
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={!enabled}
                      onClick={() => scrollRail(d)}
                      aria-label={d < 0 ? "Scroll left" : "Scroll right"}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 transition hover:border-rose hover:bg-rose disabled:pointer-events-none disabled:opacity-30"
                    >
                      {d < 0 ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
            <div
              ref={rail}
              onScroll={syncRail}
              onMouseDown={(e) => {
                if (!rail.current) return;
                drag.current = { down: true, startX: e.pageX, startLeft: rail.current.scrollLeft, moved: false };
              }}
              onMouseMove={(e) => {
                if (!drag.current.down || !rail.current) return;
                const dx = e.pageX - drag.current.startX;
                if (Math.abs(dx) > 5) drag.current.moved = true;
                rail.current.scrollLeft = drag.current.startLeft - dx;
              }}
              onMouseUp={() => { drag.current.down = false; }}
              onMouseLeave={() => { drag.current.down = false; }}
              className={`flex cursor-grab snap-x snap-proximity gap-4 overflow-x-auto pb-2 select-none active:cursor-grabbing sm:gap-5 ${hide}`}
            >
              {categories.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, x: 40 }}
                  animate={railInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 40 }}
                  transition={{ delay: i * 0.07, duration: 0.7, ease }}
                  className="shrink-0 snap-start"
                >
                  <Link
                    to={`/products?category=${encodeURIComponent(c.name)}`}
                    draggable={false}
                    onClick={(e) => {
                      if (drag.current.moved) e.preventDefault();
                    }}
                    className="group relative block aspect-[3/4] w-[68vw] overflow-hidden rounded-[2rem] sm:w-[300px] lg:w-[320px]"
                  >
                    <img
                      src={c.image || img("photo-1523381210434-271e8be1f52b", 800)}
                      alt={c.name}
                      loading="lazy"
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-[900ms] group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/15 to-transparent transition-colors duration-500 group-hover:from-deep/95 group-hover:via-deep/30" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                      <div className="transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
                        <h3 className="text-2xl font-semibold">{c.name}</h3>
                        <p className="text-sm text-white/75 transition-colors duration-300 group-hover:text-white">
                          {c.itemCount} {c.itemCount === 1 ? "style" : "styles"}
                        </p>
                      </div>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose transition-transform group-hover:rotate-45">
                        <ArrowUpRight size={17} />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* THE EDIT */}
        {freshPicksIsActive && (
          <section className="bg-beige py-20">
            <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
              <motion.div {...view} className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-script text-5xl text-rose">Fresh picks</p>
                  <h2 className="text-4xl font-semibold text-deep sm:text-5xl">The edit</h2>
                  <div className="mt-4 inline-flex rounded-full bg-white p-1 shadow-[0_1px_3px_rgba(31,37,89,0.08)]" role="tablist" aria-label="Switch collection by fit">
                    {([
                      { key: "Women", label: "For Her" },
                      { key: "Men", label: "For Him" },
                    ] as const).map((item) => {
                      const active = editFor === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setEditFor(item.key)}
                          className="relative rounded-full px-5 py-2 text-xs font-bold transition"
                        >
                          {active && (
                            <motion.span
                              layoutId="edit-fit-pill"
                              className="absolute inset-0 rounded-full bg-rose"
                              transition={{ type: "spring", stiffness: 400, damping: 32 }}
                            />
                          )}
                          <span className={`relative ${active ? "text-white" : "text-ink/70 hover:text-deep"}`}>
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Link to={`/products?for=${editFor}`} className="group/btn flex items-center gap-2 text-sm font-bold text-deep transition-colors duration-300 hover:text-rose">
                  Shop all <ArrowRight size={16} className="transition-transform duration-300 group-hover/btn:translate-x-1" />
                </Link>
              </motion.div>
              <div className={`mb-8 flex gap-2 overflow-x-auto ${hide}`} role="tablist" aria-label="Filter products">
                {["All", ...cats.map((c) => c.n)].map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="relative shrink-0 rounded-full px-5 py-2.5 text-xs font-bold">
                    {tab === t && <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-deep" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <span className={`relative ${tab === t ? "text-white" : "text-ink/70"}`}>{t}</span>
                  </button>
                ))}
              </div>
              <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                <AnimatePresence mode="popLayout">
                  {shown.map((p) => (
                    <motion.div layout key={`${editFor}-${p.id}`} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.4, ease }} className="flex flex-col [&>div]:flex-1">
                      <Card p={p} liked={wish.includes(p.id)} onLike={() => like(p.id)} onAdd={() => add(p)} onBuy={() => buyNow(p)} onQuick={() => openQuick(p)} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>
          </section>
        )}

        {/* DEALS OF THE DAY */}
        {dealIsActive && (
          <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8">
            <motion.div {...view} className="grid items-center gap-8 rounded-[2rem] bg-lilac/40 p-6 sm:p-10 lg:grid-cols-[1fr_1.7fr]">
              <div className="flex flex-col justify-center">
                <p className="font-script text-5xl text-rose">Today only</p>
                <h2 className="text-4xl font-semibold text-deep sm:text-5xl">Deals of the day</h2>
                <p className="mt-2 text-sm text-ink/65">Prices reset at midnight.</p>
                <div className="mt-6 flex items-center gap-2" aria-label="Time left">
                  {[hh, mm, ss].map((v, i) => (
                    <span key={i} className="flex items-center gap-2">
                      <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-deep text-xl font-bold tabular-nums text-white">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span key={v} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.14 }}>{v}</motion.span>
                        </AnimatePresence>
                      </span>
                      {i < 2 && <span className="font-bold text-deep">:</span>}
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {topDealProducts.map((p) => (
                  <div key={p.id} className="group overflow-hidden rounded-3xl bg-white">
                    <Link to={`/products/${p.id}`} className="block aspect-square overflow-hidden"><img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" /></Link>
                    <div className="p-4">
                      <p className="line-clamp-1 text-sm font-semibold">{p.name}</p>
                      <p className="mt-1 text-sm"><span className="font-bold text-rose">{inr(getDealPrice(p))}</span> <span className="text-xs text-ink/45 line-through">{inr(p.originalPrice)}</span></p>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button onClick={() => add({ ...p, price: getDealPrice(p) })} className="rounded-full bg-blush py-2 text-xs font-bold text-ink transition hover:bg-rose hover:text-white">Add to bag</button>
                        <button onClick={() => buyNow({ ...p, price: getDealPrice(p) })} className="rounded-full bg-deep py-2 text-xs font-bold text-white transition hover:bg-rose">Buy now</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </section>
        )}

        {/* SHOP THE LOOK */}
        <section className="bg-beige py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <motion.div {...view} className="mb-10">
              <p className="font-script text-5xl text-rose">Complete the look</p>
              <h2 className="text-4xl font-semibold text-deep sm:text-5xl">Shop the look</h2>
              <p className="mt-2 text-sm text-ink/60">Tap a dot to find the piece.</p>
            </motion.div>
            <div className="grid items-stretch gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <motion.div {...view} onClick={() => setHot(null)} className="relative mx-auto w-full max-w-[520px] self-start overflow-hidden rounded-[2rem] bg-lilac/40">
                <img src="/banners/look.jpg" alt="Styled look" loading="lazy" className="block h-auto w-full" />
                {lookDisplayProducts.map((l, i) => {
                  const p = l.product; const on = hot === i; return (
                    <div key={p.id} className="absolute" style={{ left: l.x, top: l.y }}>
                      <button onClick={(e) => { e.stopPropagation(); setHot(on ? null : i); }} aria-label={`Show ${p.name}`} aria-expanded={on} className="relative flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-rose shadow-lg">
                        <motion.span animate={{ scale: [1, 1.9], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} className="absolute inset-0 rounded-full bg-white" />
                        <Plus size={16} className={`relative transition-transform ${on ? "rotate-45" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {on && (
                          <div className="absolute left-1/2 top-6 z-10 -translate-x-1/2" onClick={(e) => e.stopPropagation()}>
                            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="w-44 rounded-2xl bg-white p-3 shadow-xl">
                              <p className="text-xs font-semibold text-ink">{p.name}</p><p className="text-sm font-bold text-rose">{inr(p.price)}</p>
                              <Link to={`/products/${p.id}`} className="text-[11px] font-bold text-deep underline underline-offset-2">View product</Link>
                            </motion.div>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </motion.div>
              <motion.div {...view} className="flex flex-col rounded-[2rem] bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                <h3 className="text-2xl font-semibold text-deep">The pieces</h3>
                <div className="mt-5 space-y-3">
                  {lookDisplayProducts.map((l, i) => {
                    const p = l.product; return (
                      <div key={p.id} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} className={`flex items-center gap-3 rounded-2xl border p-3 transition ${hot === i ? "border-rose bg-blush/30" : "border-transparent bg-cream"}`}>
                        <Link to={`/products/${p.id}`} className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-beige">
                          <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link to={`/products/${p.id}`} className="line-clamp-1 text-sm font-semibold text-ink hover:text-rose">{p.name}</Link>
                          <p className="text-sm font-bold text-deep">{inr(p.price)}</p>
                        </div>
                        <button onClick={() => add(p)} aria-label={`Add ${p.name} to bag`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep text-white transition hover:bg-rose"><Plus size={15} /></button>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-auto pt-6">
                  <div className="flex items-center justify-between border-t border-beige pt-4"><span className="text-sm text-ink/60">Total</span><span className="text-xl font-bold text-deep">{inr(lookDisplayProducts.reduce((t, l) => t + l.product.price, 0))}</span></div>
                  <button onClick={addFullLook} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-rose py-3.5 text-sm font-bold text-white transition hover:bg-deep"><ShoppingBag size={16} /> Add the full look</button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* SHOP BY BUDGET */}
        <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8">
          <motion.div {...view} className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-script text-5xl text-rose">Smart picks</p>
              <h2 className="text-4xl font-semibold text-deep sm:text-5xl">Shop by budget</h2>
            </div>
            <Link to="/products" className="flex items-center gap-2 text-sm font-bold text-deep transition-all hover:gap-4 hover:text-rose">
              View all <ArrowRight size={16} />
            </Link>
          </motion.div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayBudgetCards.map((b, i) => (
              <motion.div key={b.a} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.6, ease }}>
                <Link
                  to={b.to}
                  className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(214,69,138,0.18)] ${b.dark
                    ? "border-deep bg-deep text-white"
                    : "border-deep/10 bg-white text-ink shadow-[0_1px_3px_rgba(31,37,89,0.08)]"
                    }`}
                >
                  {!b.dark && <div aria-hidden className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full ${b.accent} transition-transform duration-500 group-hover:scale-125`} />}
                  {b.dark && <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-rose/25 transition-transform duration-500 group-hover:scale-125" />}

                  <div className="relative flex items-center justify-between gap-3">
                    <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${b.pill}`}>{b.tag}</span>
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45 ${b.dark ? "bg-white/15 text-white group-hover:bg-rose" : "bg-cream text-deep group-hover:bg-rose group-hover:text-white"}`}>
                      <ArrowUpRight size={16} />
                    </span>
                  </div>

                  <div className="relative mt-7">
                    <p className={`text-xs font-semibold uppercase tracking-wider ${b.dark ? "text-blush" : "text-ink/50"}`}>{b.t}</p>
                    <h3 className={`mt-1 text-3xl font-semibold sm:text-4xl ${b.dark ? "text-white" : "text-deep"}`}>{b.a}</h3>
                    <p className={`mt-2 text-xs leading-5 ${b.dark ? "text-white/70" : "text-ink/60"}`}>{b.d}</p>
                  </div>

                  <div className={`relative mt-6 flex items-center gap-2 border-t pt-4 text-xs font-bold ${b.dark ? "border-white/15 text-blush" : "border-beige text-deep group-hover:text-rose"}`}>
                    Shop range <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* SALE (parallax + coupon) */}
        {couponIsActive && (
          <section ref={sale} className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8">
            <motion.div {...view} className="relative overflow-hidden rounded-[2rem] bg-deep">
              <motion.img src={img("photo-1445205170230-053b83016050", 1600)} alt="" aria-hidden style={{ y: saleY }} className="absolute inset-x-0 -top-[15%] h-[130%] w-full object-cover opacity-40" />
              <div className="absolute inset-0 bg-gradient-to-r from-deep via-deep/80 to-transparent" />
              <div className="relative px-7 py-16 sm:px-14 sm:py-24">
                <p className="font-script text-5xl text-blush">{cmsCoupon?.eyebrow || cmsCoupon?.title || "Fresh season edit"}</p>
                <h2 className="mt-2 max-w-xl text-4xl font-semibold leading-[1.05] text-white sm:text-6xl">{cmsCoupon?.heading || "Style up. Take ₹300 off."}</h2>
                <p className="mt-4 max-w-md text-sm text-white/75">{cmsCoupon?.description || `${couponMinimumText} Free exchanges on every order.`}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button onClick={() => { navigator.clipboard?.writeText(cmsCoupon?.code || "ZOVEN300"); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="rounded-full border border-dashed border-blush px-5 py-3 text-sm font-bold text-white hover:bg-white/10">
                    {cmsCoupon?.code || "ZOVEN300"} <span className="ml-2 text-xs text-blush">{copied ? "Copied" : "Copy code"}</span>
                  </button>
                  <Link to="/products?sort=new" className="rounded-full bg-rose px-7 py-3 text-sm font-bold text-white hover:bg-white hover:text-deep">Shop new arrivals</Link>
                </div>
              </div>
            </motion.div>
          </section>
        )}

        {/* LOOKBOOK (drag) */}
        {styledByYouIsActive && (
          <section className="pb-16 pt-6">
            <motion.div {...view} className="mx-auto mb-8 flex max-w-[1400px] items-end justify-between px-4 sm:px-8">
              <div><p className="font-script text-5xl text-rose">Styled by you</p><h2 className="text-4xl font-semibold text-deep sm:text-5xl">The lookbook</h2></div>
              <p className="hidden text-sm text-ink/55 sm:block">Drag to explore</p>
            </motion.div>
            <Lookbook items={styledProducts} />
          </section>
        )}

        {/* REVIEWS */}
        <section className="mx-auto max-w-4xl px-5 py-20 text-center">
          <p className="font-script text-5xl text-rose">Loved by everyone</p>
          <div className="mt-8 flex min-h-[240px] flex-col items-center justify-center rounded-[2rem] border border-deep/10 bg-white px-6 py-10 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:min-h-[230px] sm:px-12">
            <AnimatePresence mode="wait">
              <motion.div key={rev} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.45, ease }} className="flex flex-col items-center">
                <div className="flex justify-center gap-1 text-rose">{[0, 1, 2, 3, 4].map((k) => <Star key={k} size={18} fill="currentColor" />)}</div>
                <blockquote className="mt-5 max-w-2xl text-2xl font-semibold leading-snug text-deep sm:text-3xl" style={{ fontFamily: "'Playfair Display', serif" }}>{reviews[rev].t}</blockquote>
                <p className="mt-5 text-sm font-bold text-ink/75">{reviews[rev].n}, {reviews[rev].c}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-6 flex justify-center gap-2">
            {reviews.map((_, i) => <button key={i} onClick={() => setRev(i)} aria-label={`Review ${i + 1}`} className={`h-2 rounded-full transition-all ${i === rev ? "w-8 bg-rose" : "w-2 bg-deep/25"}`} />)}
          </div>
        </section>

        {/* BRANDS */}
        <section className="overflow-hidden py-10" aria-label="Brands we love">
          <div className="[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ duration: 35, repeat: Infinity, ease: "linear" }} className="flex w-max">
              {[...brands, ...brands].map((b, i) => <span key={i} className="px-10 text-3xl font-semibold text-deep/30 transition-colors hover:text-rose sm:px-14 sm:text-4xl" style={{ fontFamily: "'Playfair Display', serif" }}>{b}</span>)}
            </motion.div>
          </div>
        </section>

        {/* QUICK VIEW */}
        <AnimatePresence>
          {quick && (
            <motion.div role="dialog" aria-modal="true" aria-label={quick.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuick(null)} className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-6">
              <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} onClick={(e) => e.stopPropagation()} className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl md:grid-cols-2">
                <button onClick={() => setQuick(null)} aria-label="Close quick view" className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"><X size={17} /></button>
                <img src={quick.image} alt={quick.name} className="h-64 w-full object-cover md:h-full" />
                <div className="p-6 sm:p-8">
                  <p className="text-xs text-ink/55">{quick.category}</p>
                  <h3 className="mt-1 text-2xl font-semibold text-deep">{quick.name}</h3>
                  <p className="mt-3 text-2xl font-bold text-deep">{inr(quick.price)} <span className="text-sm font-normal text-ink/45 line-through">{inr(quick.originalPrice)}</span></p>
                  {sizesFor(quick.category).length > 0 && (
                    <>
                      <p className="mt-5 text-xs font-bold">Size: {size}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {sizesFor(quick.category).map((s) => <button key={s} onClick={() => setSize(s)} aria-pressed={size === s} className={`h-10 w-10 rounded-full text-xs font-bold transition ${size === s ? "bg-rose text-white" : "bg-beige hover:bg-blush"}`}>{s}</button>)}
                      </div>
                      <Link to="/size-guide" className="mt-2 inline-block text-xs font-semibold text-deep underline underline-offset-4">Size guide</Link>
                    </>
                  )}
                  <div className="mt-6 space-y-4">
                    <div className="inline-flex items-center rounded-full border border-deep/20">
                      <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="flex h-10 w-10 items-center justify-center"><Minus size={15} /></button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity" className="flex h-10 w-10 items-center justify-center"><Plus size={15} /></button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button onClick={() => { add(quick, qty, size); setQuick(null); }} className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-rose px-4 py-3 text-sm font-bold text-white transition hover:bg-deep"><ShoppingBag size={16} /> Add to bag</button>
                      <button onClick={() => { setQuick(null); buyNow(quick, qty, size); }} className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-deep bg-white px-4 py-3 text-sm font-bold text-deep transition hover:bg-deep hover:text-white"><Zap size={16} /> Buy now</button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOAST */}
        <AnimatePresence>
          {toast && (
            <motion.div role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-deep px-5 py-3 text-sm font-medium text-white shadow-xl">
              <Check size={16} className="text-blush" /> {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default Home;  