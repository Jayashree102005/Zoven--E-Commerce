
import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingDown,
  Warehouse,
} from "lucide-react";

import type { Product } from "./AdminProducts";
import type { Section } from "./AdminSidebar";

export type InventoryTab = "outOfStock" | "lowStock";

export interface InventoryAlerts {
  outOfStockProducts: Product[];
  lowStockProducts: Product[];
}

type StockFilter = "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

interface AdminInventoryProps {
  products: Product[];
  inventoryError: string;
  inventoryLoading: boolean;
  inventoryTab: InventoryTab;
  setInventoryTab: Dispatch<SetStateAction<InventoryTab>>;
  inventoryAlerts: InventoryAlerts;
  fetchInventoryAlerts: () => void | Promise<void>;
  fetchDashboardMetrics: () => void | Promise<void>;
  setActiveSection: (section: Section) => void;
  openEditProduct: (product: Product) => void;
}

const LOW_STOCK_LIMIT = 5;

export default function AdminInventory({
  products,
  inventoryError,
  inventoryLoading,
  fetchInventoryAlerts,
  fetchDashboardMetrics,
  setActiveSection,
  openEditProduct,
}: AdminInventoryProps) {
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");

  const getStock = (product: Product) => {
    const stock = Number(product.stock);
    return product.stock === null || product.stock === undefined || !Number.isFinite(stock)
      ? 0
      : Math.max(0, stock);
  };

  const getStockStatus = (product: Product): StockFilter => {
    const stock = getStock(product);

    if (stock <= 0) return "OUT_OF_STOCK";
    if (stock <= LOW_STOCK_LIMIT) return "LOW_STOCK";

    return "IN_STOCK";
  };

  const stockCounts = useMemo(() => {
    return products.reduce(
      (counts, product) => {
        const stock = getStock(product);

        counts.totalUnits += stock;

        if (stock <= 0) {
          counts.outOfStock++;
        } else if (stock <= LOW_STOCK_LIMIT) {
          counts.lowStock++;
        } else {
          counts.inStock++;
        }

        return counts;
      },
      {
        totalUnits: 0,
        inStock: 0,
        lowStock: 0,
        outOfStock: 0,
      }
    );
  }, [products]);

  const categories = useMemo(() => {
    return [
      ...new Set(
        products
          .map((product) => product.category?.trim())
          .filter((category): category is string => Boolean(category))
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          product.name,
          product.brand,
          product.category,
          String(product.id),
        ].some((value) =>
          String(value || "").toLowerCase().includes(normalizedSearch)
        );

      const matchesCategory =
        categoryFilter === "ALL" ||
        product.category?.trim() === categoryFilter;

      const matchesGender =
        genderFilter === "ALL" ||
        String(product.fit || "").trim().toLowerCase() ===
          genderFilter.toLowerCase();

      const matchesStock =
        stockFilter === "ALL" ||
        getStockStatus(product) === stockFilter;

      return matchesSearch && matchesCategory && matchesGender && matchesStock;
    });
  }, [products, search, genderFilter, categoryFilter, stockFilter]);

  const refreshInventory = async () => {
    await Promise.all([
      fetchInventoryAlerts(),
      fetchDashboardMetrics(),
    ]);
  };

  const clearFilters = () => {
    setSearch("");
    setGenderFilter("ALL");
    setCategoryFilter("ALL");
    setStockFilter("ALL");
  };

  const summaryCards = [
    {
      label: "Total Products",
      value: products.length,
      description: "Products in your catalogue",
      icon: Package,
      style: "bg-beige text-deep",
    },
    {
      label: "Total Stock Units",
      value: stockCounts.totalUnits.toLocaleString("en-IN"),
      description: "Available inventory quantity",
      icon: Warehouse,
      style: "bg-lilac/40 text-deep",
    },
    {
      label: "In Stock",
      value: stockCounts.inStock,
      description: "More than 5 units available",
      icon: CheckCircle2,
      style: "bg-green-100 text-green-700",
    },
    {
      label: "Low Stock",
      value: stockCounts.lowStock,
      description: "1 to 5 units remaining",
      icon: TrendingDown,
      style: "bg-blush text-rose",
    },
    {
      label: "Out of Stock",
      value: stockCounts.outOfStock,
      description: "Zero or unset stock quantity",
      icon: AlertCircle,
      style: "bg-rose/15 text-rose",
    },
  ];

  const statusStyle = (status: StockFilter) => {
    switch (status) {
      case "IN_STOCK":
        return "bg-green-100 text-green-700";
      case "LOW_STOCK":
        return "bg-amber-100 text-amber-700";
      case "OUT_OF_STOCK":
        return "bg-rose/15 text-rose";
      default:
        return "bg-beige text-deep";
    }
  };

  const statusLabel = (status: StockFilter) => {
    switch (status) {
      case "IN_STOCK":
        return "In Stock";
      case "LOW_STOCK":
        return "Low Stock";
      case "OUT_OF_STOCK":
        return "Out of Stock";
      default:
        return "All";
    }
  };

  return (
    <div className="space-y-8">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white sm:p-9">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full border-[32px] border-lilac/15" />
        <div className="pointer-events-none absolute -bottom-20 right-40 h-40 w-40 rounded-full bg-rose/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-script text-2xl text-blush">ZOVEN Store</p>
            <h3 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
              Inventory Management
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
              Track your product quantities, monitor stock availability and
              identify products that need replenishment.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshInventory}
            disabled={inventoryLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-deep transition hover:bg-blush disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={inventoryLoading ? "animate-spin" : ""}
            />
            Refresh Inventory
          </button>
        </div>
      </div>

      {/* ERROR */}
      {inventoryError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose/30 bg-blush/20 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose" />
          <p className="text-sm text-ink/65">{inventoryError}</p>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div>
        <div className="mb-5">
          <p className="font-script text-2xl text-rose">Stock Overview</p>
          <h3 className="font-serif text-xl font-bold text-deep">
            Inventory Summary
          </h3>
          <p className="mt-1 text-sm text-ink/50">
            Current stock levels across all products.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-beige bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink/55">
                      {card.label}
                    </p>
                    <h4 className="mt-3 font-serif text-3xl font-bold text-deep">
                      {card.value}
                    </h4>
                  </div>

                  <div className={`rounded-xl p-3 ${card.style}`}>
                    <Icon size={23} />
                  </div>
                </div>

                <p className="mt-3 text-xs text-ink/45">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* STOCK ALERTS */}
      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setStockFilter("LOW_STOCK")}
          className="flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left transition hover:shadow-md"
        >
          <div className="rounded-xl bg-amber-100 p-3 text-amber-700">
            <TrendingDown size={23} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-amber-900">Low Stock Alert</p>
            <p className="mt-1 text-xs text-amber-800/70">
              {stockCounts.lowStock} products need replenishment
            </p>
          </div>
          <span className="font-serif text-2xl font-bold text-amber-800">
            {stockCounts.lowStock}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStockFilter("OUT_OF_STOCK")}
          className="flex items-center gap-4 rounded-2xl border border-rose/20 bg-blush/20 p-5 text-left transition hover:shadow-md"
        >
          <div className="rounded-xl bg-rose/15 p-3 text-rose">
            <AlertCircle size={23} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-deep">Out of Stock Alert</p>
            <p className="mt-1 text-xs text-ink/55">
              Products currently unavailable
            </p>
          </div>
          <span className="font-serif text-2xl font-bold text-rose">
            {stockCounts.outOfStock}
          </span>
        </button>
      </div>

      {/* INVENTORY TABLE */}
      <div className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
        <div className="border-b border-beige p-5 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-deep">
                Product Inventory
              </h3>
              <p className="mt-1 text-sm text-ink/50">
                View and manage stock quantities for all products.
              </p>
            </div>

            <span className="w-fit rounded-full bg-beige px-3 py-1.5 text-xs font-bold text-deep">
              {filteredProducts.length} Products
            </span>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_180px_190px_190px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search product, brand or ID..."
                className="w-full rounded-xl border border-beige bg-cream py-3 pl-11 pr-4 text-sm text-ink outline-none transition focus:border-rose"
              />
            </div>

            <select
              value={genderFilter}
              onChange={(event) => setGenderFilter(event.target.value)}
              className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
            >
              <option value="ALL">All (Men &amp; Women)</option>
              <option value="Men">Men</option>
              <option value="Women">Women</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
            >
              <option value="ALL">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(event) =>
                setStockFilter(event.target.value as StockFilter)
              }
              className="rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose"
            >
              <option value="ALL">All Stock Status</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["ALL", "All"],
                  ["IN_STOCK", "In Stock"],
                  ["LOW_STOCK", "Low Stock"],
                  ["OUT_OF_STOCK", "Out of Stock"],
                ] as [StockFilter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStockFilter(value)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    stockFilter === value
                      ? "bg-deep text-white"
                      : "bg-beige text-deep hover:bg-blush"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-rose hover:underline"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* LOADING */}
        {inventoryLoading && (
          <div className="py-14 text-center">
            <RefreshCw
              size={30}
              className="mx-auto animate-spin text-rose"
            />
            <p className="mt-3 text-sm text-ink/55">
              Refreshing inventory...
            </p>
          </div>
        )}

        {/* EMPTY */}
        {!inventoryLoading && filteredProducts.length === 0 && (
          <div className="px-5 py-14 text-center">
            <ShieldCheck size={42} className="mx-auto text-lilac" />
            <h4 className="mt-4 font-serif text-xl font-bold text-deep">
              No Products Found
            </h4>
            <p className="mt-2 text-sm text-ink/50">
              Try changing your search or filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-deep px-5 py-3 text-sm font-semibold text-white hover:bg-rose"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* DESKTOP TABLE */}
        {!inventoryLoading && filteredProducts.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-cream">
                <tr className="text-xs uppercase tracking-wide text-ink/50">
                  <th className="px-6 py-4 font-bold">Product</th>
                  <th className="px-5 py-4 font-bold">Category</th>
                  <th className="px-5 py-4 font-bold">Product ID</th>
                  <th className="px-5 py-4 font-bold">Available Stock</th>
                  <th className="px-5 py-4 font-bold">Stock Status</th>
                  <th className="px-6 py-4 text-right font-bold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-beige">
                {filteredProducts.map((product) => {
                  const stock = getStock(product);
                  const status = getStockStatus(product);

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-cream/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-14 w-14 shrink-0 rounded-xl bg-beige object-cover"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-bold text-deep">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-ink/45">
                              {product.brand || "No brand"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-ink/65">
                        {product.category || "Uncategorized"}
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-ink/65">
                        #{product.id}
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-serif text-lg font-bold text-deep">
                          {product.stock === null || product.stock === undefined
                            ? "Not set"
                            : stock}
                        </span>
                        <span className="ml-1 text-xs text-ink/45">
                          {product.stock === null || product.stock === undefined
                            ? ""
                            : "units"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-bold uppercase ${statusStyle(status)}`}
                        >
                          {statusLabel(status)}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSection("Products");
                            openEditProduct(product);
                          }}
                          className="inline-flex items-center gap-2 rounded-xl bg-deep px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose"
                        >
                          <Pencil size={14} />
                          Update Stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-beige bg-cream/60 px-5 py-4">
          <p className="text-xs leading-5 text-ink/45">
            Stock status rule: In Stock means more than {LOW_STOCK_LIMIT} units,
            Low Stock means 1–{LOW_STOCK_LIMIT} units, and Out of Stock means
            zero or unset stock.
          </p>
        </div>
      </div>
    </div>
  );
}
