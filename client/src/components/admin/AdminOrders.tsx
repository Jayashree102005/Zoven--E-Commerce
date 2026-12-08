
import {
    AlertCircle,
    ChevronRight,
    Loader2,
    Package,
    RefreshCw,
    Search,
    ShoppingCart,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

export type OrderStatus =
    | "PENDING"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED";

export interface AdminOrderItem {
    productId: number | string;
    productName: string;
    productImage?: string | null;
    quantity: number;
    selectedColor?: string | null;
    selectedSize?: string | null;
    lineTotal: number | string;
}

export interface AdminOrder {
    id: string | number;
    orderNumber?: string;
    createdAt: string;
    customerName?: string | null;
    customerEmail: string;
    contactPhone?: string | null;
    shippingAddress?: string | Record<string, unknown> | null;
    paymentMethod?: string | null;
    paymentStatus: string;
    subtotal: number | string;
    shippingFee: number | string;
    discount: number | string;
    total: number | string;
    transactionReference?: string | null;
    status: OrderStatus;
    items?: AdminOrderItem[];
}

interface AdminOrdersProps {
    orders: AdminOrder[];
    fetchOrders: () => void | Promise<void>;
    ordersLoading: boolean;

    orderSearch: string;
    setOrderSearch: Dispatch<SetStateAction<string>>;

    orderStatusFilter: string;
    setOrderStatusFilter: Dispatch<SetStateAction<string>>;

    orderMonthFilter: string;
    setOrderMonthFilter: Dispatch<SetStateAction<string>>;

    ordersMessage: string;
    ordersError: string;

    filteredOrders: AdminOrder[];

    expandedOrderId: string | number | null;
    setExpandedOrderId: Dispatch<
        SetStateAction<string | number | null>
    >;

    formatCurrency: (amount: number) => string;

    updatingOrderId: string | number | null;
    handleOrderStatusChange: (
        orderId: string | number,
        status: OrderStatus
    ) => void | Promise<void>;
}

export default function AdminOrders({
    orders,
    fetchOrders,
    ordersLoading,
    orderSearch,
    setOrderSearch,
    orderStatusFilter,
    setOrderStatusFilter,
    orderMonthFilter,
    setOrderMonthFilter,
    ordersMessage,
    ordersError,
    filteredOrders,
    expandedOrderId,
    setExpandedOrderId,
    formatCurrency,
    updatingOrderId,
    handleOrderStatusChange,
}: AdminOrdersProps) {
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

    const availableYears = Array.from(
        new Set([
            new Date().getFullYear(),
            ...orders
                .filter((order) => order.createdAt)
                .map((order) => new Date(order.createdAt).getFullYear())
                .filter((year) => !Number.isNaN(year)),
        ])
    ).sort((a, b) => b - a);

    const monthOptions = availableYears.flatMap((year) =>
        monthNames.map((month, index) => ({
            value: `${year}-${String(index + 1).padStart(2, "0")}`,
            label: `${month} ${year}`,
        }))
    );

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white sm:p-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-blush/15" />

                <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="font-script text-2xl text-blush">
                            ZOVEN Store
                        </p>
                        <h3 className="mt-2 font-serif text-3xl font-bold">
                            Order Management
                        </h3>
                        <p className="mt-2 text-sm text-white/65">
                            Manage customer orders and update delivery status.
                        </p>
                    </div>

                    <button
                        onClick={fetchOrders}
                        disabled={ordersLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-deep hover:bg-blush disabled:opacity-60"
                    >
                        <RefreshCw
                            size={17}
                            className={ordersLoading ? "animate-spin" : ""}
                        />
                        Refresh Orders
                    </button>
                </div>
            </div>

            {/* ORDER SUMMARY */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                    { label: "Total Orders", value: filteredOrders.length },
                    {
                        label: "Pending",
                        value: filteredOrders.filter(
                            (o) => o.status === "PENDING"
                        ).length,
                    },
                    {
                        label: "Shipped",
                        value: filteredOrders.filter(
                            (o) => o.status === "SHIPPED"
                        ).length,
                    },
                    {
                        label: "Delivered",
                        value: filteredOrders.filter(
                            (o) => o.status === "DELIVERED"
                        ).length,
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-2xl border border-beige bg-white p-5 shadow-sm"
                    >
                        <p className="text-xs font-semibold text-ink/50">
                            {item.label}
                        </p>
                        <p className="mt-2 font-serif text-3xl font-bold text-deep">
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* SEARCH AND FILTER */}
            <div className="flex flex-col gap-3 rounded-2xl border border-beige bg-white p-4 sm:flex-row sm:flex-wrap">
                <div className="relative min-w-0 flex-1">
                    <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40"
                    />
                    <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search order number, customer name or email..."
                        className="w-full rounded-xl border border-beige bg-cream py-3 pl-11 pr-4 text-sm outline-none focus:border-rose"
                    />
                </div>

                {/* STATUS FILTER */}
                <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-deep outline-none focus:border-rose"
                >
                    <option value="ALL">All Orders</option>
                    <option value="PENDING">Pending</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>

                {/* MONTH AND YEAR FILTER */}
                <select
                    value={orderMonthFilter}
                    onChange={(e) => setOrderMonthFilter(e.target.value)}
                    className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-deep outline-none focus:border-rose"
                >
                    <option value="ALL">All Months</option>

                    {monthOptions.map((month) => (
                        <option key={month.value} value={month.value}>
                            {month.label}
                        </option>
                    ))}
                </select>
            </div>

            {/* SUCCESS MESSAGE */}
            {ordersMessage && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
                    {ordersMessage}
                </div>
            )}

            {/* ERROR MESSAGE */}
            {ordersError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose/30 bg-blush/20 p-4 text-sm text-deep">
                    <AlertCircle size={18} />
                    {ordersError}
                </div>
            )}

            {/* LOADING / EMPTY / ORDERS */}
            {ordersLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-beige bg-white py-20">
                    <Loader2 size={28} className="animate-spin text-rose" />
                    <span className="ml-3 text-sm text-ink/60">
                        Loading orders...
                    </span>
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-beige bg-white px-6 py-20 text-center">
                    <ShoppingCart size={42} className="mx-auto text-ink/25" />
                    <h4 className="mt-4 font-serif text-xl font-bold text-deep">
                        No Orders Found
                    </h4>
                    <p className="mt-2 text-sm text-ink/50">
                        No orders found for the selected filters.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;

                        return (
                            <div
                                key={order.id}
                                className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm transition"
                            >
                                {/* COMPACT ORDER HEADER */}
                                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-rose">
                                            Order Number
                                        </p>

                                        <h4 className="mt-1 break-all font-serif text-lg font-bold text-deep">
                                            {order.orderNumber || `#${order.id}`}
                                        </h4>

                                        <p className="mt-1 text-xs text-ink/45">
                                            {new Date(order.createdAt).toLocaleString("en-IN")}
                                        </p>

                                        <div className="mt-3 flex flex-wrap items-center gap-3">
                                            <span className="text-sm font-semibold text-deep">
                                                {order.customerName || "Customer"}
                                            </span>

                                            <span className="text-xs text-ink/45">
                                                {order.customerEmail}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                                        <div className="text-left sm:text-right">
                                            <p className="text-[10px] font-semibold uppercase text-ink/40">
                                                Order Total
                                            </p>
                                            <p className="mt-1 text-lg font-bold text-deep">
                                                {formatCurrency(Number(order.total) || 0)}
                                            </p>
                                        </div>

                                        <span
                                            className={`rounded-full px-3 py-1.5 text-xs font-bold ${order.status === "DELIVERED"
                                                    ? "bg-green-100 text-green-700"
                                                    : order.status === "CANCELLED"
                                                        ? "bg-red-100 text-red-700"
                                                        : order.status === "SHIPPED"
                                                            ? "bg-blue-100 text-blue-700"
                                                            : "bg-amber-100 text-amber-700"
                                                }`}
                                        >
                                            {order.status}
                                        </span>

                                        <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-700">
                                            Payment: {order.paymentStatus}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpandedOrderId(isExpanded ? null : order.id)
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-deep px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose"
                                        >
                                            {isExpanded ? "Hide Details" : "View Details"}
                                            <ChevronRight
                                                size={15}
                                                className={`transition-transform ${isExpanded ? "rotate-90" : ""
                                                    }`}
                                            />
                                        </button>
                                    </div>
                                </div>

                                {/* FULL ORDER DETAILS */}
                                {isExpanded && (
                                    <div className="border-t border-beige">
                                        <div className="grid gap-6 p-5 lg:grid-cols-2">
                                            {/* CUSTOMER DETAILS */}
                                            <div>
                                                <h5 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/45">
                                                    Customer Details
                                                </h5>

                                                <p className="font-semibold text-deep">
                                                    {order.customerName || "Customer"}
                                                </p>

                                                <p className="mt-1 text-sm text-ink/55">
                                                    {order.customerEmail}
                                                </p>

                                                <p className="mt-1 text-sm text-ink/55">
                                                    {order.contactPhone || "No phone number"}
                                                </p>

                                                <div className="mt-4 rounded-xl bg-cream p-4">
                                                    <p className="text-xs font-bold uppercase text-ink/45">
                                                        Shipping Address
                                                    </p>

                                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink/70">
                                                        {typeof order.shippingAddress === "string"
                                                            ? order.shippingAddress
                                                            : order.shippingAddress
                                                                ? Object.values(order.shippingAddress)
                                                                    .filter(
                                                                        (value) =>
                                                                            typeof value === "string" ||
                                                                            typeof value === "number"
                                                                    )
                                                                    .join(", ")
                                                                : "Address not available"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* PAYMENT DETAILS */}
                                            <div>
                                                <h5 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/45">
                                                    Payment Details
                                                </h5>

                                                <div className="space-y-2 rounded-xl bg-cream p-4 text-sm">
                                                    <div className="flex justify-between gap-3">
                                                        <span className="text-ink/55">Payment Method</span>
                                                        <span className="font-semibold text-deep">
                                                            {order.paymentMethod || "N/A"}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3">
                                                        <span className="text-ink/55">Payment Status</span>
                                                        <span className="font-semibold text-green-700">
                                                            {order.paymentStatus}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3">
                                                        <span className="text-ink/55">Subtotal</span>
                                                        <span className="font-semibold text-deep">
                                                            {formatCurrency(Number(order.subtotal) || 0)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3">
                                                        <span className="text-ink/55">Shipping Fee</span>
                                                        <span className="font-semibold text-deep">
                                                            {formatCurrency(Number(order.shippingFee) || 0)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3">
                                                        <span className="text-ink/55">Discount</span>
                                                        <span className="font-semibold text-deep">
                                                            {formatCurrency(Number(order.discount) || 0)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3 border-t border-beige pt-3">
                                                        <span className="font-bold text-deep">Total</span>
                                                        <span className="font-bold text-rose">
                                                            {formatCurrency(Number(order.total) || 0)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="mt-3 break-all rounded-xl border border-beige p-3">
                                                    <p className="text-xs font-bold uppercase text-ink/45">
                                                        Transaction Reference
                                                    </p>
                                                    <p className="mt-1 text-xs text-ink/65">
                                                        {order.transactionReference || "Not available"}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ORDERED PRODUCTS */}
                                        <div className="border-t border-beige p-5">
                                            <h5 className="mb-4 text-xs font-bold uppercase tracking-wider text-ink/45">
                                                Ordered Products ({order.items?.length || 0})
                                            </h5>

                                            <div className="space-y-3">
                                                {(order.items || []).map((item, index) => (
                                                    <div
                                                        key={`${order.id}-${item.productId}-${index}`}
                                                        className="flex items-center gap-4 rounded-xl bg-cream p-3"
                                                    >
                                                        {item.productImage ? (
                                                            <img
                                                                src={item.productImage}
                                                                alt={item.productName}
                                                                className="h-16 w-16 rounded-lg border border-beige bg-white object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-beige">
                                                                <Package size={22} className="text-ink/30" />
                                                            </div>
                                                        )}

                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-semibold text-deep">
                                                                {item.productName}
                                                            </p>

                                                            <p className="mt-1 text-xs text-ink/50">
                                                                Qty: {item.quantity}
                                                                {item.selectedColor
                                                                    ? ` • ${item.selectedColor}`
                                                                    : ""}
                                                                {item.selectedSize
                                                                    ? ` • ${item.selectedSize}`
                                                                    : ""}
                                                            </p>
                                                        </div>

                                                        <p className="shrink-0 text-sm font-bold text-deep">
                                                            {formatCurrency(Number(item.lineTotal) || 0)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* UPDATE STATUS */}
                                        <div className="flex flex-col justify-between gap-3 border-t border-beige bg-cream/70 p-5 sm:flex-row sm:items-center">
                                            <div>
                                                <p className="text-sm font-bold text-deep">
                                                    Update Order Status
                                                </p>
                                                <p className="mt-1 text-xs text-ink/50">
                                                    Only admin can change the order status.
                                                </p>
                                            </div>

                                            <select
                                                value={order.status}
                                                disabled={updatingOrderId === order.id}
                                                onChange={(e) =>
                                                    handleOrderStatusChange(
                                                        order.id,
                                                        e.target.value as OrderStatus
                                                    )
                                                }
                                                className="w-full rounded-xl border border-beige bg-white px-4 py-3 text-sm font-semibold text-deep outline-none focus:border-rose disabled:opacity-50 sm:w-56"
                                            >
                                                <option value="PENDING">Pending</option>
                                                <option value="PROCESSING">Processing</option>
                                                <option value="SHIPPED">Shipped</option>
                                                <option value="DELIVERED">Delivered</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </select>

                                            {updatingOrderId === order.id && (
                                                <Loader2
                                                    size={18}
                                                    className="animate-spin text-rose"
                                                />
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
