
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Mail,
  RefreshCw,
  Search,
  Users,
  X,
  Loader2,
  ShoppingBag,
  IndianRupee,
  Package,
  CreditCard,
  Clock,
} from "lucide-react";

type Customer = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
};

type OrderItem = {
  productId: number;
  productName: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  selectedColor?: string;
  selectedSize?: string;
};

type CustomerOrder = {
  id: number | string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
  transactionReference?: string;
  paymentDate?: string;
};

type AdminCustomersProps = {
  orders: CustomerOrder[];
  ordersLoading: boolean;
  ordersError: string;
  fetchOrders: () => Promise<void>;
};

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

export default function AdminCustomers({
  orders,
  ordersLoading,
  ordersError,
  fetchOrders,
}: AdminCustomersProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);
  const [registrationMonth, setRegistrationMonth] = useState("ALL");

  // FETCH CUSTOMERS
  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("admin-token");

      if (!token) {
        setError("Admin session not found. Please log in again.");
        return;
      }

      const response = await fetch(`${API_URL}/admin/customers`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch customers.");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while fetching customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // REFRESH CUSTOMERS AND ORDERS
  const handleRefresh = async () => {
    await Promise.all([fetchCustomers(), fetchOrders()]);
  };

  // MONTH OPTIONS
  // MONTH OPTIONS - ALWAYS SHOW ALL 12 MONTHS
  const monthOptions = useMemo(() => {
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const years = Array.from(
      new Set([
        new Date().getFullYear(),
        ...customers
          .map((customer) => {
            const date = new Date(customer.createdAt);

            return Number.isNaN(date.getTime())
              ? null
              : date.getFullYear();
          })
          .filter((year): year is number => year !== null),
      ])
    ).sort((a, b) => b - a);

    return years.flatMap((year) =>
      monthNames.map((month, index) => ({
        value: `${year}-${String(index + 1).padStart(2, "0")}`,
        label: `${month} ${year}`,
      }))
    );
  }, [customers]);

  // CUSTOMER ORDER HELPERS
  const getCustomerOrders = (customerId: string) => {
    return orders
      .filter(
        (order) => String(order.userId) === String(customerId)
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  };

  const isPaymentSuccessful = (status: string) => {
    const normalized = String(status || "").toUpperCase();

    return ["PAID", "SUCCESS", "COMPLETED", "CAPTURED"].includes(
      normalized
    );
  };

  const getTotalSpent = (customerId: string) => {
    return getCustomerOrders(customerId)
      .filter((order) => isPaymentSuccessful(order.paymentStatus))
      .reduce(
        (total, order) => total + (Number(order.total) || 0),
        0
      );
  };

  // FILTER CUSTOMERS
  const filteredCustomers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !keyword ||
        [
          customer.name,
          customer.email,
          customer.id,
        ].some((value) =>
          String(value || "").toLowerCase().includes(keyword)
        );

      const date = new Date(customer.createdAt);

      const customerMonth = Number.isNaN(date.getTime())
        ? ""
        : `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;

      const matchesMonth =
        registrationMonth === "ALL" ||
        customerMonth === registrationMonth;

      return matchesSearch && matchesMonth;
    });
  }, [customers, search, registrationMonth]);

  // FORMAT HELPERS
  const formatDate = (date: string) => {
    if (!date || Number.isNaN(new Date(date).getTime())) {
      return "Not available";
    }

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string) => {
    if (!date || Number.isNaN(new Date(date).getTime())) {
      return "Not available";
    }

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  };

  const getStatusClass = (status: string) => {
    const value = String(status || "").toUpperCase();

    if (["DELIVERED", "PAID", "SUCCESS", "COMPLETED", "CAPTURED"].includes(value)) {
      return "bg-green-100 text-green-700";
    }

    if (["CANCELLED", "FAILED", "REJECTED"].includes(value)) {
      return "bg-red-100 text-red-700";
    }

    if (["SHIPPED", "PROCESSING"].includes(value)) {
      return "bg-blue-100 text-blue-700";
    }

    return "bg-amber-100 text-amber-700";
  };

  const selectedCustomerOrders = selectedCustomer
    ? getCustomerOrders(selectedCustomer.id)
    : [];

  const selectedCustomerSpent = selectedCustomer
    ? getTotalSpent(selectedCustomer.id)
    : 0;

  const selectedCustomerOrderCount = selectedCustomerOrders.length;

  const monthlyRegistrationCount =
    registrationMonth === "ALL"
      ? customers.length
      : customers.filter((customer) => {
        const date = new Date(customer.createdAt);

        if (Number.isNaN(date.getTime())) return false;

        const key = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;

        return key === registrationMonth;
      }).length;

  return (
    <div className="space-y-7">
      {/* PAGE HEADING */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose">
            Store Management
          </p>

          <h2 className="mt-2 font-serif text-3xl font-bold text-deep">
            Customers
          </h2>

          <p className="mt-2 text-sm text-ink/55">
            Manage registered customers, spending activity and complete order history.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading || ordersLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-beige bg-white px-5 py-3 text-sm font-semibold text-deep transition hover:bg-beige disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={
              loading || ordersLoading ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-beige bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink/55">
                Total Registered Customers
              </p>
              <p className="mt-2 text-3xl font-bold text-deep">
                {customers.length}
              </p>
            </div>

            <div className="rounded-xl bg-beige p-3 text-deep">
              <Users size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-beige bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink/55">
                Registered in Selected Month
              </p>
              <p className="mt-2 text-3xl font-bold text-deep">
                {monthlyRegistrationCount}
              </p>
            </div>

            <div className="rounded-xl bg-blush p-3 text-deep">
              <CalendarDays size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-beige bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink/55">
                Customers Displayed
              </p>
              <p className="mt-2 text-3xl font-bold text-deep">
                {filteredCustomers.length}
              </p>
            </div>

            <div className="rounded-xl bg-lilac/40 p-3 text-deep">
              <ShoppingBag size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="grid gap-4 md:grid-cols-[1fr_240px]">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email or ID..."
            className="w-full rounded-xl border border-beige bg-white py-3.5 pl-12 pr-4 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-rose"
          />
        </div>

        <select
          value={registrationMonth}
          onChange={(e) => setRegistrationMonth(e.target.value)}
          className="w-full rounded-xl border border-beige bg-white px-4 py-3.5 text-sm font-medium text-deep outline-none transition focus:border-rose"
        >
          <option value="ALL">All Registration Months</option>
          {monthOptions.map((month) => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </select>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">
              Unable to load customers
            </p>

            <p className="mt-1">{error}</p>

            <button
              onClick={fetchCustomers}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {ordersError && !error && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">Unable to load order history</p>
            <p className="mt-1">{ordersError}</p>

            <button
              onClick={fetchOrders}
              className="mt-2 font-semibold underline"
            >
              Retry loading orders
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-beige bg-white py-16">
          <Loader2 size={30} className="animate-spin text-rose" />

          <p className="mt-3 text-sm text-ink/55">
            Loading customers...
          </p>
        </div>
      ) : !error && filteredCustomers.length === 0 ? (
        <div className="rounded-2xl border border-beige bg-white px-5 py-16 text-center">
          <Users size={35} className="mx-auto text-ink/25" />

          <h3 className="mt-4 font-semibold text-deep">
            {search || registrationMonth !== "ALL"
              ? "No customers found"
              : "No customers yet"}
          </h3>

          <p className="mt-2 text-sm text-ink/50">
            {search || registrationMonth !== "ALL"
              ? "Try changing your search or registration month."
              : "Registered customers will appear here."}
          </p>
        </div>
      ) : !error ? (
        <div className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-beige px-5 py-4">
            <h3 className="font-semibold text-deep">
              Customer List
            </h3>

            <span className="rounded-full bg-beige px-3 py-1 text-xs font-semibold text-deep">
              {filteredCustomers.length} Customers
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-[#FAF7F2] text-xs uppercase tracking-wider text-ink/50">
                <tr>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Email</th>
                  <th className="px-5 py-4 font-semibold">Customer ID</th>
                  <th className="px-5 py-4 font-semibold">Registered</th>
                  <th className="px-5 py-4 font-semibold">Total Orders</th>
                  <th className="px-5 py-4 font-semibold">Total Spent</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-beige">
                {filteredCustomers.map((customer) => {
                  const customerOrders = getCustomerOrders(customer.id);
                  const spent = getTotalSpent(customer.id);

                  return (
                    <tr
                      key={customer.id}
                      className="transition hover:bg-[#FCFAF7]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-sm font-bold text-deep">
                            {customer.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-deep">
                              {customer.name}
                            </p>

                            <p className="mt-0.5 text-xs text-ink/45">
                              {customer.role}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-ink/65">
                        {customer.email}
                      </td>

                      <td className="px-5 py-4 text-xs text-ink/50">
                        {customer.id.slice(0, 8)}...
                      </td>

                      <td className="px-5 py-4 text-sm text-ink/65">
                        {formatDate(customer.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-beige px-3 py-1.5 text-xs font-bold text-deep">
                          {customerOrders.length}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-deep">
                        {formatCurrency(spent)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="rounded-lg bg-beige px-4 py-2 text-xs font-semibold text-deep transition hover:bg-blush"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* CUSTOMER DETAILS MODAL */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-5"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between bg-deep px-6 py-5 text-white">
              <div>
                <p className="text-xs uppercase tracking-widest text-blush">
                  Customer Profile
                </p>

                <h3 className="mt-1 font-serif text-xl font-bold">
                  Customer Details
                </h3>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-2 transition hover:bg-white/10"
                aria-label="Close customer details"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL CONTENT */}
            <div className="overflow-y-auto p-5 sm:p-7">
              {/* PROFILE */}
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blush text-xl font-bold text-deep">
                    {selectedCustomer.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-deep">
                      {selectedCustomer.name}
                    </h4>

                    <span className="mt-1 inline-block rounded-full bg-beige px-3 py-1 text-xs font-semibold text-deep">
                      {selectedCustomer.role}
                    </span>
                  </div>
                </div>

                <div className="text-sm text-ink/55">
                  Customer since{" "}
                  <span className="font-semibold text-deep">
                    {formatDate(selectedCustomer.createdAt)}
                  </span>
                </div>
              </div>

              {/* CUSTOMER STATS */}
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-beige bg-[#FAF7F2] p-4">
                  <div className="flex items-center gap-2 text-ink/50">
                    <ShoppingBag size={17} />
                    <span className="text-xs">Total Orders</span>
                  </div>

                  <p className="mt-2 text-2xl font-bold text-deep">
                    {selectedCustomerOrderCount}
                  </p>
                </div>

                <div className="rounded-xl border border-beige bg-[#FAF7F2] p-4">
                  <div className="flex items-center gap-2 text-ink/50">
                    <IndianRupee size={17} />
                    <span className="text-xs">Total Spent</span>
                  </div>

                  <p className="mt-2 break-words text-xl font-bold text-deep">
                    {formatCurrency(selectedCustomerSpent)}
                  </p>

                  <p className="mt-1 text-[10px] text-ink/45">
                    Successfully paid orders
                  </p>
                </div>

                <div className="rounded-xl border border-beige bg-[#FAF7F2] p-4">
                  <div className="flex items-center gap-2 text-ink/50">
                    <Package size={17} />
                    <span className="text-xs">Last Updated</span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-deep">
                    {formatDate(selectedCustomer.updatedAt)}
                  </p>
                </div>
              </div>

              {/* PROFILE INFORMATION */}
              <div className="mt-6 rounded-xl border border-beige p-5">
                <h4 className="font-serif text-lg font-bold text-deep">
                  Account Information
                </h4>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div className="flex gap-3">
                    <Mail size={18} className="mt-0.5 shrink-0 text-rose" />

                    <div>
                      <p className="text-xs text-ink/45">
                        Email Address
                      </p>

                      <p className="mt-1 break-all text-sm font-medium text-deep">
                        {selectedCustomer.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <CalendarDays size={18} className="mt-0.5 shrink-0 text-rose" />

                    <div>
                      <p className="text-xs text-ink/45">
                        Registration Date
                      </p>

                      <p className="mt-1 text-sm font-medium text-deep">
                        {formatDate(selectedCustomer.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-ink/45">
                      Customer ID
                    </p>

                    <p className="mt-1 break-all text-xs font-medium text-deep">
                      {selectedCustomer.id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink/45">
                      Account Role
                    </p>

                    <p className="mt-1 text-sm font-medium text-deep">
                      {selectedCustomer.role}
                    </p>
                  </div>
                </div>
              </div>

              {/* ORDER HISTORY */}
              <div className="mt-7">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h4 className="font-serif text-xl font-bold text-deep">
                      Order History
                    </h4>

                    <p className="mt-1 text-xs text-ink/50">
                      All orders placed by this customer
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-beige px-3 py-1.5 text-xs font-bold text-deep">
                    {selectedCustomerOrderCount} Orders
                  </span>
                </div>

                {ordersLoading ? (
                  <div className="mt-5 flex items-center justify-center rounded-xl border border-beige py-10">
                    <Loader2 size={23} className="animate-spin text-rose" />
                    <span className="ml-3 text-sm text-ink/55">
                      Loading order history...
                    </span>
                  </div>
                ) : selectedCustomerOrders.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-beige bg-[#FAF7F2] py-12 text-center">
                    <ShoppingBag
                      size={32}
                      className="mx-auto text-ink/25"
                    />

                    <p className="mt-3 font-semibold text-deep">
                      No orders yet
                    </p>

                    <p className="mt-1 text-xs text-ink/50">
                      This customer has not placed any orders.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {selectedCustomerOrders.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-xl border border-beige"
                      >
                        {/* ORDER HEADER */}
                        <div className="flex flex-col justify-between gap-3 bg-[#FAF7F2] p-4 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-xs text-ink/45">
                              Order Number
                            </p>

                            <p className="mt-1 font-bold text-deep">
                              {order.orderNumber || `#${order.id}`}
                            </p>

                            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink/50">
                              <Clock size={13} />
                              {formatDateTime(order.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${getStatusClass(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${getStatusClass(
                                order.paymentStatus
                              )}`}
                            >
                              Payment: {order.paymentStatus || "PENDING"}
                            </span>
                          </div>
                        </div>

                        {/* ORDER PRODUCTS */}
                        <div className="space-y-3 p-4">
                          {order.items?.length ? (
                            order.items.map((item, index) => (
                              <div
                                key={`${item.productId}-${index}`}
                                className="flex items-center justify-between gap-3"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  {item.productImage ? (
                                    <img
                                      src={item.productImage}
                                      alt={item.productName}
                                      className="h-12 w-12 shrink-0 rounded-lg border border-beige bg-cream object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-beige text-ink/40">
                                      <Package size={20} />
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-deep">
                                      {item.productName}
                                    </p>

                                    <p className="mt-1 text-xs text-ink/50">
                                      Qty: {item.quantity}
                                      {item.selectedColor
                                        ? ` · ${item.selectedColor}`
                                        : ""}
                                      {item.selectedSize
                                        ? ` · ${item.selectedSize}`
                                        : ""}
                                    </p>
                                  </div>
                                </div>

                                <p className="shrink-0 text-sm font-semibold text-deep">
                                  {formatCurrency(
                                    Number(item.lineTotal) ||
                                    Number(item.unitPrice) * Number(item.quantity)
                                  )}
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-ink/45">
                              Product details are not available.
                            </p>
                          )}
                        </div>

                        {/* ORDER PAYMENT DETAILS */}
                        <div className="border-t border-beige p-4">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="flex items-center gap-2">
                              <CreditCard
                                size={16}
                                className="text-rose"
                              />

                              <div>
                                <p className="text-[10px] text-ink/45">
                                  Payment Method
                                </p>

                                <p className="text-xs font-semibold text-deep">
                                  {order.paymentMethod || "Not available"}
                                </p>
                              </div>
                            </div>

                            <div>
                              <p className="text-[10px] text-ink/45">
                                Transaction Reference
                              </p>

                              <p className="mt-1 break-all text-xs font-medium text-deep">
                                {order.transactionReference || "Not available"}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 space-y-2 border-t border-dashed border-beige pt-3 text-xs">
                            <div className="flex justify-between text-ink/55">
                              <span>Subtotal</span>
                              <span>{formatCurrency(order.subtotal)}</span>
                            </div>

                            <div className="flex justify-between text-ink/55">
                              <span>Shipping Fee</span>
                              <span>{formatCurrency(order.shippingFee)}</span>
                            </div>

                            <div className="flex justify-between text-ink/55">
                              <span>Discount</span>
                              <span>- {formatCurrency(order.discount)}</span>
                            </div>

                            <div className="flex justify-between border-t border-beige pt-3 text-sm font-bold text-deep">
                              <span>Order Total</span>
                              <span>{formatCurrency(order.total)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="mt-7 w-full rounded-xl bg-deep py-3 text-sm font-semibold text-white transition hover:bg-deep/90"
              >
                Close Customer Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
