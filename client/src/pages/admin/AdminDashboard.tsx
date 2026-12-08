import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout";
import type { Section } from "../../components/admin/AdminSidebar";
import AdminProducts, { type Product, type ProductFormData } from "../../components/admin/AdminProducts";
import AdminCategories, { type Category, type CategoryFormData } from "../../components/admin/AdminCategories";
import AdminOrders from "../../components/admin/AdminOrders";
import AdminInventory from "../../components/admin/AdminInventory";
import AdminCustomers from "../../components/admin/AdminCustomers";
import AdminHomePage from "../../components/admin/AdminHomePage";
import AdminReviews, {
  type AdminReview,
} from "../../components/admin/AdminReviews";
import AdminPayments, {
  type AdminPayment,
} from "../../components/admin/AdminPayments";
import AdminSettings from "../../components/admin/AdminSettings";
import {
  LayoutDashboard, Package, ShoppingCart, Users, Layers,
  TrendingUp, Image, Star, CreditCard, Boxes,
  Settings, ChevronRight, ShieldCheck, RefreshCw, AlertCircle,
  Pencil, Loader2,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-e-commerce.onrender.com/api";

type DashboardMetrics = {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  outOfStock: number;
  lowStock: number;
};

type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

type AdminOrderItem = {
  productId: number;
  productName: string;
  productImage: string;
  selectedColor?: string;
  selectedSize?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type AdminOrder = {
  id: number | string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  shippingAddress: any;
  contactPhone: string;
  createdAt: string;
  items: AdminOrderItem[];
  transactionReference?: string;
  paymentAttemptStatus?: string;
  paymentDate?: string;
};


const emptyProductForm: ProductFormData = {
  name: "",
  category: "",
  brand: "",
  fit: "Men",
  price: "",
  originalPrice: "",
  rating: "0",
  reviews: "0",
  image: "",
  description: "",
  tags: "",
  badge: "",
  isNew: false,
  stock: "0",
};

const emptyCategoryForm: CategoryFormData = {
  name: "",
  description: "",
  image: "",
  isActive: true,
  displayOrder: "1",
};

const menuItems = [
  { label: "Dashboard" as Section, icon: LayoutDashboard, description: "Store performance and overview" },
  { label: "Products" as Section, icon: Package, description: "Manage store products" },
  { label: "Categories" as Section, icon: Layers, description: "Organize product categories" },
  { label: "Orders" as Section, icon: ShoppingCart, description: "Manage customer orders" },
  { label: "Customers" as Section, icon: Users, description: "View customer information" },
  { label: "Home Page CMS" as Section, icon: Image, description: "Manage homepage content" },
  { label: "Reviews" as Section, icon: Star, description: "Manage customer reviews" },
  { label: "Payments" as Section, icon: CreditCard, description: "View payment records" },
  { label: "Inventory" as Section, icon: Boxes, description: "Monitor product stock" },
  { label: "Settings" as Section, icon: Settings, description: "Store and admin settings" },
];

const sectionDetails: Record<
  Exclude<Section, "Dashboard">,
  { title: string; description: string; icon: typeof Package }
> = {
  Products: {
    title: "Product Management",
    description: "Add new products, update product information, manage prices and control product availability.",
    icon: Package,
  },
  Categories: {
    title: "Category Management",
    description: "Create and organize product categories displayed in your ZOVEN store.",
    icon: Layers,
  },
  Orders: {
    title: "Order Management",
    description: "View customer orders, check order details and manage order statuses.",
    icon: ShoppingCart,
  },
  Customers: {
    title: "Customer Management",
    description: "View registered customers, their account information and order history.",
    icon: Users,
  },
  "Home Page CMS": {
    title: "Home Page Content Management",
    description: "Manage hero banners, headings, subtitles, category images, promotional sections and their display order.",
    icon: Image,
  },
  Reviews: {
    title: "Review Management",
    description: "View customer product reviews and manage review visibility.",
    icon: Star,
  },
  Payments: {
    title: "Payment Management",
    description: "View demo payment records, payment methods, transaction references and payment statuses.",
    icon: CreditCard,
  },
  Inventory: {
    title: "Inventory Management",
    description: "Monitor available stock, identify low-stock products and manage inventory.",
    icon: Boxes,
  },
  Settings: {
    title: "Store Settings",
    description: "Manage store information and administrator settings.",
    icon: Settings,
  },
};

const emptyMetrics: DashboardMetrics = {
  totalRevenue: 0,
  totalOrders: 0,
  totalCustomers: 0,
  totalProducts: 0,
  outOfStock: 0,
  lowStock: 0,
};

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>("Dashboard");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState("");
  type InventoryAlerts = {
    outOfStockProducts: Product[];
    lowStockProducts: Product[];
  };

  // PRODUCT STATES
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedFit, setSelectedFit] = useState("All");
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState<ProductFormData>(emptyProductForm);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null);
  const [togglingProductId, setTogglingProductId] = useState<number | null>(null);
  const [productMessage, setProductMessage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  // CATEGORY STATES
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState("");
  const [categoryMessage, setCategoryMessage] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormData>(emptyCategoryForm);
  const [savingCategory, setSavingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);

  const getAdminToken = () => localStorage.getItem("admin-token");

  const inputClass =
    "mt-2 w-full rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-blush";
  // INVENTORY STATES
  const [inventoryAlerts, setInventoryAlerts] = useState<InventoryAlerts>({
    outOfStockProducts: [],
    lowStockProducts: [],
  });
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState("");
  const [inventoryTab, setInventoryTab] = useState<"outOfStock" | "lowStock">(
    "outOfStock"
  );

  // ORDERS STATES
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [ordersMessage, setOrdersMessage] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [orderMonthFilter, setOrderMonthFilter] = useState("ALL");
  const [updatingOrderId, setUpdatingOrderId] = useState<
    string | number | null
  >(null); const [expandedOrderId, setExpandedOrderId] = useState<string | number | null>(null);

  // REVIEWS STATES
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  // PAYMENTS STATES
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");

  const [paymentSummary, setPaymentSummary] = useState({
    totalPayments: 0,
    successfulPayments: 0,
    failedPayments: 0,
    totalRevenue: 0,
  });

  // DASHBOARD METRICS

  const fetchDashboardMetrics = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setMetricsLoading(true);
    setMetricsError("");

    try {
      const response = await fetch(`${API_URL}/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch dashboard data");
      }

      setMetrics({
        totalRevenue: Number(data.metrics.totalRevenue) || 0,
        totalOrders: Number(data.metrics.totalOrders) || 0,
        totalCustomers: Number(data.metrics.totalCustomers) || 0,
        totalProducts: Number(data.metrics.totalProducts) || 0,
        outOfStock: Number(data.metrics.outOfStock) || 0,
        lowStock: Number(data.metrics.lowStock) || 0,
      });
    } catch (error) {
      setMetricsError(
        error instanceof Error ? error.message : "Unable to load dashboard data"
      );
    } finally {
      setMetricsLoading(false);
    }
  }, [navigate]);

  // ADMIN AUTHENTICATION

  useEffect(() => {
    let cancelled = false;

    const verifyAdmin = async () => {
      const token = getAdminToken();
      const storedAdmin = localStorage.getItem("admin-user");

      if (!token || !storedAdmin) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      try {
        const parsedAdmin = JSON.parse(storedAdmin);

        if (parsedAdmin.role !== "ADMIN") {
          throw new Error("Unauthorized admin account");
        }

        const response = await fetch(`${API_URL}/admin/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Admin authentication failed");
        }
        if (!cancelled) {
          setAdmin(parsedAdmin);

          const dashboardMetrics = data?.metrics || {};

          setMetrics({
            totalRevenue: Number(dashboardMetrics.totalRevenue) || 0,
            totalOrders: Number(dashboardMetrics.totalOrders) || 0,
            totalCustomers: Number(dashboardMetrics.totalCustomers) || 0,
            totalProducts: Number(dashboardMetrics.totalProducts) || 0,
            outOfStock: Number(dashboardMetrics.outOfStock) || 0,
            lowStock: Number(dashboardMetrics.lowStock) || 0,
          });

          setCheckingAuth(false);
        }
      } catch {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");

        if (!cancelled) {
          navigate("/admin/login", { replace: true });
        }
      }
    };

    verifyAdmin();

    return () => {
      cancelled = true;
    };
  }, [navigate]);
  // FETCH INVENTORY ALERTS

  const fetchInventoryAlerts = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setInventoryLoading(true);
    setInventoryError("");

    try {
      const response = await fetch(`${API_URL}/admin/inventory/alerts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch inventory alerts");
      }

      setInventoryAlerts({
        outOfStockProducts: data.outOfStockProducts || [],
        lowStockProducts: data.lowStockProducts || [],
      });
    } catch (error) {
      setInventoryError(
        error instanceof Error
          ? error.message
          : "Unable to load inventory alerts"
      );
    } finally {
      setInventoryLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (activeSection === "Inventory" && admin) {
      fetchInventoryAlerts();
    }
  }, [activeSection, admin, fetchInventoryAlerts]);

  // FETCH PRODUCTS

  const fetchProducts = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setProductsLoading(true);
    setProductsError("");

    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load products");
      }

      setProducts(data.products || []);
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Unable to load products"
      );
    } finally {
      setProductsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (
      (activeSection === "Products" ||
        activeSection === "Inventory" ||
        activeSection === "Home Page CMS") &&
      admin
    ) {
      fetchProducts();
    }
  }, [activeSection, admin, fetchProducts]);

  // FETCH CATEGORIES

  const fetchCategories = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setCategoriesLoading(true);
    setCategoriesError("");

    try {
      const response = await fetch(`${API_URL}/admin/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load categories");
      }

      setAdminCategories(data.categories || []);
    } catch (error) {
      setCategoriesError(
        error instanceof Error ? error.message : "Unable to load categories"
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (activeSection === "Categories" && admin) fetchCategories();
  }, [activeSection, admin, fetchCategories]);


  // FETCH ALL ADMIN ORDERS
  const fetchOrders = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setOrdersLoading(true);
    setOrdersError("");

    try {
      const response = await fetch(`${API_URL}/orders/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch orders");
      }

      setOrders(data.orders || []);
    } catch (error) {
      setOrdersError(
        error instanceof Error ? error.message : "Unable to fetch orders"
      );
    } finally {
      setOrdersLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (
      (activeSection === "Orders" || activeSection === "Customers") &&
      admin
    ) {
      fetchOrders();
    }
  }, [activeSection, admin, fetchOrders]);

  // FETCH ALL ADMIN REVIEWS
  const fetchReviews = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setReviewsLoading(true);
    setReviewsError("");

    try {
      const response = await fetch(`${API_URL}/reviews/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch reviews");
      }

      setReviews(data.reviews || []);
      setTotalReviews(Number(data.totalReviews) || 0);
      setAverageRating(Number(data.averageRating) || 0);
    } catch (error) {
      setReviewsError(
        error instanceof Error ? error.message : "Unable to fetch reviews"
      );
    } finally {
      setReviewsLoading(false);
    }
  }, [navigate]);

  // FETCH REVIEWS WHEN ADMIN OPENS REVIEWS SECTION
  useEffect(() => {
    if (activeSection === "Reviews" && admin) {
      fetchReviews();
    }
  }, [activeSection, admin, fetchReviews]);

  // UPDATE ORDER STATUS
  const handleOrderStatusChange = async (
    orderId: string | number,
    newStatus: OrderStatus
  ) => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setUpdatingOrderId(orderId);
    setOrdersError("");
    setOrdersMessage("");

    try {
      const response = await fetch(
        `${API_URL}/orders/admin/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status");
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );

      setOrdersMessage("Order status updated successfully!");
    } catch (error) {
      setOrdersError(
        error instanceof Error
          ? error.message : "Unable to update order status"
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // DELETE CUSTOMER REVIEW
  const handleDeleteReview = async (review: AdminReview) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete this review by ${review.customerName || "this customer"}?`
    );

    if (!confirmed) return;

    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setDeletingReviewId(review.id);
    setReviewsError("");

    try {
      const response = await fetch(
        `${API_URL}/reviews/admin/${review.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete review");
      }

      await fetchReviews();
    } catch (error) {
      setReviewsError(
        error instanceof Error ? error.message : "Unable to delete review"
      );
    } finally {
      setDeletingReviewId(null);
    }
  };

  // FETCH ALL ADMIN PAYMENTS
  const fetchPayments = useCallback(async () => {
    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setPaymentsLoading(true);
    setPaymentsError("");

    try {
      const response = await fetch(`${API_URL}/payments/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch payments");
      }

      setPayments(data.payments || []);

      setPaymentSummary({
        totalPayments: Number(data.summary?.totalPayments) || 0,
        successfulPayments:
          Number(data.summary?.successfulPayments) || 0,
        failedPayments: Number(data.summary?.failedPayments) || 0,
        totalRevenue: Number(data.summary?.totalRevenue) || 0,
      });
    } catch (error) {
      setPaymentsError(
        error instanceof Error
          ? error.message
          : "Unable to fetch payment records"
      );
    } finally {
      setPaymentsLoading(false);
    }
  }, [navigate]);

  // FETCH PAYMENTS WHEN ADMIN OPENS PAYMENTS SECTION
  useEffect(() => {
    if (activeSection === "Payments" && admin) {
      fetchPayments();
    }
  }, [activeSection, admin, fetchPayments]);
  // FILTER ORDERS
  // FILTER ORDERS
  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase();

    const matchesSearch =
      String(order.orderNumber || "").toLowerCase().includes(search) ||
      String(order.customerName || "").toLowerCase().includes(search) ||
      String(order.customerEmail || "").toLowerCase().includes(search);

    const matchesStatus =
      orderStatusFilter === "ALL" ||
      order.status === orderStatusFilter;

    const orderDate = new Date(order.createdAt);

    const orderMonth = Number.isNaN(orderDate.getTime())
      ? ""
      : `${orderDate.getFullYear()}-${String(
        orderDate.getMonth() + 1
      ).padStart(2, "0")}`;

    const matchesMonth =
      orderMonthFilter === "ALL" ||
      orderMonth === orderMonthFilter;

    return matchesSearch && matchesStatus && matchesMonth;
  });

  // PRODUCT FILTERS

  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(
        products
          .map((product) => product.category?.trim())
          .filter((category): category is string => Boolean(category))
      )
    );

    return ["All", ...uniqueCategories.sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const search = productSearch.trim().toLowerCase();

    return products.filter((product) => {
      const normalizedFit = (product.fit || "All").trim().toLowerCase();

      const matchesCategory =
        selectedCategory === "All" ||
        product.category?.trim() === selectedCategory;

      const matchesFit =
        selectedFit === "All" ||
        normalizedFit === selectedFit.toLowerCase() ||
        normalizedFit === "all" ||
        normalizedFit === "everyone";

      const matchesSearch =
        !search ||
        [product.name, product.brand, product.category, product.fit, String(product.id)]
          .some((value) => String(value || "").toLowerCase().includes(search));

      return matchesCategory && matchesFit && matchesSearch;
    });
  }, [products, productSearch, selectedCategory, selectedFit]);

  const filteredAdminCategories = useMemo(() => {
    const search = categorySearch.trim().toLowerCase();

    return adminCategories.filter((category) =>
      [category.name, category.description, String(category.id)]
        .some((value) => String(value || "").toLowerCase().includes(search))
    );
  }, [adminCategories, categorySearch]);

  // PRODUCT FORM

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
    setProductMessage("");
    setProductsError("");
    setShowProductForm(true);
  };

  const openEditProduct = (product: Product) => {
    const existingFit = (product.fit || "All").trim();

    setEditingProductId(product.id);
    setProductForm({
      name: product.name || "",
      category: product.category || "",
      brand: product.brand || "",
      fit: existingFit.toLowerCase() === "men"
        ? "Men"
        : existingFit.toLowerCase() === "women" ? "Women" : "All",
      price: String(product.price ?? ""),
      originalPrice: String(product.originalPrice ?? ""),
      rating: String(product.rating ?? 0),
      reviews: String(product.reviews ?? 0),
      image: product.image || "",
      description: product.description || "",
      tags: product.tags || "",
      badge: product.badge || "",
      isNew: Boolean(product.isNew),
      stock: product.stock === null ? "" : String(product.stock),
    });

    setProductMessage("");
    setProductsError("");
    setShowProductForm(true);
  };

  const updateProductForm = (
    field: keyof ProductFormData,
    value: string | boolean
  ) => {
    setProductForm((previous) => ({ ...previous, [field]: value }));
  };

  // PRODUCT IMAGE UPLOAD

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProductsError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProductsError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    setUploadingImage(true);
    setProductsError("");
    setProductMessage("");

    try {
      const response = await fetch(`${API_URL}/uploads/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success || !data.imageUrl) {
        throw new Error(data.message || "Image upload failed.");
      }

      updateProductForm("image", data.imageUrl);
      setProductMessage("Image uploaded successfully!");
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Image upload failed."
      );
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  // SAVE PRODUCT

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    if (!productForm.image.trim()) {
      setProductsError("Please upload a product image before saving.");
      return;
    }

    if (uploadingImage) {
      setProductsError("Please wait until the image upload finishes.");
      return;
    }

    setSavingProduct(true);
    setProductsError("");
    setProductMessage("");

    const payload = {
      ...productForm,
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      brand: productForm.brand.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      originalPrice: Number(productForm.originalPrice),
      rating: Number(productForm.rating),
      reviews: Number(productForm.reviews),
      stock: productForm.stock === "" ? null : Number(productForm.stock),
      badge: productForm.badge.trim() || null,
    };

    try {
      const isEditing = editingProductId !== null;

      const response = await fetch(
        isEditing
          ? `${API_URL}/admin/products/${editingProductId}`
          : `${API_URL}/admin/products`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save product");
      }

      setProductMessage(data.message || "Product saved successfully");
      setShowProductForm(false);
      setEditingProductId(null);
      setProductForm(emptyProductForm);

      await fetchProducts();
      await fetchDashboardMetrics();
      await fetchInventoryAlerts();
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Unable to save product"
      );
    } finally {
      setSavingProduct(false);
    }
  };

  // DELETE PRODUCT

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    )) return;

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setDeletingProductId(product.id);
    setProductsError("");
    setProductMessage("");

    try {
      const response = await fetch(`${API_URL}/admin/products/${product.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete product");
      }

      setProductMessage("Product deleted successfully");
      await fetchProducts();
      await fetchDashboardMetrics();
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Unable to delete product"
      );
    } finally {
      setDeletingProductId(null);
    }
  };
  // ACTIVATE / DEACTIVATE PRODUCT

  const handleToggleProductStatus = async (product: Product) => {
    const newStatus = !product.isActive;

    const action = newStatus ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} "${product.name}"?`
      )
    ) {
      return;
    }

    const token = getAdminToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setTogglingProductId(product.id);
    setProductsError("");
    setProductMessage("");

    try {
      const response = await fetch(
        `${API_URL}/admin/products/${product.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update product status");
      }

      setProducts((previousProducts) =>
        previousProducts.map((item) =>
          item.id === product.id
            ? { ...item, isActive: newStatus }
            : item
        )
      );

      setProductMessage(
        `"${product.name}" has been ${newStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchDashboardMetrics();
      await fetchInventoryAlerts();

    } catch (error) {
      setProductsError(
        error instanceof Error
          ? error.message
          : "Unable to update product status"
      );
    } finally {
      setTogglingProductId(null);
    }
  };
  // CATEGORY FORM

  const updateCategoryForm = (
    field: keyof CategoryFormData,
    value: string | boolean
  ) => {
    setCategoryForm((previous) => ({ ...previous, [field]: value }));
  };

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryForm({
      ...emptyCategoryForm,
      displayOrder: String(adminCategories.length + 1),
    });
    setCategoriesError("");
    setCategoryMessage("");
    setShowCategoryForm(true);
  };

  const openEditCategory = (category: Category) => {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
      isActive: Boolean(category.isActive),
      displayOrder: String(category.displayOrder ?? 0),
    });
    setCategoriesError("");
    setCategoryMessage("");
    setShowCategoryForm(true);
  };

  // CATEGORY IMAGE UPLOAD

  const handleCategoryImageUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setCategoriesError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setCategoriesError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    setUploadingCategoryImage(true);
    setCategoriesError("");
    setCategoryMessage("");

    try {
      const response = await fetch(`${API_URL}/uploads/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success || !data.imageUrl) {
        throw new Error(data.message || "Category image upload failed.");
      }

      updateCategoryForm("image", data.imageUrl);
      setCategoryMessage("Category image uploaded successfully!");
    } catch (error) {
      setCategoriesError(
        error instanceof Error ? error.message : "Image upload failed."
      );
    } finally {
      setUploadingCategoryImage(false);
      event.target.value = "";
    }
  };

  // SAVE CATEGORY

  const handleCategorySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    if (!categoryForm.name.trim()) {
      setCategoriesError("Category name is required.");
      return;
    }

    if (uploadingCategoryImage) {
      setCategoriesError("Please wait until image upload finishes.");
      return;
    }

    setSavingCategory(true);
    setCategoriesError("");
    setCategoryMessage("");

    const payload = {
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim(),
      image: categoryForm.image.trim(),
      isActive: categoryForm.isActive,
      displayOrder: Number(categoryForm.displayOrder),
    };

    try {
      const isEditing = editingCategoryId !== null;

      const response = await fetch(
        isEditing
          ? `${API_URL}/admin/categories/${editingCategoryId}`
          : `${API_URL}/admin/categories`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save category");
      }

      setCategoryMessage(data.message || "Category saved successfully");
      setShowCategoryForm(false);
      setEditingCategoryId(null);
      setCategoryForm(emptyCategoryForm);

      await fetchCategories();
    } catch (error) {
      setCategoriesError(
        error instanceof Error ? error.message : "Unable to save category"
      );
    } finally {
      setSavingCategory(false);
    }
  };

  // DELETE CATEGORY

  const handleDeleteCategory = async (category: Category) => {
    if (!window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    )) return;

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setDeletingCategoryId(category.id);
    setCategoriesError("");
    setCategoryMessage("");

    try {
      const response = await fetch(
        `${API_URL}/admin/categories/${category.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("admin-token");
        localStorage.removeItem("admin-user");
        navigate("/admin/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete category");
      }

      setCategoryMessage(data.message || "Category deleted successfully");
      await fetchCategories();
    } catch (error) {
      setCategoriesError(
        error instanceof Error ? error.message : "Unable to delete category"
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  // GENERAL HELPERS

  const handleLogout = () => {
    localStorage.removeItem("admin-token");
    localStorage.removeItem("admin-user");
    window.dispatchEvent(new Event("admin-auth-changed"));
    navigate("/admin/login", { replace: true });
  };

  const handleSectionChange = (section: Section) => {
    setActiveSection(section);
    setSidebarOpen(false);
    setProductMessage("");
    setProductsError("");
    setCategoryMessage("");
    setCategoriesError("");
    setShowProductForm(false);
    setShowCategoryForm(false);
  };

  const clearProductFilters = () => {
    setProductSearch("");
    setSelectedCategory("All");
    setSelectedFit("All");
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-rose" size={32} />
          <p className="mt-4 text-sm font-medium text-deep">
            Verifying administrator...
          </p>
        </div>
      </div>
    );
  }

  if (!admin) return null;

  const metricCards = [
    {
      label: "Total Revenue",
      value: formatCurrency(metrics.totalRevenue),
      icon: TrendingUp,
      color: "bg-blush",
    },
    {
      label: "Total Orders",
      value: metrics.totalOrders.toLocaleString("en-IN"),
      icon: ShoppingCart,
      color: "bg-lilac",
    },
    {
      label: "Total Customers",
      value: metrics.totalCustomers.toLocaleString("en-IN"),
      icon: Users,
      color: "bg-beige",
    },
    {
      label: "Total Products",
      value: metrics.totalProducts.toLocaleString("en-IN"),
      icon: Package,
      color: "bg-lilac/40",
    },
    {
      label: "Out of Stock",
      value: metrics.outOfStock.toLocaleString("en-IN"),
      icon: AlertCircle,
      color: "bg-rose/20",
    },
    {
      label: "Low Stock",
      value: metrics.lowStock.toLocaleString("en-IN"),
      icon: Boxes,
      color: "bg-blush",
    },
  ];

  return (
    <AdminLayout
      activeSection={activeSection}
      setActiveSection={handleSectionChange}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      admin={admin}
      handleLogout={handleLogout}
    >

      {/* DASHBOARD */}
      {activeSection === "Dashboard" && (
        <>
          <div className="relative overflow-hidden rounded-[26px] bg-deep p-6 text-white sm:p-9">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[35px] border-lilac/15" />
            <div className="pointer-events-none absolute -bottom-20 right-40 h-48 w-48 rounded-full bg-rose/20 blur-3xl" />
            <div className="relative z-10">
              <p className="text-sm text-white/65">Welcome back,</p>
              <h3 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
                {admin.name || "Administrator"}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/65">
                Manage your ZOVEN store, monitor orders and organize your products from one place.
              </p>
              <p className="mt-5 font-script text-3xl text-blush">
                Thoughtfully managed.
              </p>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-script text-2xl text-rose">Your Store</p>
              <h3 className="font-serif text-xl font-bold text-deep">Management Overview</h3>
              <p className="mt-1 text-sm text-ink/55">Live statistics from your store database.</p>
            </div>
            <button
              onClick={fetchDashboardMetrics}
              disabled={metricsLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-lilac bg-white px-4 py-2.5 text-sm font-semibold text-deep transition hover:bg-beige disabled:opacity-60"
            >
              <RefreshCw size={16} className={metricsLoading ? "animate-spin" : ""} />
              Refresh Data
            </button>
          </div>

          {metricsError && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose/30 bg-blush/20 p-4">
              <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose" />
              <p className="text-xs text-ink/65">{metricsError}</p>
            </div>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">                {metricCards.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-2xl border border-beige bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink/60">{item.label}</p>
                  <div className={`rounded-xl ${item.color} p-3 text-deep`}>
                    <Icon size={20} />
                  </div>
                </div>
                <p className="mt-5 break-words font-serif text-2xl font-bold text-deep sm:text-3xl">
                  {metricsLoading ? "Loading..." : item.value}
                </p>
                <p className="mt-2 text-xs text-ink/40">
                  {metricsError ? "Last successfully loaded data" : "Live database data"}
                </p>
              </div>
            );
          })}
          </div>

          <div className="mt-9">
            <h3 className="font-serif text-xl font-bold text-deep">Quick Access</h3>
            <p className="mt-1 text-sm text-ink/55">Open a section to manage your store.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {menuItems.filter((item) => item.label !== "Dashboard").map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => handleSectionChange(item.label)}
                    className="group flex items-center gap-4 rounded-2xl border border-beige bg-white p-5 text-left transition hover:-translate-y-1 hover:border-lilac hover:shadow-lg"
                  >
                    <div className="rounded-xl bg-beige p-3 text-rose transition group-hover:bg-blush">
                      <Icon size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-deep">{item.label}</p>
                      <p className="mt-1 text-xs text-ink/50">{item.description}</p>
                    </div>
                    <ChevronRight size={18} className="text-ink/30 transition group-hover:translate-x-1 group-hover:text-rose" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-beige bg-white p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-beige p-3 text-rose">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h4 className="font-serif text-lg font-bold text-deep">Admin Workspace</h4>
                <p className="mt-1 text-sm text-ink/55">
                  Your administrator session has been verified by the server.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* PRODUCTS SECTION */}
      {activeSection === "Products" && (
        <AdminProducts
          products={products}
          productsLoading={productsLoading}
          productsError={productsError}
          setProductsError={setProductsError}
          productSearch={productSearch}
          setProductSearch={setProductSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedFit={selectedFit}
          setSelectedFit={setSelectedFit}
          showProductForm={showProductForm}
          setShowProductForm={setShowProductForm}
          editingProductId={editingProductId}
          setEditingProductId={setEditingProductId}
          productForm={productForm}
          updateProductForm={updateProductForm}
          categories={categories}
          filteredProducts={filteredProducts}
          productMessage={productMessage}
          setProductMessage={setProductMessage}
          uploadingImage={uploadingImage}
          savingProduct={savingProduct}
          deletingProductId={deletingProductId}
          togglingProductId={togglingProductId}
          inputClass={inputClass}
          fetchProducts={fetchProducts}
          clearProductFilters={clearProductFilters}
          formatCurrency={formatCurrency}
          openAddProduct={openAddProduct}
          openEditProduct={openEditProduct}
          handleImageUpload={handleImageUpload}
          handleProductSubmit={handleProductSubmit}
          handleDeleteProduct={handleDeleteProduct}
          handleToggleProductStatus={handleToggleProductStatus}
        />
      )}

      {/* ORDERS SECTION */}
      {activeSection === "Orders" && (
        <AdminOrders
          orders={orders}
          fetchOrders={fetchOrders}
          ordersLoading={ordersLoading}
          orderSearch={orderSearch}
          setOrderSearch={setOrderSearch}
          orderStatusFilter={orderStatusFilter}
          setOrderStatusFilter={setOrderStatusFilter}
          orderMonthFilter={orderMonthFilter}
          setOrderMonthFilter={setOrderMonthFilter}
          ordersMessage={ordersMessage}
          ordersError={ordersError}
          filteredOrders={filteredOrders}
          expandedOrderId={expandedOrderId}
          setExpandedOrderId={setExpandedOrderId}
          formatCurrency={formatCurrency}
          updatingOrderId={updatingOrderId}
          handleOrderStatusChange={handleOrderStatusChange}
        />
      )}
      {/* CUSTOMERS SECTION */}
      {activeSection === "Customers" && (
        <AdminCustomers
          orders={orders}
          ordersLoading={ordersLoading}
          ordersError={ordersError}
          fetchOrders={fetchOrders}
        />
      )}

      {/* INVENTORY SECTION */}

      {activeSection === "Inventory" && (
        <AdminInventory
          products={products}
          inventoryError={inventoryError}
          inventoryLoading={inventoryLoading}
          inventoryTab={inventoryTab}
          setInventoryTab={setInventoryTab}
          inventoryAlerts={inventoryAlerts}
          fetchInventoryAlerts={fetchInventoryAlerts}
          fetchDashboardMetrics={fetchDashboardMetrics}
          setActiveSection={setActiveSection}
          openEditProduct={openEditProduct}
        />
      )}

      {activeSection === "Categories" && (
        <AdminCategories
          adminCategories={adminCategories}
          categoriesLoading={categoriesLoading}
          categoriesError={categoriesError}
          setCategoriesError={setCategoriesError}
          categoryMessage={categoryMessage}
          setCategoryMessage={setCategoryMessage}
          categorySearch={categorySearch}
          setCategorySearch={setCategorySearch}
          filteredAdminCategories={filteredAdminCategories}
          showCategoryForm={showCategoryForm}
          setShowCategoryForm={setShowCategoryForm}
          editingCategoryId={editingCategoryId}
          setEditingCategoryId={setEditingCategoryId}
          categoryForm={categoryForm}
          updateCategoryForm={updateCategoryForm}
          inputClass={inputClass}
          uploadingCategoryImage={uploadingCategoryImage}
          savingCategory={savingCategory}
          deletingCategoryId={deletingCategoryId}
          fetchCategories={fetchCategories}
          openAddCategory={openAddCategory}
          openEditCategory={openEditCategory}
          handleDeleteCategory={handleDeleteCategory}
          handleCategoryImageUpload={handleCategoryImageUpload}
          handleCategorySubmit={handleCategorySubmit}
        />
      )}
      {/* HOME PAGE CMS */}
      {activeSection === "Home Page CMS" && (
        <AdminHomePage
          products={products}
          productsLoading={productsLoading}
          productsError={productsError}
          fetchProducts={fetchProducts}
        />
      )}
      {/* REVIEWS SECTION */}
      {activeSection === "Reviews" && (
        <AdminReviews
          reviews={reviews}
          totalReviews={totalReviews}
          averageRating={averageRating}
          loading={reviewsLoading}
          error={reviewsError}
          deletingReviewId={deletingReviewId}
          onRefresh={fetchReviews}
          onDelete={handleDeleteReview}
        />
      )}
      {/* PAYMENTS SECTION */}
      {activeSection === "Payments" && (
        <AdminPayments
          payments={payments}
          summary={paymentSummary}
          loading={paymentsLoading}
          error={paymentsError}
          onRefresh={fetchPayments}
        />
      )}
      {activeSection === "Settings" && <AdminSettings />}
    </AdminLayout>
  );
};

export default AdminDashboard;