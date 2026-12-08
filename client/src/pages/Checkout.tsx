
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  ShieldCheck,
  Truck,
  CreditCard,
  CheckCircle2,
  ShoppingBag,
  PlusCircle,
  Check,
  UserRound,
  Mail,
  Phone,
  Trash2,
  Star,
  Smartphone,
  Landmark,
  LockKeyhole,
  Building2,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type CartProduct = {
  id: string;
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

type AddressForm = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

type SavedAddress = AddressForm & {
  id: string;
  isDefault: boolean;
};

type PaymentMethod = "CARD" | "UPI" | "NET_BANKING";

const emptyAddress: AddressForm = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

const banks = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Canara Bank",
  "Bank of Baroda",
];

const Checkout = () => {
  const navigate = useNavigate();

  const [cart, setCart] = useState<CartProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const [address, setAddress] = useState<AddressForm>(emptyAddress);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressChoice, setAddressChoice] = useState<"saved" | "new">("new");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CARD");

  const [upiId, setUpiId] = useState("demo@zentrocart");
  const [selectedBank, setSelectedBank] = useState("State Bank of India");

  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCreated, setOrderCreated] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState("");
  const [completedTransactionId, setCompletedTransactionId] = useState("");

  const [couponInput, setCouponInput] = useState(() => {
    try {
      const saved = sessionStorage.getItem("zoven-coupon");
      return saved ? JSON.parse(saved).code || "" : "";
    } catch {
      return "";
    }
  });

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

  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState(false);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const submissionLock = useRef(false);

  // Load cart and saved addresses
  useEffect(() => {
    const loadCheckout = async () => {
      const token = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (!token || !storedUser) {
        sessionStorage.setItem("zentrocart-redirect", "/checkout");
        navigate("/login", { replace: true });
        return;
      }

      try {
        const user = JSON.parse(storedUser);

        if (user.role !== "CUSTOMER") {
          navigate("/", { replace: true });
          return;
        }

        const initialAddress: AddressForm = {
          ...emptyAddress,
          fullName: user.name || "",
          email: user.email || "",
        };

        setAddress(initialAddress);

        const savedCart = localStorage.getItem("bag");
        const parsedCart = savedCart ? JSON.parse(savedCart) : [];

        setCart(Array.isArray(parsedCart) ? parsedCart : []);

        const response = await fetch(`${API_URL}/addresses/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();

          const addresses: SavedAddress[] = Array.isArray(data.addresses)
            ? data.addresses
            : [];

          setSavedAddresses(addresses);

          if (addresses.length > 0) {
            const defaultAddress =
              addresses.find((item) => item.isDefault) || addresses[0];

            setSelectedAddressId(defaultAddress.id);
            setAddress(defaultAddress);
            setAddressChoice("saved");
          }
        } else {
          console.error("Unable to fetch saved addresses.");
        }
      } catch (error) {
        console.error("Checkout loading error:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCheckout();
  }, [navigate]);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.qty),
        0
      ),
    [cart]
  );

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.qty), 0),
    [cart]
  );

  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const discount = appliedCoupon
    ? Math.min(subtotal, appliedCoupon.discount)
    : 0;
  const total = Math.max(0, subtotal + shipping - discount);

  // Revalidate coupon when cart changes
  useEffect(() => {
    if (!appliedCoupon || orderCreated || cart.length === 0) return;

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
          setCouponMessage(
            data.message || "Coupon is no longer applicable."
          );
        } else {
          const next = {
            code: data.code,
            discount: Number(data.discount),
          };

          setAppliedCoupon(next);
          sessionStorage.setItem("zoven-coupon", JSON.stringify(next));
          setCouponError(false);
          setCouponMessage(data.message || "");
        }
      } catch {
        // Keep current coupon if offline.
      }
    };

    revalidate();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, orderCreated]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();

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

      const next = {
        code: data.code,
        discount: Number(data.discount),
      };

      setAppliedCoupon(next);
      setCouponInput(data.code);
      sessionStorage.setItem("zoven-coupon", JSON.stringify(next));
      setCouponError(false);
      setCouponMessage(data.message || `Coupon ${data.code} applied!`);
    } catch {
      setCouponError(true);
      setCouponMessage("Unable to validate coupon. Please try again.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage("");
    setCouponError(false);
    sessionStorage.removeItem("zoven-coupon");
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSelectAddress = (saved: SavedAddress) => {
    setSelectedAddressId(saved.id);
    setAddress(saved);
    setAddressChoice("saved");
    setNotice("");
  };

  const handleAddNewAddress = () => {
    setAddress((previous) => ({
      ...emptyAddress,
      fullName: previous.fullName,
      email: previous.email,
      phone: previous.phone,
    }));

    setSelectedAddressId("");
    setAddressChoice("new");
    setNotice("");
  };

  const handleDeleteAddress = async (
    id: string,
    e: MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();

    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/addresses/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete address.");
      }

      const remaining = savedAddresses.filter((item) => item.id !== id);
      setSavedAddresses(remaining);

      if (selectedAddressId === id) {
        if (remaining.length > 0) {
          const nextAddress =
            remaining.find((item) => item.isDefault) || remaining[0];

          setSelectedAddressId(nextAddress.id);
          setAddress(nextAddress);
          setAddressChoice("saved");
        } else {
          setSelectedAddressId("");
          setAddressChoice("new");

          setAddress((previous) => ({
            ...emptyAddress,
            fullName: previous.fullName,
            email: previous.email,
            phone: previous.phone,
          }));
        }
      }

      setNotice("Address deleted successfully.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to delete address."
      );
    }
  };

  // Demo checkout: no real payment details are collected or charged.
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (submissionLock.current || orderCreated) return;

    setNotice("");

    if (cart.length === 0) {
      setNotice("Your shopping bag is empty.");
      return;
    }

    if (!address.fullName.trim()) {
      setNotice("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
      setNotice("Please enter a valid email address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(address.phone)) {
      setNotice("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!address.address.trim()) {
      setNotice("Please enter your delivery address.");
      return;
    }

    if (!address.city.trim() || !address.state.trim()) {
      setNotice("Please enter your city and state.");
      return;
    }

    if (!/^\d{6}$/.test(address.pincode)) {
      setNotice("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (paymentMethod === "UPI" && !upiId.trim()) {
      setNotice("Please enter a demo UPI ID.");
      return;
    }

    if (paymentMethod === "NET_BANKING" && !selectedBank) {
      setNotice("Please select a bank.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      sessionStorage.setItem("zentrocart-redirect", "/checkout");
      navigate("/login");
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);

    try {
      const shippingAddress: AddressForm = {
        fullName: address.fullName.trim(),
        email: address.email.trim(),
        phone: address.phone.trim(),
        address: address.address.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
      };

      // Save a new address if selected
      if (addressChoice === "new") {
        const addressResponse = await fetch(`${API_URL}/addresses`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(shippingAddress),
        });

        const addressData = await addressResponse.json();

        if (!addressResponse.ok) {
          throw new Error(
            addressData.message || "Unable to save delivery address."
          );
        }

        const newSavedAddress: SavedAddress = {
          ...shippingAddress,
          id: addressData.address.id,
          isDefault: Boolean(addressData.address.isDefault),
        };

        setSavedAddresses((previous) => [
          newSavedAddress,
          ...previous,
        ]);

        setSelectedAddressId(newSavedAddress.id);
        setAddress(newSavedAddress);
        setAddressChoice("saved");
      }

      // Process the selected demo payment method
      const transactionReference = crypto.randomUUID();

      const response = await fetch(`${API_URL}/payments/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            id: Number(item.id),
            qty: Number(item.qty),
            color: item.color || "",
            size: item.size || "",
          })),
          shippingAddress,
          outcome: "SUCCESS",
          paymentMethod,
          transactionReference,
          couponCode: appliedCoupon?.code || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to process payment.");
      }

      if (!data.success || !data.order) {
        throw new Error(data.message || "Payment could not be completed.");
      }

      setOrderCreated(true);
      setCompletedOrderNumber(
        data.order.orderNumber || data.order.id || "Confirmed"
      );
      setCompletedTransactionId(
        data.transactionReference || transactionReference
      );

      localStorage.removeItem("bag");
      sessionStorage.removeItem("zoven-coupon");

      window.dispatchEvent(
        new CustomEvent("bag-updated", {
          detail: { count: 0 },
        })
      );

      setNotice("");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-deep/15 bg-cream px-4 py-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-rose focus:ring-2 focus:ring-blush/60";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-cream">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-lilac border-t-rose" />
          <p className="text-sm font-medium text-deep">
            Loading checkout...
          </p>
        </div>
      </div>
    );
  }

  // Successful payment confirmation
  if (orderCreated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12 text-ink">
        <div className="w-full max-w-xl rounded-3xl border border-deep/10 bg-white p-8 text-center shadow-xl sm:p-12">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-50">
            <CheckCircle2 size={55} className="text-green-600" />
          </div>

          <p className="mt-7 text-sm font-semibold uppercase tracking-[0.2em] text-green-700">
            Payment completed
          </p>

          <h1 className="mt-3 text-3xl font-bold text-deep sm:text-4xl">
            Payment Successful!
          </h1>

          <p className="mt-4 text-sm leading-7 text-ink/60">
            Thank you for shopping with ZentroCart. Your order has been
            placed successfully.
          </p>

          <div className="mt-8 rounded-2xl bg-cream p-5 text-left">
            <div className="flex items-center justify-between gap-3 border-b border-beige pb-4">
              <span className="text-sm text-ink/60">Order Number</span>
              <span className="text-sm font-bold text-deep">
                {completedOrderNumber}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-beige py-4">
              <span className="text-sm text-ink/60">Payment Method</span>
              <span className="text-sm font-bold text-deep">
                {paymentMethod === "CARD"
                  ? "Card"
                  : paymentMethod === "UPI"
                    ? "UPI"
                    : "Net Banking"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-beige py-4">
              <span className="text-sm text-ink/60">Amount Paid</span>
              <span className="text-lg font-bold text-deep">
                ₹{total.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3 pt-4">
              <span className="text-sm text-ink/60">Transaction ID</span>
              <span className="max-w-[65%] break-all text-right text-xs font-semibold text-deep">
                {completedTransactionId}
              </span>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-3 text-xs leading-5 text-green-800">
            This is a demo transaction. No real money was charged.
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-rose px-7 py-3.5 text-sm font-bold text-white transition hover:bg-deep"
            >
              Continue Shopping
              <ArrowRight size={17} />
            </Link>

            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-full border border-deep/15 px-7 py-3.5 text-sm font-bold text-deep transition hover:bg-cream"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-cream px-4 py-16 text-ink">
        <div className="w-full max-w-lg rounded-3xl border border-deep/10 bg-white p-10 text-center shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-blush/50">
            <ShoppingBag size={34} className="text-rose" />
          </div>

          <h1 className="text-2xl font-semibold text-deep">
            Your bag is empty
          </h1>

          <p className="mt-3 text-sm leading-6 text-ink/60">
            Add some products to your bag before proceeding to checkout.
          </p>

          <Link
            to="/products"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-rose px-7 py-3.5 text-sm font-bold text-white transition hover:bg-deep"
          >
            Explore Products
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream px-4 py-10 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-9">
          <Link
            to="/cart"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-deep transition hover:gap-3 hover:text-rose"
          >
            <ArrowLeft size={17} />
            Back to Cart
          </Link>

          <p className="font-script mb-1 text-4xl text-rose">
            Almost there
          </p>

          <h1 className="text-4xl font-semibold text-deep sm:text-5xl">
            Checkout
          </h1>

          <p className="mt-3 text-sm text-ink/60">
            Complete your delivery details to continue.
          </p>
        </div>

        {/* Checkout Steps */}
        <div className="mb-9 flex flex-wrap items-center gap-3 rounded-2xl border border-deep/10 bg-white p-4 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-deep">
            <CheckCircle2 size={19} className="text-rose" />
            Shopping Bag
          </div>

          <div className="h-px w-8 bg-lilac" />

          <div className="flex items-center gap-2 text-sm font-semibold text-deep">
            <MapPin size={18} className="text-rose" />
            Delivery Details
          </div>

          <div className="h-px w-8 bg-beige" />

          <div className="flex items-center gap-2 text-sm font-semibold text-deep">
            <CreditCard size={18} className="text-rose" />
            Payment
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_390px]"
        >
          <div className="space-y-6">
            {/* Contact Details */}
            <section className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blush">
                  <UserRound size={20} className="text-deep" />
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-deep">
                    Contact Information
                  </h2>
                  <p className="mt-1 text-xs text-ink/55">
                    Your details are filled automatically. You can edit them.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-deep">
                    Full Name *
                  </label>
                  <input
                    required
                    name="fullName"
                    value={address.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className={inputClass}
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-deep">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40"
                    />
                    <input
                      required
                      type="email"
                      name="email"
                      value={address.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className={`${inputClass} pl-10`}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-deep">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40"
                    />
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      name="phone"
                      value={address.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      className={`${inputClass} pl-10`}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Delivery Address */}
            <section className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blush">
                  <MapPin size={20} className="text-deep" />
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-deep">
                    Delivery Address
                  </h2>
                  <p className="mt-1 text-xs text-ink/55">
                    Choose where you want your order delivered.
                  </p>
                </div>
              </div>

              {savedAddresses.length > 0 && (
                <div className="mb-6 space-y-3">
                  <p className="text-sm font-semibold text-deep">
                    Your Saved Addresses
                  </p>

                  {savedAddresses.map((saved) => (
                    <div
                      key={saved.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectAddress(saved)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          handleSelectAddress(saved);
                        }
                      }}
                      className={`cursor-pointer rounded-2xl border-2 p-5 text-left transition ${
                        selectedAddressId === saved.id &&
                        addressChoice === "saved"
                          ? "border-rose bg-blush/20"
                          : "border-deep/10 hover:border-lilac"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <MapPin size={18} className="text-rose" />
                          <span className="text-sm font-bold text-deep">
                            {saved.fullName}
                          </span>

                          {saved.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose px-2.5 py-1 text-[10px] font-bold text-white">
                              <Star size={11} />
                              DEFAULT
                            </span>
                          )}
                        </div>

                        {selectedAddressId === saved.id &&
                          addressChoice === "saved" && (
                            <CheckCircle2
                              size={21}
                              className="shrink-0 text-rose"
                            />
                          )}
                      </div>

                      <div className="mt-3 pl-6">
                        <p className="text-xs leading-6 text-ink/65">
                          {saved.address}
                          <br />
                          {saved.city}, {saved.state} - {saved.pincode}
                        </p>

                        <p className="mt-2 text-xs text-ink/65">
                          Phone: {saved.phone}
                        </p>
                      </div>

                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => handleDeleteAddress(saved.id, e)}
                          disabled={isSubmitting}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleAddNewAddress}
                disabled={isSubmitting}
                className={`mb-5 flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                  addressChoice === "new"
                    ? "border-rose bg-blush/20"
                    : "border-dashed border-lilac hover:bg-beige/60"
                }`}
              >
                <PlusCircle size={21} className="text-rose" />
                <span className="flex-1 text-sm font-bold text-deep">
                  Add a New Delivery Address
                </span>
                {addressChoice === "new" && (
                  <Check size={19} className="text-rose" />
                )}
              </button>

              {addressChoice === "new" && (
                <div className="space-y-5 rounded-2xl bg-cream p-5">
                  <p className="text-sm font-semibold text-deep">
                    Enter New Delivery Address
                  </p>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-deep">
                      House / Street / Area *
                    </label>
                    <textarea
                      required
                      rows={3}
                      name="address"
                      value={address.address}
                      onChange={handleChange}
                      placeholder="House number, street name, area..."
                      className={`${inputClass} resize-none bg-white`}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-deep">
                        City *
                      </label>
                      <input
                        required
                        name="city"
                        value={address.city}
                        onChange={handleChange}
                        placeholder="Your city"
                        className={`${inputClass} bg-white`}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-deep">
                        State *
                      </label>
                      <input
                        required
                        name="state"
                        value={address.state}
                        onChange={handleChange}
                        placeholder="Your state"
                        className={`${inputClass} bg-white`}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-deep">
                        PIN Code *
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        maxLength={6}
                        name="pincode"
                        value={address.pincode}
                        onChange={handleChange}
                        placeholder="6-digit PIN code"
                        className={`${inputClass} bg-white`}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              )}

              {addressChoice === "saved" && (
                <p className="rounded-xl bg-blush/30 p-3 text-xs font-medium text-deep">
                  <CheckCircle2 size={14} className="mr-2 inline text-rose" />
                  Selected address will be used for this order.
                </p>
              )}
            </section>

            {/* Payment Method */}
            <section className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blush">
                  <CreditCard size={20} className="text-deep" />
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-deep">
                    Payment Method
                  </h2>
                  <p className="mt-1 text-xs text-ink/55">
                    Choose how you would like to pay.
                  </p>
                </div>
              </div>

              {/* Payment options */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  disabled={isSubmitting}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                    paymentMethod === "CARD"
                      ? "border-rose bg-blush/25"
                      : "border-deep/10 bg-cream hover:border-rose/50"
                  } disabled:opacity-50`}
                >
                  <CreditCard
                    size={24}
                    className={
                      paymentMethod === "CARD" ? "text-rose" : "text-deep"
                    }
                  />
                  <span className="flex-1 text-sm font-bold text-deep">
                    Card
                  </span>
                  {paymentMethod === "CARD" && (
                    <CheckCircle2 size={18} className="text-rose" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  disabled={isSubmitting}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                    paymentMethod === "UPI"
                      ? "border-rose bg-blush/25"
                      : "border-deep/10 bg-cream hover:border-rose/50"
                  } disabled:opacity-50`}
                >
                  <Smartphone
                    size={24}
                    className={
                      paymentMethod === "UPI" ? "text-rose" : "text-deep"
                    }
                  />
                  <span className="flex-1 text-sm font-bold text-deep">
                    UPI
                  </span>
                  {paymentMethod === "UPI" && (
                    <CheckCircle2 size={18} className="text-rose" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("NET_BANKING")}
                  disabled={isSubmitting}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                    paymentMethod === "NET_BANKING"
                      ? "border-rose bg-blush/25"
                      : "border-deep/10 bg-cream hover:border-rose/50"
                  } disabled:opacity-50`}
                >
                  <Landmark
                    size={24}
                    className={
                      paymentMethod === "NET_BANKING"
                        ? "text-rose"
                        : "text-deep"
                    }
                  />
                  <span className="flex-1 text-sm font-bold text-deep">
                    Net Banking
                  </span>
                  {paymentMethod === "NET_BANKING" && (
                    <CheckCircle2 size={18} className="text-rose" />
                  )}
                </button>
              </div>

              {/* Card demo details */}
              {paymentMethod === "CARD" && (
                <div className="mt-5 rounded-2xl border border-deep/10 bg-cream p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-deep">
                      Credit / Debit Card
                    </p>
                    <div className="flex items-center gap-2 text-[10px] font-semibold text-ink/50">
                      <LockKeyhole size={13} />
                      SECURE DEMO
                    </div>
                  </div>

                  <div className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#244b3b] via-[#315f4b] to-[#172f26] p-5 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-widest text-white/70">
                        ZENTROCART
                      </span>
                      <CreditCard size={27} />
                    </div>

                    <p className="mt-8 text-xl tracking-[0.25em]">
                      •••• •••• •••• 4242
                    </p>

                    <div className="mt-5 flex items-end justify-between">
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-white/55">
                          Card Holder
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          DEMO CUSTOMER
                        </p>
                      </div>
                      <span className="text-sm font-bold italic text-white/80">
                        DEMO
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-5 text-ink/60">
                    Demo card selected. No real card number, expiry date or
                    CVV is required. This checkout uses a simulated payment.
                  </p>
                </div>
              )}

              {/* UPI demo details */}
              {paymentMethod === "UPI" && (
                <div className="mt-5 rounded-2xl border border-deep/10 bg-cream p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blush">
                      <Smartphone size={21} className="text-deep" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-deep">
                        UPI Payment
                      </p>
                      <p className="text-xs text-ink/55">
                        Enter a demo UPI ID to continue.
                      </p>
                    </div>
                  </div>

                  <label className="mb-2 mt-5 block text-xs font-semibold text-deep">
                    Demo UPI ID
                  </label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example@upi"
                    className={`${inputClass} bg-white`}
                    disabled={isSubmitting}
                  />

                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-deep/10 bg-white p-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cream">
                      <Smartphone size={25} className="text-rose" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-deep">
                        UPI Demo Checkout
                      </p>
                      <p className="mt-1 text-[11px] text-ink/55">
                        No UPI app or real transfer is required.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Net banking demo details */}
              {paymentMethod === "NET_BANKING" && (
                <div className="mt-5 rounded-2xl border border-deep/10 bg-cream p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blush">
                      <Landmark size={21} className="text-deep" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-deep">
                        Net Banking
                      </p>
                      <p className="text-xs text-ink/55">
                        Select your bank for this demo transaction.
                      </p>
                    </div>
                  </div>

                  <label className="mb-2 mt-5 block text-xs font-semibold text-deep">
                    Select Bank
                  </label>

                  <div className="relative">
                    <Building2
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/45"
                    />
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      disabled={isSubmitting}
                      className={`${inputClass} appearance-none bg-white pl-11`}
                    >
                      {banks.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-ink/60">
                    Bank login credentials are not required. This is a
                    simulated net banking selection.
                  </p>
                </div>
              )}

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-green-700"
                />
                <div>
                  <p className="text-xs font-bold text-green-800">
                    Secure Demo Checkout
                  </p>
                  <p className="mt-1 text-xs leading-5 text-green-700">
                    This is a portfolio demo. No real payment is processed
                    and no money will be charged.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <aside className="lg:sticky lg:top-6">
            <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-7">
              <h2 className="text-xl font-semibold text-deep">
                Order Summary
              </h2>

              <p className="mt-2 text-xs text-ink/55">
                {totalItems} {totalItems === 1 ? "item" : "items"} in your order
              </p>

              <div className="mt-6 max-h-96 space-y-5 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 border-b border-beige pb-5 last:border-0"
                  >
                    <Link
                      to={`/products/${item.id}`}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-beige"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />

                      <span className="absolute -right-0.5 -top-0.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-rose px-1 text-[10px] font-bold text-white">
                        {item.qty}
                      </span>
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/products/${item.id}`}
                        className="line-clamp-2 text-sm font-semibold text-ink transition hover:text-rose"
                      >
                        {item.name}
                      </Link>

                      {item.color && (
                        <p className="mt-1 text-xs text-ink/55">
                          Colour: {item.color}
                        </p>
                      )}

                      {item.size && (
                        <p className="mt-1 text-xs text-ink/55">
                          Size: {item.size}
                        </p>
                      )}

                      <p className="mt-2 text-sm font-bold text-deep">
                        ₹{(item.price * item.qty).toLocaleString("en-IN")}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <Link
                          to={`/products/${item.id}`}
                          className="text-xs font-semibold text-deep underline underline-offset-2 hover:text-rose"
                        >
                          View Product
                        </Link>

                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => {
                            const updatedCart = cart.filter(
                              (product) => product.id !== item.id
                            );

                            setCart(updatedCart);

                            localStorage.setItem(
                              "bag",
                              JSON.stringify(updatedCart)
                            );

                            window.dispatchEvent(
                              new CustomEvent("bag-updated", {
                                detail: {
                                  count: updatedCart.reduce(
                                    (sum, product) => sum + product.qty,
                                    0
                                  ),
                                },
                              })
                            );
                          }}
                          className="text-xs font-semibold text-red-500 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="mt-6 border-t border-beige pt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-deep">
                  Coupon Code
                </p>

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    disabled={isSubmitting || applyingCoupon}
                    className="min-w-0 flex-1 rounded-full border border-deep/15 bg-cream px-4 py-2.5 text-xs uppercase text-ink outline-none transition focus:border-rose disabled:opacity-60"
                  />

                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      disabled={isSubmitting}
                      className="rounded-full border border-rose/30 bg-blush/30 px-4 py-2.5 text-xs font-bold text-deep transition hover:bg-rose hover:text-white disabled:opacity-60"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={isSubmitting || applyingCoupon}
                      className="rounded-full bg-deep px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose disabled:opacity-60"
                    >
                      {applyingCoupon ? "Applying..." : "Apply"}
                    </button>
                  )}
                </div>

                {couponMessage && (
                  <p
                    className={`mt-2 text-xs ${
                      couponError ? "text-red-600" : "text-green-700"
                    }`}
                  >
                    {couponMessage}
                  </p>
                )}
              </div>

              {/* Price Details */}
              <div className="mt-6 space-y-4 border-t border-beige pt-6">
                <div className="flex justify-between text-sm">
                  <span className="text-ink/60">Subtotal</span>
                  <span className="font-semibold text-ink">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-ink/60">
                      Coupon Discount ({appliedCoupon?.code})
                    </span>
                    <span className="font-semibold text-green-700">
                      -₹{discount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-sm">
                  <span className="text-ink/60">Shipping</span>
                  <span className="font-semibold text-rose">
                    {shipping === 0
                      ? "FREE"
                      : `₹${shipping.toLocaleString("en-IN")}`}
                  </span>
                </div>

                <div className="flex justify-between border-t border-beige pt-5">
                  <span className="font-semibold text-deep">
                    Total Amount
                  </span>
                  <span className="text-2xl font-bold text-deep">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {notice && (
                <div
                  className={`mt-5 rounded-xl border p-4 text-xs leading-5 ${
                    notice.toLowerCase().includes("failed") ||
                    notice.toLowerCase().includes("unable") ||
                    notice.toLowerCase().includes("error")
                      ? "border-red-200 bg-red-50 text-red-600"
                      : "border-rose/25 bg-blush/30 text-deep"
                  }`}
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || orderCreated}
                className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-rose px-6 py-4 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? "Processing Payment..."
                  : `Pay ₹${total.toLocaleString("en-IN")}`}

                {!isSubmitting && <LockKeyhole size={16} />}
              </button>

              <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-ink/50">
                <ShieldCheck size={15} className="text-rose" />
                Secure demo payment experience
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-deep/10 bg-white p-4">
              <Truck size={20} className="mt-0.5 shrink-0 text-rose" />
              <p className="text-xs leading-5 text-ink/60">
                Free shipping on orders above ₹999. Your order details will be
                confirmed after successful checkout.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
