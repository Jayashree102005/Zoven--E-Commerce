
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  ShoppingBag,
  Trash2,
  Sparkles,
  ShoppingCart,
} from "lucide-react";
import type { Product } from "./Products";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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

const defaultSizeFor = (category: string) =>
  category === "Apparel" ? "M" : category === "Footwear" ? "8" : "";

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
  `₹${price.toLocaleString("en-IN")}`;

const Wishlist = () => {
  const [wishlist, setWishlist] = useState<number[]>(() =>
    load<unknown[]>("wishlist", [])
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0)
  );

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [bag, setBag] = useState<BagLine[]>(() =>
    load<BagLine[]>("bag", [])
  );

  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_URL}/products`);
        const data: { success?: boolean; products?: Product[] } =
          await response.json();

        if (active && response.ok && Array.isArray(data.products)) {
          setAllProducts(data.products);
        }
      } catch (error) {
        console.error("Wishlist products fetch error:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  // Get complete product details using saved wishlist IDs
  const wishlistProducts = allProducts.filter((product) =>
    wishlist.includes(Number(product.id))
  );

  useEffect(() => {
    save("wishlist", wishlist);
    window.dispatchEvent(new Event("wishlist-updated"));
  }, [wishlist]);

  useEffect(() => {
    save("bag", bag);

    window.dispatchEvent(
      new CustomEvent("bag-updated", {
        detail: bag.reduce((total, item) => total + item.qty, 0),
      })
    );
  }, [bag]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const removeFromWishlist = (id: number) => {
    const targetId = Number(id);
    setWishlist((current) => current.filter((item) => Number(item) !== targetId));
    setToast("Removed from your wishlist");
  };

  const moveToBag = (product: Product) => {
    if (product.stock === 0) {
      setToast("This product is out of stock");
      return;
    }

    const color = "";
    const size = defaultSizeFor(product.category);
    const existing = bag.find(
      (item) => Number(item.id) === Number(product.id) && (item.size ?? "") === size
    );

    if (existing && existing.qty >= (product.stock ?? 99)) {
      setToast("Maximum available stock already added");
      return;
    }

    setBag((current) => {
      const found = current.find(
        (item) => Number(item.id) === Number(product.id) && (item.size ?? "") === size
      );

      if (found) {
        const nextQty = Math.min(
          found.qty + 1,
          product.stock ?? 99
        );

        return current.map((item) =>
          Number(item.id) === Number(product.id) && (item.size ?? "") === size
            ? {
                ...item,
                qty: nextQty,
                quantity: nextQty,
              }
            : item
        );
      }

      const newItem: BagLine = {
        id: Number(product.id),
        name: product.name,
        title: product.name,
        brand: product.brand,
        category: product.category,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.image,
        img: product.image,
        color,
        size,
        qty: 1,
        quantity: 1,
      };

      return [...current, newItem];
    });

    setWishlist((current) =>
      current.filter((id) => Number(id) !== Number(product.id))
    );

    setToast("Product added to your bag");
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Header */}
      <section className="border-b border-deep/10 bg-beige px-5 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <nav className="flex items-center gap-2 text-xs text-ink/55">
            <Link to="/" className="hover:text-rose">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-deep">
              Wishlist
            </span>
          </nav>

          <div className="mt-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush text-rose">
                  <Heart size={23} />
                </span>
                <p className="font-script text-4xl text-rose">
                  Your favourites
                </p>
              </div>

              <h1 className="mt-3 text-4xl font-semibold text-deep sm:text-5xl">
                My Wishlist
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-ink/60">
                Keep the things you love close. Your favourite finds,
                all in one place.
              </p>
            </div>

            <div className="rounded-3xl border border-deep/10 bg-white/80 px-6 py-4 shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
              <p className="text-xs text-ink/55">
                Saved items
              </p>
              <p className="mt-1 text-3xl font-bold text-deep">
                {wishlistProducts.length.toString().padStart(2, "0")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Wishlist Products */}
      <main className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-lilac border-t-rose" />
            <p className="mt-4 text-sm text-ink/60">Loading your wishlist...</p>
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center sm:py-24">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blush/50 text-rose">
              <Heart size={42} strokeWidth={1.3} />
            </div>

            <Sparkles size={20} className="mt-7 text-lilac" />

            <h2 className="mt-4 text-3xl font-semibold text-deep">
              Your wishlist is waiting
            </h2>

            <p className="mt-3 max-w-sm text-sm leading-6 text-ink/60">
              You haven't saved anything yet. Explore our collections
              and add the pieces you love.
            </p>

            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-rose px-8 py-3.5 text-sm font-bold text-white transition hover:bg-deep"
            >
              Explore products
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-semibold text-deep">
                  Your saved collection
                </h2>
                <p className="mt-1 text-xs text-ink/55">
                  {wishlistProducts.length} saved{" "}
                  {wishlistProducts.length === 1 ? "item" : "items"}
                </p>
              </div>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm font-bold text-deep transition hover:gap-3 hover:text-rose"
              >
                Continue shopping
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {wishlistProducts.map((product) => (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-3xl border border-deep/10 bg-white shadow-[0_1px_3px_rgba(31,37,89,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(214,69,138,0.18)]"
                >
                  <div className="relative aspect-[4/4.5] overflow-hidden bg-beige">
                    <Link to={`/products/${product.id}`}>
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src =
                            "https://placehold.co/600x750/F7ECF2/1F2559?text=Zoven";
                        }}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                    </Link>

                    {(product.badge || product.isNew) && (
                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white ${
                          product.badge ? "bg-rose" : "bg-deep"
                        }`}
                      >
                        {product.badge ?? "New"}
                      </span>
                    )}

                    <button
                      onClick={() => removeFromWishlist(product.id)}
                      aria-label="Remove from wishlist"
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-deep shadow-md transition hover:bg-blush hover:text-rose"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-deep/60">
                      {product.brand} · {product.category}
                    </p>

                    <Link to={`/products/${product.id}`}>
                      <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-semibold text-ink transition hover:text-rose">
                        {product.name}
                      </h3>
                    </Link>

                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-lg font-bold text-deep">
                        {inr(product.price)}
                      </span>

                      <span className="text-xs text-ink/40 line-through">
                        {inr(product.originalPrice)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink/60">
                        <span className="text-rose">★</span> {product.rating} ({product.reviews})
                      </span>

                      {product.stock === 0 ? (
                        <span className="text-xs font-semibold text-red-600">
                          Out of stock
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-deep">
                          In stock
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => moveToBag(product)}
                      disabled={product.stock === 0}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-rose py-3 text-sm font-bold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      <ShoppingBag size={16} />
                      Move to bag
                    </button>

                    <button
                      onClick={() => removeFromWishlist(product.id)}
                      className="mt-3 flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold text-ink/50 transition hover:text-red-600"
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {wishlistProducts.length > 0 && (
          <div className="mt-14 flex flex-col items-center justify-between gap-5 rounded-3xl bg-deep px-7 py-9 text-center sm:flex-row sm:px-10 sm:text-left">
            <div>
              <p className="font-script text-4xl text-blush">
                A little more to discover
              </p>
              <h3 className="mt-1 text-2xl font-semibold text-white">
                Find something you'll love.
              </h3>
              <p className="mt-2 text-sm text-white/70">
                Explore more thoughtfully chosen collections.
              </p>
            </div>

            <Link
              to="/products"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-rose px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white hover:text-deep"
            >
              Shop now
              <ShoppingCart size={16} />
            </Link>
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-deep px-6 py-3.5 text-sm font-medium text-white shadow-xl">
          <ShoppingBag size={16} className="text-blush" />
          {toast}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
