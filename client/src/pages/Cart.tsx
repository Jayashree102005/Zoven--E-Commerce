
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ShieldCheck,
  Truck,
  RefreshCw,
  Tag,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

type CartProduct = {
  id: number | string;
  name: string;
  category: string;
  brand?: string;
  price: number;
  originalPrice?: number;
  image: string;
  qty: number;
  color?: string;
  size?: string;
  stock?: number;
};

const Cart = () => {
  const navigate = useNavigate();

  const [cart, setCart] = useState<CartProduct[]>([]);
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState(false);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(() => {
    try {
      const saved = sessionStorage.getItem("zoven-coupon");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("bag");
      setCart(savedCart ? JSON.parse(savedCart) : []);
    } catch {
      setCart([]);
    }
  }, []);

  const updateCart = (updatedCart: CartProduct[]) => {
    setCart(updatedCart);
    localStorage.setItem("bag", JSON.stringify(updatedCart));

    window.dispatchEvent(
      new CustomEvent("bag-updated", {
        detail: {
          count: updatedCart.reduce((sum, item) => sum + item.qty, 0),
        },
      })
    );
  };

  const lineKey = (item: CartProduct) =>
    `${item.id}::${item.color ?? ""}::${item.size ?? ""}`;

  const increaseQty = (key: string) => {
    const updatedCart = cart.map((item) =>
      lineKey(item) === key
        ? {
          ...item,
          qty: Math.min(item.qty + 1, item.stock ?? 99),
        }
        : item
    );

    updateCart(updatedCart);
  };

  const decreaseQty = (key: string) => {
    const updatedCart = cart
      .map((item) =>
        lineKey(item) === key
          ? { ...item, qty: item.qty - 1 }
          : item
      )
      .filter((item) => item.qty > 0);

    updateCart(updatedCart);
  };

  const removeItem = (key: string) => {
    const updatedCart = cart.filter((item) => lineKey(item) !== key);
    updateCart(updatedCart);
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const discount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discount) : 0;
  const total = Math.max(0, subtotal + shipping - discount);

  useEffect(() => {
    if (!appliedCoupon) return;
    if (cart.length === 0) {
      setAppliedCoupon(null);
      sessionStorage.removeItem("zoven-coupon");
      return;
    }

    let cancelled = false;
    const revalidate = async () => {
      try {
        const res = await fetch(`${API_URL}/payments/validate-coupon`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cart.map((item) => ({
              id: Number(item.id),
              qty: Number(item.qty),
            })),
            couponCode: appliedCoupon.code,
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.success) {
          setAppliedCoupon(null);
          sessionStorage.removeItem("zoven-coupon");
          setCouponError(true);
          setCouponMessage(data.message || "Coupon is no longer applicable.");
        } else {
          const next = { code: data.code, discount: Number(data.discount) };
          setAppliedCoupon(next);
          sessionStorage.setItem("zoven-coupon", JSON.stringify(next));
          setCouponError(false);
          setCouponMessage(data.message || "");
        }
      } catch {
        // Keep existing state if offline
      }
    };

    revalidate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  const applyCoupon = async () => {
    const code = coupon.trim();
    if (!code) {
      setCouponError(true);
      setCouponMessage("Please enter a coupon code.");
      return;
    }

    setApplyingCoupon(true);
    setCouponMessage("");
    setCouponError(false);

    try {
      const response = await fetch(`${API_URL}/payments/validate-coupon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            id: Number(item.id),
            qty: Number(item.qty),
          })),
          couponCode: code,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setAppliedCoupon(null);
        sessionStorage.removeItem("zoven-coupon");
        setCouponError(true);
        setCouponMessage(data.message || "Invalid coupon code.");
        return;
      }

      const nextCoupon = {
        code: data.code,
        discount: Number(data.discount),
      };
      setAppliedCoupon(nextCoupon);
      setCoupon(data.code);
      sessionStorage.setItem("zoven-coupon", JSON.stringify(nextCoupon));
      setCouponError(false);
      setCouponMessage(data.message || `Coupon ${data.code} applied!`);
    } catch {
      setCouponError(true);
      setCouponMessage("Unable to validate coupon. Please try again.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCoupon("");
    setCouponMessage("");
    setCouponError(false);
    sessionStorage.removeItem("zoven-coupon");
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      sessionStorage.setItem("zentrocart-redirect", "/checkout");
      navigate("/login");
      return;
    }

    navigate("/checkout");
  };

  return (
    <div className="min-h-screen bg-cream px-4 py-10 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-10">
          <Link
            to="/products"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-deep transition hover:gap-3 hover:text-rose"
          >
            <ArrowLeft size={17} />
            Continue Shopping
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-script mb-1 text-4xl text-rose">
                Your Shopping Bag
              </p>

              <h1 className="text-4xl font-semibold text-deep sm:text-5xl">
                Shopping Cart
              </h1>

              <p className="mt-3 text-sm text-ink/60">
                {totalItems} {totalItems === 1 ? "item" : "items"} in your bag
              </p>
            </div>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-3xl border border-deep/10 bg-white px-5 py-20 text-center shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blush/50">
              <ShoppingBag size={34} className="text-rose" />
            </div>

            <h2 className="text-2xl font-semibold text-deep">
              Your bag is feeling lonely
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-ink/60">
              Looks like you haven't added anything to your bag yet.
              Explore our collection and find something you love.
            </p>

            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-rose px-8 py-4 text-sm font-bold text-white transition hover:bg-deep"
            >
              Explore Products
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_380px]">

            {/* Cart Items */}
            <div className="space-y-5">
              <div className="rounded-3xl border border-deep/10 bg-white p-5 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-7">
                <div className="mb-6 flex items-center justify-between border-b border-beige pb-5">
                  <h2 className="text-xl font-semibold text-deep">
                    Your Items
                  </h2>

                  <span className="text-sm text-ink/55">
                    {totalItems} {totalItems === 1 ? "product" : "products"}
                  </span>
                </div>

                <div className="space-y-7">
                  {cart.map((item) => {
                    const key = lineKey(item);
                    return (
                      <div
                        key={key}
                        className="flex flex-col gap-5 border-b border-beige pb-7 last:border-0 last:pb-0 sm:flex-row"
                      >
                        <Link
                          to={`/products/${item.id}`}
                          className="h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-beige sm:h-36 sm:w-32"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        </Link>

                        <div className="flex flex-1 flex-col justify-between gap-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-rose">
                                {item.category}
                              </p>

                              <Link
                                to={`/products/${item.id}`}
                                className="mt-1 block text-lg font-semibold text-deep transition hover:text-rose"
                              >
                                {item.name}
                              </Link>

                              {item.brand && (
                                <p className="mt-1 text-xs text-ink/55">
                                  {item.brand}
                                </p>
                              )}

                              {(item.color || item.size) && (
                                <p className="mt-2 text-xs text-ink/65">
                                  {item.color ? `Colour: ${item.color}` : ""}
                                  {item.color && item.size ? " · " : ""}
                                  {item.size ? `Size: ${item.size}` : ""}
                                </p>
                              )}
                            </div>

                            <button
                              onClick={() => removeItem(key)}
                              className="rounded-full p-2 text-ink/40 transition hover:bg-blush/40 hover:text-rose"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center rounded-full border border-deep/15">
                              <button
                                onClick={() => decreaseQty(key)}
                                className="p-2.5 text-deep transition hover:bg-beige"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>

                              <span className="min-w-8 text-center text-sm font-semibold text-ink">
                                {item.qty}
                              </span>

                              <button
                                onClick={() => increaseQty(key)}
                                disabled={item.qty >= (item.stock ?? 99)}
                                className="p-2.5 text-deep transition hover:bg-beige disabled:cursor-not-allowed disabled:opacity-30"
                                aria-label="Increase quantity"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="text-lg font-bold text-deep">
                                ₹{(item.price * item.qty).toLocaleString("en-IN")}
                              </p>

                              {item.originalPrice &&
                                item.originalPrice > item.price && (
                                  <p className="text-xs text-ink/40 line-through">
                                    ₹
                                    {(
                                      item.originalPrice * item.qty
                                    ).toLocaleString("en-IN")}
                                  </p>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Benefits */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-3xl border border-deep/10 bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-deep">
                    <Truck size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-deep">
                      Free Delivery
                    </p>
                    <p className="text-[11px] text-ink/55">
                      Above ₹999
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-3xl border border-deep/10 bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-deep">
                    <RefreshCw size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-deep">
                      Easy Exchanges
                    </p>
                    <p className="text-[11px] text-ink/55">
                      7-day policy
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-3xl border border-deep/10 bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-deep">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-deep">
                      Secure Shopping
                    </p>
                    <p className="text-[11px] text-ink/55">
                      Safe checkout
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:sticky lg:top-6">
              <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-7">
                <h2 className="text-xl font-semibold text-deep">
                  Order Summary
                </h2>

                <div className="mt-7 space-y-4 border-b border-beige pb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink/60">
                      Subtotal ({totalItems} items)
                    </span>
                    <span className="font-semibold text-ink">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-ink/60">
                      Shipping
                    </span>
                    <span className="font-semibold text-rose">
                      {shipping === 0
                        ? "FREE"
                        : `₹${shipping.toLocaleString("en-IN")}`}
                    </span>
                  </div>

                  {subtotal < 999 && (
                    <p className="rounded-2xl bg-blush/35 p-3 text-xs leading-5 text-deep">
                      Add ₹{(999 - subtotal).toLocaleString("en-IN")} more
                      to unlock free delivery!
                    </p>
                  )}
                </div>

                {/* Coupon */}
                <div className="py-6">
                  <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-deep">
                    <Tag size={16} className="text-rose" />
                    Apply Coupon
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value)}
                      placeholder="Enter coupon code"
                      disabled={applyingCoupon}
                      className="min-w-0 flex-1 rounded-full border border-deep/15 bg-cream px-4 py-3 text-xs uppercase outline-none transition focus:border-rose"
                    />

                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="rounded-full border border-rose/30 bg-blush/30 px-5 py-3 text-xs font-bold text-deep transition hover:bg-rose hover:text-white"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={applyCoupon}
                        disabled={applyingCoupon}
                        className="rounded-full bg-deep px-5 py-3 text-xs font-bold text-white transition hover:bg-rose disabled:opacity-60"
                      >
                        {applyingCoupon ? "Applying..." : "Apply"}
                      </button>
                    )}
                  </div>

                  {couponMessage && (
                    <p
                      className={`mt-3 text-xs ${couponError ? "text-red-600" : "text-green-700"
                        }`}
                    >
                      {couponMessage}
                    </p>
                  )}
                </div>

                {discount > 0 && (
                  <div className="flex items-center justify-between border-t border-beige pt-4 text-sm">
                    <span className="text-ink/65">
                      Discount ({appliedCoupon?.code})
                    </span>
                    <span className="font-semibold text-green-700">
                      -₹{discount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-beige pt-5">
                  <span className="text-base font-semibold text-deep">
                    Total
                  </span>

                  <span className="text-2xl font-bold text-deep">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                  className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-rose px-6 py-4 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Proceed to Checkout
                  <ArrowRight size={17} />
                </button>

                <p className="mt-4 text-center text-[11px] leading-5 text-ink/45">
                  Secure checkout · Your cart is saved automatically
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
