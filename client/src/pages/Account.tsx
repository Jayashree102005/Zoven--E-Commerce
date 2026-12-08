
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Package,
  MapPin,
  LogOut,
  ShoppingBag,
  CalendarDays,
  RefreshCw,
  Mail,
  Phone,
  ChevronRight,
  ArrowRight,
  Pencil,
  Save,
  X,
  CheckCircle,
  Trash2,
  Star,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type Customer = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Address = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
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

type OrderItem = {
  productId: string;
  productName: string;
  productImage: string | null;
  selectedColor: string | null;
  quantity: number;
  unitPrice: string | number;
  lineTotal: string | number;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: string | number;
  shippingFee: string | number;
  discount: string | number;
  total: string | number;
  shippingAddress: Address;
  contactPhone: string;
  createdAt: string;
  items: OrderItem[];
};

type CustomerReview = {
  id?: string;
  productId?: string;
  rating: number;
  review: string;
};

type Tab = "overview" | "orders" | "profile" | "address";

const emptyAddress: AddressForm = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

const formatPrice = (price: number | string) =>
  `₹${Number(price).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const getStatusStyle = (status: string) => {
  switch (status?.toUpperCase()) {
    case "DELIVERED":
      return "bg-green-100 text-green-800";
    case "SHIPPED":
      return "bg-blue-100 text-blue-800";
    case "CANCELLED":
      return "bg-red-100 text-red-700";
    case "PROCESSING":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const OrderStatusTracker = ({ status }: { status: string }) => {
  const steps = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"];
  const currentStatus = status?.toUpperCase();
  const currentIndex = steps.indexOf(currentStatus);

  if (currentStatus === "CANCELLED") {
    return (
      <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4">
        <p className="text-sm font-bold text-red-700">
          Order Cancelled
        </p>
        <p className="mt-1 text-xs text-red-600">
          This order has been cancelled.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl border border-deep/10 bg-white p-4 sm:p-5">
      <h4 className="mb-5 text-sm font-bold text-deep">
        Order Tracking
      </h4>

      <div className="flex items-start">
        {steps.map((step, index) => {
          const completed = currentIndex >= index;
          const active = currentIndex === index;

          return (
            <div
              key={step}
              className="relative flex flex-1 flex-col items-center"
            >
              {index !== steps.length - 1 && (
                <div
                  className={`absolute left-1/2 top-3 h-1 w-full ${
                    currentIndex > index
                      ? "bg-green-500"
                      : "bg-gray-200"
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  completed
                    ? "bg-green-500 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {completed ? "✓" : index + 1}
              </div>

              <p
                className={`mt-3 text-center text-[9px] font-bold sm:text-xs ${
                  active
                    ? "text-green-700"
                    : completed
                      ? "text-deep"
                      : "text-ink/40"
                }`}
              >
                {step.charAt(0) + step.slice(1).toLowerCase()}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Account = () => {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [error, setError] = useState("");

  // Address states
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [addressForm, setAddressForm] =
    useState<AddressForm>(emptyAddress);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressActionLoading, setAddressActionLoading] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(
    null
  );
  const [addressMessage, setAddressMessage] = useState("");
  const [addressError, setAddressError] = useState("");

  // Product review states
  const [reviewStates, setReviewStates] = useState<
    Record<string, CustomerReview | null>
  >({});

  const [reviewLoading, setReviewLoading] = useState(false);
  const [selectedReviewProduct, setSelectedReviewProduct] =
    useState<OrderItem | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState("");

  // Customer authentication
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!token || !storedUser) {
      navigate("/login", {
        replace: true,
        state: { from: "/account" },
      });
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser) as Customer;

      if (parsedUser.role !== "CUSTOMER") {
        navigate("/", { replace: true });
        return;
      }

      setCustomer(parsedUser);
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Fetch customer orders
  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", { state: { from: "/account" } });
        return;
      }

      const response = await fetch(`${API_URL}/orders/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch saved addresses
  const fetchSavedAddress = async () => {
    try {
      setAddressLoading(true);
      setAddressError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", { state: { from: "/account" } });
        return;
      }

      const response = await fetch(`${API_URL}/addresses/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load addresses.");
      }

      setSavedAddresses(data.addresses || []);
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to load saved addresses."
      );
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    if (customer) {
      fetchOrders();
      fetchSavedAddress();
    }
  }, [customer]);

  // Fetch existing reviews for delivered products
  useEffect(() => {
    const deliveredProductIds = Array.from(
      new Set(
        orders
          .filter(
            (order) => order.status?.toUpperCase() === "DELIVERED"
          )
          .flatMap((order) =>
            (order.items || []).map((item) => item.productId)
          )
          .filter(Boolean)
      )
    );

    if (deliveredProductIds.length === 0) {
      setReviewLoading(false);
      return;
    }

    let cancelled = false;

    const fetchReviews = async () => {
      setReviewLoading(true);

      const token = localStorage.getItem("token");

      if (!token) {
        setReviewLoading(false);
        return;
      }

      try {
        const results = await Promise.all(
          deliveredProductIds.map(async (productId) => {
            try {
              const response = await fetch(
                `${API_URL}/reviews/${encodeURIComponent(productId)}/my`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              const data = await response.json();

              if (!response.ok) {
                throw new Error(
                  data.message || "Unable to fetch review."
                );
              }

              return {
                productId,
                review: data.review || null,
              };
            } catch {
              return {
                productId,
                review: null,
              };
            }
          })
        );

        if (!cancelled) {
          setReviewStates((previous) => {
            const updated = { ...previous };

            results.forEach(({ productId, review }) => {
              updated[productId] = review;
            });

            return updated;
          });
        }
      } finally {
        if (!cancelled) {
          setReviewLoading(false);
        }
      }
    };

    fetchReviews();

    return () => {
      cancelled = true;
    };
  }, [orders]);

  // Open review form
  const handleOpenReview = (item: OrderItem) => {
    const existingReview = reviewStates[item.productId];

    setSelectedReviewProduct(item);
    setReviewRating(existingReview?.rating || 5);
    setReviewText(existingReview?.review || "");
    setReviewError("");
  };

  // Submit or update review
  const handleSubmitReview = async () => {
    if (!selectedReviewProduct) return;

    if (!reviewText.trim()) {
      setReviewError("Please write your product review.");
      return;
    }

    if (reviewText.trim().length > 2000) {
      setReviewError("Review cannot exceed 2000 characters.");
      return;
    }

    try {
      setReviewSaving(true);
      setReviewError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", {
          state: { from: "/account" },
        });
        return;
      }

      const response = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: selectedReviewProduct.productId,
          rating: reviewRating,
          review: reviewText.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setReviewStates((previous) => ({
        ...previous,
        [selectedReviewProduct.productId]: data.review,
      }));

      setSelectedReviewProduct(null);
      setReviewText("");
      setReviewRating(5);
      setReviewError("");
    } catch (err) {
      setReviewError(
        err instanceof Error
          ? err.message
          : "Unable to submit your review."
      );
    } finally {
      setReviewSaving(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth-changed"));
    navigate("/", { replace: true });
  };

  // Address form changes
  const handleAddressChange = (
    field: keyof AddressForm,
    value: string
  ) => {
    setAddressForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Open add/edit address form
  const handleEditAddress = (address?: Address) => {
    setAddressForm(
      address
        ? {
            fullName: address.fullName,
            email: address.email,
            phone: address.phone,
            address: address.address,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
          }
        : {
            ...emptyAddress,
            fullName: customer?.name || "",
            email: customer?.email || "",
          }
    );

    setEditingAddressId(address?.id || null);
    setAddressMessage("");
    setAddressError("");
    setEditingAddress(true);
  };

  // Cancel address form
  const handleCancelAddress = () => {
    setAddressForm(emptyAddress);
    setEditingAddressId(null);
    setEditingAddress(false);
    setAddressMessage("");
    setAddressError("");
  };

  // Add or update address
  const handleSaveAddress = async () => {
    const requiredFields: (keyof AddressForm)[] = [
      "fullName",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    if (requiredFields.some((field) => !addressForm[field].trim())) {
      setAddressError("Please fill in all address fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addressForm.email)) {
      setAddressError("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9]{6}$/.test(addressForm.pincode)) {
      setAddressError("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (!/^[0-9+\-\s]{10,15}$/.test(addressForm.phone)) {
      setAddressError("Please enter a valid phone number.");
      return;
    }

    try {
      setAddressSaving(true);
      setAddressError("");
      setAddressMessage("");

      const token = localStorage.getItem("token");
      const isEditing = Boolean(editingAddressId);

      const response = await fetch(
        isEditing
          ? `${API_URL}/addresses/${editingAddressId}`
          : `${API_URL}/addresses`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(addressForm),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save address.");
      }

      await fetchSavedAddress();

      setEditingAddress(false);
      setEditingAddressId(null);
      setAddressForm(emptyAddress);

      setAddressMessage(
        isEditing
          ? "Address updated successfully."
          : "New delivery address added successfully."
      );
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to save delivery address."
      );
    } finally {
      setAddressSaving(false);
    }
  };

  // Set default address
  const handleSetDefaultAddress = async (id: string) => {
    try {
      setAddressActionLoading(true);
      setAddressError("");
      setAddressMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/addresses/${id}/default`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update default address.");
      }

      await fetchSavedAddress();
      setAddressMessage("Default address updated successfully.");
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to update default address."
      );
    } finally {
      setAddressActionLoading(false);
    }
  };

  // Delete address
  const handleDeleteAddress = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setAddressActionLoading(true);
      setAddressError("");
      setAddressMessage("");

      const token = localStorage.getItem("token");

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

      await fetchSavedAddress();
      setAddressMessage("Address deleted successfully.");
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    } finally {
      setAddressActionLoading(false);
    }
  };

  const totalSpent = orders.reduce(
    (sum, order) => sum + Number(order.total),
    0
  );

  const menuItems: {
    id: Tab;
    label: string;
    icon: typeof UserRound;
  }[] = [
    { id: "overview", label: "Overview", icon: UserRound },
    { id: "orders", label: "My Orders", icon: Package },
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "address", label: "Delivery Address", icon: MapPin },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-cream">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-lilac border-t-rose" />
      </div>
    );
  }

  if (!customer) return null;

  return (
    <main className="min-h-screen bg-cream px-4 py-10 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-rose">
            Zoven / My Account
          </p>

          <h1 className="mt-3 text-3xl font-semibold text-deep sm:text-5xl">
            My Account
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Manage your profile, purchases and delivery information.
          </p>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* SIDEBAR */}
          <aside className="h-fit overflow-hidden rounded-3xl border border-deep/10 bg-white shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
            <div className="bg-deep p-6 text-white">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full bg-rose text-2xl font-semibold text-white"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {customer.name?.charAt(0).toUpperCase()}
              </div>

              <h2 className="mt-4 text-xl font-semibold">
                {customer.name}
              </h2>

              <p className="mt-1 break-all text-xs text-white/75">
                {customer.email}
              </p>

              <span className="mt-4 inline-block rounded-full bg-blush/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blush">
                Customer Account
              </span>
            </div>

            <nav className="space-y-1 p-3">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const selected = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-semibold transition ${
                      selected
                        ? "bg-blush/45 text-deep"
                        : "text-ink/65 hover:bg-beige hover:text-deep"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        size={18}
                        className={selected ? "text-rose" : ""}
                      />
                      {item.label}
                    </span>

                    <ChevronRight
                      size={16}
                      className={
                        selected ? "text-rose opacity-100" : "opacity-0"
                      }
                    />
                  </button>
                );
              })}

              <div className="my-2 border-t border-beige" />

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={18} />
                Logout
              </button>
            </nav>
          </aside>

          <section className="min-w-0">
            {/* OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                  <p className="font-script text-4xl text-rose">
                    Welcome back
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold text-deep sm:text-4xl">
                    Hello, {customer.name}!
                  </h2>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-ink/65">
                    Welcome to your personal shopping space. Keep track of
                    your orders and manage your account details here.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lilac/35">
                      <Package className="text-deep" size={21} />
                    </div>

                    <p className="mt-5 text-sm text-ink/60">Total Orders</p>

                    <h3 className="mt-1 text-3xl font-semibold text-deep">
                      {orders.length}
                    </h3>
                  </div>

                  <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blush">
                      <ShoppingBag className="text-rose" size={21} />
                    </div>

                    <p className="mt-5 text-sm text-ink/60">
                      Total Order Value
                    </p>

                    <h3 className="mt-1 text-3xl font-semibold text-deep">
                      {formatPrice(totalSpent)}
                    </h3>
                  </div>
                </div>

                <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-semibold text-deep">
                        Recent Orders
                      </h3>
                      <p className="mt-1 text-xs text-ink/55">
                        Your latest purchases
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveTab("orders")}
                      className="flex shrink-0 items-center gap-1 text-xs font-bold text-rose hover:underline"
                    >
                      View All <ArrowRight size={14} />
                    </button>
                  </div>

                  {ordersLoading ? (
                    <p className="py-10 text-center text-sm text-ink/55">
                      Loading orders...
                    </p>
                  ) : orders.length === 0 ? (
                    <div className="py-10 text-center">
                      <ShoppingBag
                        size={32}
                        className="mx-auto text-lilac"
                      />
                      <p className="mt-3 text-sm text-ink/60">
                        You haven't placed any orders yet.
                      </p>
                      <button
                        onClick={() => navigate("/products")}
                        className="mt-4 rounded-full bg-rose px-6 py-3 text-xs font-bold text-white transition hover:bg-deep"
                      >
                        Explore Products
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {orders.slice(0, 3).map((order) => (
                        <div
                          key={order.id}
                          className="flex flex-wrap items-center justify-between gap-3 border-t border-beige pt-4"
                        >
                          <div>
                            <p className="text-sm font-bold text-deep">
                              {order.orderNumber}
                            </p>
                            <p className="mt-1 text-xs text-ink/55">
                              {formatDate(order.createdAt)}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-sm font-bold text-ink">
                              {formatPrice(order.total)}
                            </p>
                            <span
                              className={`mt-1 inline-block rounded-full px-3 py-1 text-[10px] font-bold ${getStatusStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MY ORDERS */}
            {activeTab === "orders" && (
              <div className="rounded-3xl border border-deep/10 bg-white p-5 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-semibold text-deep">
                      My Orders
                    </h2>
                    <p className="mt-1 text-sm text-ink/60">
                      View your complete purchase history.
                    </p>
                  </div>

                  <button
                    onClick={fetchOrders}
                    disabled={ordersLoading}
                    className="flex items-center gap-2 rounded-full border border-deep/15 px-4 py-2 text-xs font-bold text-deep transition hover:bg-beige disabled:opacity-50"
                  >
                    <RefreshCw size={14} />
                    Refresh
                  </button>
                </div>

                {error && (
                  <div className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600">
                    {error}
                  </div>
                )}

                {ordersLoading ? (
                  <div className="py-16 text-center text-sm text-ink/60">
                    Loading your orders...
                  </div>
                ) : orders.length === 0 ? (
                  <div className="py-16 text-center">
                    <Package
                      size={38}
                      className="mx-auto text-lilac"
                    />
                    <h3 className="mt-4 text-xl font-semibold text-deep">
                      No Orders Yet
                    </h3>
                    <p className="mt-2 text-sm text-ink/60">
                      Your purchases will appear here.
                    </p>
                    <button
                      onClick={() => navigate("/products")}
                      className="mt-6 rounded-full bg-rose px-7 py-3 text-sm font-bold text-white transition hover:bg-deep"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="mt-7 space-y-6">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-2xl border border-deep/10"
                      >
                        {/* ORDER HEADER */}
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-cream p-4 sm:p-5">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-ink/55">
                              Order Number
                            </p>

                            <p className="mt-1 break-all text-sm font-bold text-deep">
                              {order.orderNumber}
                            </p>

                            <p className="mt-2 flex items-center gap-2 text-xs text-ink/55">
                              <CalendarDays size={13} />
                              {formatDate(order.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${getStatusStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                                order.paymentStatus?.toUpperCase() === "PAID"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              Payment: {order.paymentStatus}
                            </span>
                          </div>
                        </div>

                        {/* ORDER STATUS TRACKER */}
                        <div className="px-4 sm:px-5">
                          <OrderStatusTracker status={order.status} />
                        </div>

                        {/* ORDER CONTENT */}
                        <div className="grid grid-cols-1 gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
                          {/* PRODUCTS */}
                          <div className="min-w-0 space-y-4">
                            {order.items?.map((item, index) => (
                              <div
                                key={`${order.id}-${item.productId}-${index}`}
                                className="flex min-w-0 items-center gap-3 sm:gap-4"
                              >
                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-beige sm:h-20 sm:w-20">
                                  {item.productImage ? (
                                    <img
                                      src={item.productImage}
                                      alt={item.productName}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center">
                                      <Package
                                        size={22}
                                        className="text-lilac"
                                      />
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-sm font-semibold text-ink">
                                    {item.productName}
                                  </p>

                                  <p className="mt-1 text-xs text-ink/55">
                                    Quantity: {item.quantity}
                                    {item.selectedColor &&
                                      ` · Color: ${item.selectedColor}`}
                                  </p>

                                  <p className="mt-1 text-sm font-bold text-deep">
                                    {formatPrice(item.lineTotal)}
                                  </p>

                                  {/* GIVE REVIEW - ONLY DELIVERED ORDERS */}
                                  {order.status?.toUpperCase() ===
                                    "DELIVERED" && (
                                    <div className="mt-3">
                                      {reviewLoading &&
                                      reviewStates[item.productId] ===
                                        undefined ? (
                                        <p className="text-xs text-ink/50">
                                          Checking review...
                                        </p>
                                      ) : (
                                        <button
                                          onClick={() =>
                                            handleOpenReview(item)
                                          }
                                          className="inline-flex items-center gap-2 rounded-full bg-blush/50 px-4 py-2 text-xs font-bold text-deep transition hover:bg-rose hover:text-white"
                                        >
                                          <Star
                                            size={14}
                                            className={
                                              reviewStates[item.productId]
                                                ? "fill-current"
                                                : ""
                                            }
                                          />
                                          {reviewStates[item.productId]
                                            ? "Edit Review"
                                            : "Give Review"}
                                        </button>
                                      )}

                                      {reviewStates[item.productId] && (
                                        <p className="mt-2 text-xs font-medium text-green-700">
                                          ✓ Reviewed ·{" "}
                                          {
                                            reviewStates[item.productId]
                                              ?.rating
                                          }
                                          /5 stars
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* PRICE SUMMARY */}
                          <div className="h-fit rounded-2xl border border-deep/10 bg-cream p-4 sm:p-5">
                            <h4 className="mb-4 text-base font-semibold text-deep">
                              Order Summary
                            </h4>

                            <div className="space-y-3 text-sm">
                              <div className="flex items-center justify-between gap-3 text-ink/60">
                                <span>Subtotal</span>
                                <span className="font-medium text-ink">
                                  {formatPrice(order.subtotal)}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-3 text-ink/60">
                                <span>Shipping</span>
                                <span className="font-medium text-ink">
                                  {Number(order.shippingFee) === 0
                                    ? "Free"
                                    : formatPrice(order.shippingFee)}
                                </span>
                              </div>

                              {Number(order.discount) > 0 && (
                                <div className="flex items-center justify-between gap-3 text-rose">
                                  <span>Discount</span>
                                  <span className="font-medium">
                                    -{formatPrice(order.discount)}
                                  </span>
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-3 border-t border-deep/10 pt-4 font-bold text-deep">
                                <span>Total</span>
                                <span className="text-base">
                                  {formatPrice(order.total)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* DELIVERY ADDRESS */}
                          {order.shippingAddress && (
                            <div className="min-w-0 rounded-2xl bg-cream p-4 sm:p-5 lg:col-span-2">
                              <p className="mb-3 flex items-center gap-2 text-xs font-bold text-deep">
                                <MapPin size={15} className="text-rose" />
                                Delivery Address
                              </p>

                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-ink">
                                    {order.shippingAddress.fullName}
                                  </p>

                                  <p className="mt-1 break-words text-xs leading-5 text-ink/60">
                                    {order.shippingAddress.address},{" "}
                                    {order.shippingAddress.city},{" "}
                                    {order.shippingAddress.state} -{" "}
                                    {order.shippingAddress.pincode}
                                  </p>
                                </div>

                                <div className="flex flex-col gap-2 sm:items-end">
                                  <p className="flex items-center gap-2 text-xs text-ink/60">
                                    <Phone size={13} />
                                    {order.contactPhone ||
                                      order.shippingAddress.phone}
                                  </p>

                                  {order.shippingAddress.email && (
                                    <p className="flex max-w-full items-center gap-2 break-all text-xs text-ink/60">
                                      <Mail size={13} />
                                      {order.shippingAddress.email}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* PAYMENT METHOD */}
                          <p className="text-[10px] text-ink/45 lg:col-span-2">
                            Payment Method: {order.paymentMethod}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROFILE */}
            {activeTab === "profile" && (
              <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                <h2 className="text-2xl font-semibold text-deep">
                  My Profile
                </h2>

                <p className="mt-2 text-sm text-ink/60">
                  Your registered account information.
                </p>

                <div className="mt-8 space-y-5">
                  <div className="flex items-center gap-4 rounded-2xl bg-cream p-4">
                    <UserRound className="text-rose" size={20} />
                    <div className="min-w-0">
                      <p className="text-xs text-ink/55">Full Name</p>
                      <p className="mt-1 break-words text-sm font-semibold text-ink">
                        {customer.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl bg-cream p-4">
                    <Mail className="text-rose" size={20} />
                    <div className="min-w-0">
                      <p className="text-xs text-ink/55">Email Address</p>
                      <p className="mt-1 break-all text-sm font-semibold text-ink">
                        {customer.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl bg-cream p-4">
                    <UserRound className="text-rose" size={20} />
                    <div>
                      <p className="text-xs text-ink/55">Account Type</p>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        Customer
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-6 text-xs leading-5 text-ink/45">
                  Profile editing is not enabled yet. Your registered details
                  are displayed here.
                </p>
              </div>
            )}

            {/* DELIVERY ADDRESSES */}
            {activeTab === "address" && (
              <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-[0_1px_3px_rgba(31,37,89,0.08)] sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-deep">
                      Delivery Addresses
                    </h2>
                    <p className="mt-2 text-sm text-ink/60">
                      Manage multiple delivery addresses for your orders.
                    </p>
                  </div>

                  {!editingAddress && (
                    <button
                      onClick={() => handleEditAddress()}
                      className="flex items-center gap-2 rounded-full bg-rose px-5 py-3 text-xs font-bold text-white transition hover:bg-deep"
                    >
                      <MapPin size={15} />
                      Add New Address
                    </button>
                  )}
                </div>

                {addressMessage && (
                  <div className="mt-5 flex items-center gap-2 rounded-2xl bg-blush/40 p-4 text-sm font-medium text-deep">
                    <CheckCircle size={18} className="text-rose" />
                    {addressMessage}
                  </div>
                )}

                {addressError && (
                  <div className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600">
                    {addressError}
                  </div>
                )}

                {addressLoading ? (
                  <div className="py-16 text-center text-sm text-ink/60">
                    Loading saved addresses...
                  </div>
                ) : editingAddress ? (
                  <div className="mt-7 rounded-2xl border border-deep/10 bg-cream p-5 sm:p-6">
                    <h3 className="mb-5 text-xl font-semibold text-deep">
                      {editingAddressId
                        ? "Edit Delivery Address"
                        : "Add New Delivery Address"}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {(
                        [
                          ["fullName", "Full Name", "Enter your full name"],
                          ["email", "Email Address", "Enter your email"],
                          ["phone", "Phone Number", "Enter your phone number"],
                          [
                            "address",
                            "House / Street Address",
                            "Enter house number, street, area",
                          ],
                          ["city", "City", "Enter your city"],
                          ["state", "State", "Enter your state"],
                          ["pincode", "PIN Code", "6-digit PIN code"],
                        ] as const
                      ).map(([field, label, placeholder]) => (
                        <div
                          key={field}
                          className={
                            field === "address" ? "sm:col-span-2" : ""
                          }
                        >
                          <label className="mb-2 block text-xs font-bold text-deep">
                            {label}
                          </label>

                          <input
                            type={field === "email" ? "email" : "text"}
                            value={addressForm[field]}
                            onChange={(e) =>
                              handleAddressChange(field, e.target.value)
                            }
                            placeholder={placeholder}
                            maxLength={field === "pincode" ? 6 : undefined}
                            className="w-full rounded-xl border border-deep/15 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-rose focus:ring-2 focus:ring-blush/60"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={handleSaveAddress}
                        disabled={addressSaving}
                        className="flex items-center gap-2 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Save size={16} />
                        {addressSaving ? "Saving..." : "Save Address"}
                      </button>

                      <button
                        onClick={handleCancelAddress}
                        disabled={addressSaving}
                        className="flex items-center gap-2 rounded-full border border-deep/15 bg-white px-6 py-3 text-sm font-bold text-ink/70 transition hover:bg-beige disabled:opacity-60"
                      >
                        <X size={16} />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : savedAddresses.length === 0 ? (
                  <div className="py-16 text-center">
                    <MapPin
                      size={38}
                      className="mx-auto text-lilac"
                    />

                    <h3 className="mt-4 text-xl font-semibold text-deep">
                      No Saved Addresses
                    </h3>

                    <p className="mt-2 text-sm text-ink/60">
                      Add your first delivery address to make checkout easier.
                    </p>

                    <button
                      onClick={() => handleEditAddress()}
                      className="mt-5 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white transition hover:bg-deep"
                    >
                      Add Delivery Address
                    </button>
                  </div>
                ) : (
                  <div className="mt-7 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-ink/65">
                        {savedAddresses.length} Saved{" "}
                        {savedAddresses.length === 1
                          ? "Address"
                          : "Addresses"}
                      </p>

                      <button
                        onClick={fetchSavedAddress}
                        disabled={addressLoading}
                        className="flex items-center gap-2 text-xs font-bold text-rose hover:underline"
                      >
                        <RefreshCw size={14} />
                        Refresh
                      </button>
                    </div>

                    {savedAddresses.map((address) => (
                      <div
                        key={address.id}
                        className={`rounded-2xl border p-5 sm:p-6 ${
                          address.isDefault
                            ? "border-rose/40 bg-blush/20"
                            : "border-deep/10 bg-cream"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <MapPin size={18} className="text-rose" />

                            <span className="text-sm font-bold text-deep">
                              Delivery Address
                            </span>

                            {address.isDefault && (
                              <span className="flex items-center gap-1 rounded-full bg-rose px-3 py-1 text-[10px] font-bold text-white">
                                <Star size={11} />
                                DEFAULT
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => handleEditAddress(address)}
                              disabled={addressActionLoading}
                              className="flex items-center gap-1 rounded-full border border-deep/15 bg-white px-3 py-2 text-xs font-bold text-deep transition hover:bg-beige"
                            >
                              <Pencil size={13} />
                              Edit
                            </button>

                            <button
                              onClick={() => handleDeleteAddress(address.id)}
                              disabled={addressActionLoading}
                              className="flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className="mt-5 text-base font-bold text-ink">
                          {address.fullName}
                        </p>

                        <p className="mt-2 text-sm leading-6 text-ink/65">
                          {address.address}
                          <br />
                          {address.city}, {address.state}
                          <br />
                          PIN Code: {address.pincode}
                        </p>

                        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
                          <p className="flex items-center gap-2 text-sm text-ink/65">
                            <Phone size={15} />
                            {address.phone}
                          </p>

                          <p className="flex items-center gap-2 break-all text-sm text-ink/65">
                            <Mail size={15} />
                            {address.email}
                          </p>
                        </div>

                        {!address.isDefault && (
                          <div className="mt-5 border-t border-deep/10 pt-4">
                            <button
                              onClick={() =>
                                handleSetDefaultAddress(address.id)
                              }
                              disabled={addressActionLoading}
                              className="text-xs font-bold text-rose hover:underline disabled:opacity-50"
                            >
                              Set as Default Address
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* PRODUCT REVIEW MODAL */}
      {selectedReviewProduct && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !reviewSaving) {
              setSelectedReviewProduct(null);
              setReviewError("");
            }
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose">
                  Product Review
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-deep">
                  {reviewStates[selectedReviewProduct.productId]
                    ? "Edit Your Review"
                    : "Write a Review"}
                </h3>

                <p className="mt-2 text-sm text-ink/60">
                  {selectedReviewProduct.productName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedReviewProduct(null);
                  setReviewError("");
                }}
                disabled={reviewSaving}
                className="rounded-full bg-beige p-2 text-ink transition hover:bg-blush disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* STAR RATING */}
            <div className="mt-7">
              <p className="text-sm font-bold text-deep">
                Your Rating
              </p>

              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    disabled={reviewSaving}
                    aria-label={`Rate ${star} out of 5`}
                    className="transition hover:scale-110 disabled:opacity-50"
                  >
                    <Star
                      size={32}
                      className={
                        star <= reviewRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }
                    />
                  </button>
                ))}
              </div>

              <p className="mt-2 text-xs text-ink/55">
                {reviewRating} out of 5 stars
              </p>
            </div>

            {/* REVIEW TEXT */}
            <div className="mt-6">
              <label className="mb-2 block text-sm font-bold text-deep">
                Your Review
              </label>

              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with this product..."
                rows={5}
                maxLength={2000}
                disabled={reviewSaving}
                className="w-full resize-none rounded-2xl border border-deep/15 bg-cream p-4 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-rose focus:ring-2 focus:ring-blush/50 disabled:opacity-60"
              />

              <p className="mt-1 text-right text-xs text-ink/45">
                {reviewText.length}/2000
              </p>
            </div>

            {reviewError && (
              <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {reviewError}
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setSelectedReviewProduct(null);
                  setReviewError("");
                }}
                disabled={reviewSaving}
                className="flex-1 rounded-full border border-deep/15 px-5 py-3 text-sm font-bold text-deep transition hover:bg-beige disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={reviewSaving}
                className="flex-1 rounded-full bg-rose px-5 py-3 text-sm font-bold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reviewSaving
                  ? "Submitting..."
                  : reviewStates[selectedReviewProduct.productId]
                    ? "Update Review"
                    : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Account;
