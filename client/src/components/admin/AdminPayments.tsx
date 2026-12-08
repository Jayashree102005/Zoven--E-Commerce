
import { useMemo, useRef, useState } from "react";
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Search,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  Receipt,
  UserRound,
  ArrowUpDown,
  Hash,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export type AdminPayment = {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  orderId: string | null;
  orderNumber: string | null;
  paymentMethod: string;
  amount: string | number;
  status: "SUCCESS" | "FAILED" | string;
  transactionReference: string | null;
  failureReason: string | null;
  paymentDate: string;
};

type PaymentSummary = {
  totalPayments: number;
  successfulPayments: number;
  failedPayments: number;
  totalRevenue: string | number;
};

type AdminPaymentsProps = {
  payments: AdminPayment[];
  summary: PaymentSummary;
  loading: boolean;
  error: string;
  onRefresh: () => void;
};

const AdminPayments = ({
  payments,
  summary,
  loading,
  error,
  onRefresh,
}: AdminPaymentsProps) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const paymentTableRef = useRef<HTMLDivElement>(null);

  const scrollPaymentTable = (direction: "left" | "right") => {
    paymentTableRef.current?.scrollBy({
      left: direction === "right" ? 450 : -450,
      behavior: "smooth",
    });
  };

  const monthNames = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December",
  ];

  const yearOptions = useMemo(() => {
    return Array.from(
      new Set([
        new Date().getFullYear(),
        ...payments
          .map((payment) => {
            const date = new Date(payment.paymentDate);
            return Number.isNaN(date.getTime()) ? null : date.getFullYear();
          })
          .filter((year): year is number => year !== null),
      ])
    ).sort((a, b) => b - a);
  }, [payments]);

  const formatCurrency = (amount: string | number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPaymentMethod = (method: string) => {
    const normalized = (method || "").toUpperCase();

    if (normalized === "CARD") return "Card";
    if (normalized === "UPI") return "UPI";
    if (normalized === "NET_BANKING") return "Net Banking";
    if (normalized === "DEMO_PAYMENT") return "Demo Payment";

    return method || "Unknown";
  };

  const filteredPayments = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return [...payments]
      .filter((payment) => {
        const matchesSearch = [
          payment.customerName,
          payment.customerEmail,
          payment.orderNumber,
          payment.orderId,
          payment.paymentMethod,
          payment.transactionReference,
          payment.id,
        ].some((value) =>
          String(value || "").toLowerCase().includes(searchValue)
        );

        const matchesStatus =
          statusFilter === "ALL" || payment.status === statusFilter;

        const parsedDate = new Date(payment.paymentDate);
        const hasValidDate = !Number.isNaN(parsedDate.getTime());

        const matchesMonth =
          monthFilter === "ALL" ||
          (hasValidDate &&
            String(parsedDate.getMonth() + 1).padStart(2, "0") === monthFilter);

        const matchesYear =
          yearFilter === "ALL" ||
          (hasValidDate && String(parsedDate.getFullYear()) === yearFilter);

        return matchesSearch && matchesStatus && matchesMonth && matchesYear;
      })
      .sort((a, b) => {
        const dateA = new Date(a.paymentDate).getTime() || 0;
        const dateB = new Date(b.paymentDate).getTime() || 0;

        return sortOrder === "newest"
          ? dateB - dateA
          : dateA - dateB;
      });
  }, [payments, search, statusFilter, monthFilter, yearFilter, sortOrder]);

  const summaryCards = [
    {
      label: "Total Payments",
      value: Number(summary.totalPayments) || 0,
      icon: CreditCard,
      style: "bg-beige text-deep",
    },
    {
      label: "Successful Payments",
      value: Number(summary.successfulPayments) || 0,
      icon: CheckCircle2,
      style: "bg-green-50 text-green-700",
    },
    {
      label: "Failed Payments",
      value: Number(summary.failedPayments) || 0,
      icon: XCircle,
      style: "bg-rose/10 text-rose",
    },
    {
      label: "Total Revenue",
      value: formatCurrency(summary.totalRevenue || 0),
      icon: IndianRupee,
      style: "bg-lilac/40 text-deep",
    },
  ];

  return (
    <div className="space-y-7">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-script text-2xl text-rose">Transactions</p>
          <h2 className="font-serif text-2xl font-bold text-deep sm:text-3xl">
            Payment Management
          </h2>
          <p className="mt-2 text-sm text-ink/55">
            Monitor customer payments, revenue and transaction records.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-beige bg-white px-5 py-3 text-sm font-semibold text-deep transition hover:bg-beige disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Payments
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-beige bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink/55">
                  {item.label}
                </p>
                <div className={`rounded-xl p-3 ${item.style}`}>
                  <Icon size={20} />
                </div>
              </div>

              <p className="mt-5 break-words font-serif text-2xl font-bold text-deep">
                {loading ? "..." : item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose/30 bg-blush/20 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose" />
          <div>
            <p className="text-sm font-semibold text-deep">
              Unable to load payments
            </p>
            <p className="mt-1 text-sm text-ink/60">{error}</p>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="rounded-2xl border border-beige bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, email, order or transaction..."
              className="w-full rounded-xl border border-beige bg-cream py-3 pl-11 pr-4 text-sm text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-blush"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
          >
            <option value="ALL">All Payments</option>
            <option value="SUCCESS">Successful</option>
            <option value="FAILED">Failed</option>
          </select>

          <select
            value={monthFilter}
            onChange={(event) => setMonthFilter(event.target.value)}
            className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
          >
            <option value="ALL">All Months</option>
            {monthNames.map((month, index) => {
              const value = String(index + 1).padStart(2, "0");
              return (
                <option key={value} value={value}>
                  {month}
                </option>
              );
            })}
          </select>

          <select
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
            className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
          >
            <option value="ALL">All Years</option>
            {yearOptions.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              setSortOrder((previous) =>
                previous === "newest" ? "oldest" : "newest"
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-beige bg-white px-4 py-3 text-sm font-semibold text-deep transition hover:bg-beige"
          >
            <ArrowUpDown size={16} />
            {sortOrder === "newest" ? "Newest First" : "Oldest First"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink/50">
            Showing {filteredPayments.length} of {payments.length} payments
          </p>

          {(search ||
            statusFilter !== "ALL" ||
            monthFilter !== "ALL" ||
            yearFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setMonthFilter("ALL");
                setYearFilter("ALL");
              }}
              className="text-xs font-semibold text-rose hover:underline"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* PAYMENT RECORDS */}
      <div className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
        {/* PAYMENT RECORDS HEADER + SCROLL BUTTONS */}
        <div className="flex items-center justify-between border-b border-beige px-5 py-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-deep">
              Payment Records
            </h3>
            <p className="mt-1 text-xs text-ink/50">
              Customer and transaction details
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollPaymentTable("left")}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-beige bg-white text-deep transition hover:bg-beige active:scale-95"
              aria-label="Scroll payments left"
              title="Scroll left"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              type="button"
              onClick={() => scrollPaymentTable("right")}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-beige bg-white text-deep transition hover:bg-beige active:scale-95"
              aria-label="Scroll payments right"
              title="Scroll right"
            >
              <ChevronRight size={19} />
            </button>

            <Receipt size={22} className="ml-2 text-rose" />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <RefreshCw size={30} className="animate-spin text-rose" />
            <p className="mt-4 text-sm text-ink/55">
              Loading payment records...
            </p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <CreditCard size={36} className="mx-auto text-ink/25" />
            <h4 className="mt-4 font-serif text-lg font-bold text-deep">
              No payments found
            </h4>
            <p className="mt-2 text-sm text-ink/50">
              {payments.length === 0
                ? "Payment records will appear here when customers make payments."
                : "Try changing your search or filter."}
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div
              ref={paymentTableRef}
              className="hidden overflow-x-auto scroll-smooth lg:block"
            >
              <table className="w-full min-w-[1250px] text-left">
                <thead className="bg-cream text-xs uppercase tracking-wider text-ink/50">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Customer Name & Email</th>
                    <th className="px-5 py-4 font-semibold">Order ID</th>
                    <th className="px-5 py-4 font-semibold">Payment Method</th>
                    <th className="px-5 py-4 font-semibold">Payment Amount</th>
                    <th className="px-5 py-4 font-semibold">Transaction ID</th>
                    <th className="px-5 py-4 font-semibold">Payment Date & Time</th>
                    <th className="px-5 py-4 font-semibold">Payment Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-beige">
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id} className="transition hover:bg-cream/60">
                      <td className="px-5 py-5">
                        <p className="font-semibold text-deep">
                          {payment.customerName || "Unknown customer"}
                        </p>
                        <p className="mt-1 text-xs text-ink/50">
                          {payment.customerEmail || "Email unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="text-sm font-semibold text-deep">
                          {payment.orderNumber || "No order"}
                        </p>
                        <p
                          className="mt-1 max-w-[160px] truncate text-xs text-ink/45"
                          title={payment.orderId || ""}
                        >
                          {payment.orderId || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-beige/70 px-3 py-2 text-xs font-semibold text-deep">
                          <CreditCard size={14} className="text-rose" />
                          {formatPaymentMethod(payment.paymentMethod)}
                        </span>
                      </td>

                      <td className="px-5 py-5 font-semibold text-deep">
                        {formatCurrency(payment.amount)}
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex max-w-[190px] items-center gap-2">
                          <Hash size={14} className="shrink-0 text-rose" />
                          <span
                            className="truncate text-xs font-medium text-ink/70"
                            title={payment.transactionReference || payment.id}
                          >
                            {payment.transactionReference || payment.id || "Unavailable"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-start gap-2 text-xs text-ink/60">
                          <Clock size={14} className="mt-0.5 shrink-0 text-rose" />
                          <span>{formatDate(payment.paymentDate)}</span>
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <PaymentStatus status={payment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE / TABLET CARDS */}
            <div className="grid gap-4 p-4 lg:hidden">
              {filteredPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="rounded-xl border border-beige bg-cream/50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-beige p-3 text-rose">
                        <UserRound size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-deep">
                          {payment.customerName || "Unknown customer"}
                        </p>
                        <p className="break-all text-xs text-ink/50">
                          {payment.customerEmail || "Email unavailable"}
                        </p>
                      </div>
                    </div>
                    <PaymentStatus status={payment.status} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-y border-beige py-3">
                    <span className="text-xs text-ink/50">Payment Amount</span>
                    <span className="font-serif text-lg font-bold text-deep">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-3 text-sm">
                    <PaymentDetail
                      label="Order ID"
                      value={payment.orderNumber || payment.orderId || "No order"}
                    />
                    <PaymentDetail
                      label="Payment Method"
                      value={formatPaymentMethod(payment.paymentMethod)}
                    />
                    <PaymentDetail
                      label="Transaction ID"
                      value={payment.transactionReference || payment.id || "Unavailable"}
                    />
                    <PaymentDetail
                      label="Payment Date & Time"
                      value={formatDate(payment.paymentDate)}
                    />
                  </div>

                  {payment.status === "FAILED" && payment.failureReason && (
                    <div className="mt-4 rounded-lg border border-rose/20 bg-blush/20 p-3">
                      <p className="text-xs font-semibold text-rose">
                        Failure Reason
                      </p>
                      <p className="mt-1 text-xs leading-5 text-ink/65">
                        {payment.failureReason}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* FAILURE REASONS */}
            {filteredPayments.some(
              (payment) =>
                payment.status === "FAILED" && payment.failureReason
            ) && (
              <div className="space-y-3 border-t border-beige p-5">
                {filteredPayments
                  .filter(
                    (payment) =>
                      payment.status === "FAILED" && payment.failureReason
                  )
                  .map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-start gap-3 rounded-xl border border-rose/20 bg-blush/15 p-4"
                    >
                      <AlertCircle
                        size={18}
                        className="mt-0.5 shrink-0 text-rose"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-deep">
                          Failed transaction · {payment.customerName || "Customer"}
                        </p>
                        <p className="mt-1 break-all text-xs text-ink/60">
                          {payment.failureReason}
                        </p>
                        <p className="mt-1 text-[11px] text-ink/40">
                          {payment.transactionReference || payment.id}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-beige/60 p-4">
        <CalendarDays size={17} className="mt-0.5 shrink-0 text-rose" />
        <p className="text-xs leading-5 text-ink/55">
          Payment records are displayed from your backend database. Payment
          statuses reflect the transaction records stored by the application.
          Demo transactions, if used, are not real-money payments.
        </p>
      </div>
    </div>
  );
};

const PaymentStatus = ({ status }: { status: string }) => {
  const successful = status === "SUCCESS";
  const failed = status === "FAILED";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold ${
        successful
          ? "bg-green-50 text-green-700"
          : failed
            ? "bg-rose/10 text-rose"
            : "bg-amber-50 text-amber-700"
      }`}
    >
      {successful ? (
        <CheckCircle2 size={13} />
      ) : failed ? (
        <XCircle size={13} />
      ) : (
        <AlertCircle size={13} />
      )}
      {status}
    </span>
  );
};

const PaymentDetail = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
    <span className="shrink-0 text-xs text-ink/45">{label}</span>
    <span className="break-all text-xs font-medium text-deep sm:text-right">
      {value}
    </span>
  </div>
);

export default AdminPayments;
