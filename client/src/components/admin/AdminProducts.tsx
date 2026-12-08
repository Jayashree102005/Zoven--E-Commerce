
import type { ChangeEvent, FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Image,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
  Power,
} from "lucide-react";

export type Product = {
  id: number;
  name: string;
  category: string;
  brand: string;
  fit: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  image: string;
  description: string;
  tags: string;
  badge: string | null;
  isNew: boolean;
  stock: number | null;
  isActive: boolean;
};

export type ProductFormData = {
  name: string;
  category: string;
  brand: string;
  fit: string;
  price: string;
  originalPrice: string;
  rating: string;
  reviews: string;
  image: string;
  description: string;
  tags: string;
  badge: string;
  isNew: boolean;
  stock: string;
};

type AdminProductsProps = {
  products: Product[];
  productsLoading: boolean;
  productsError: string;
  setProductsError: (value: string) => void;
  productSearch: string;
  setProductSearch: (value: string) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
  selectedFit: string;
  setSelectedFit: (value: string) => void;
  showProductForm: boolean;
  setShowProductForm: (value: boolean) => void;
  editingProductId: number | null;
  setEditingProductId: (value: number | null) => void;
  productForm: ProductFormData;
  updateProductForm: (field: keyof ProductFormData, value: string | boolean) => void;
  categories: string[];
  filteredProducts: Product[];
  productMessage: string;
  setProductMessage: (value: string) => void;
  uploadingImage: boolean;
  savingProduct: boolean;
  deletingProductId: number | null;
  togglingProductId: number | null;
  inputClass: string;
  fetchProducts: () => void;
  clearProductFilters: () => void;
  formatCurrency: (amount: number) => string;
  openAddProduct: () => void;
  openEditProduct: (product: Product) => void;
  handleImageUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  handleProductSubmit: (event: FormEvent<HTMLFormElement>) => void;
  handleDeleteProduct: (product: Product) => void;
  handleToggleProductStatus: (product: Product) => void;
};

const AdminProducts = (props: AdminProductsProps) => {
  const {
    products,
    productsLoading,
    productsError,
    setProductsError,
    productSearch,
    setProductSearch,
    selectedCategory,
    setSelectedCategory,
    selectedFit,
    setSelectedFit,
    showProductForm,
    setShowProductForm,
    editingProductId,
    setEditingProductId,
    productForm,
    updateProductForm,
    categories,
    filteredProducts,
    productMessage,
    setProductMessage,
    uploadingImage,
    savingProduct,
    deletingProductId,
    togglingProductId,
    inputClass,
    fetchProducts,
    clearProductFilters,
    formatCurrency,
    openAddProduct,
    openEditProduct,
    handleImageUpload,
    handleProductSubmit,
    handleDeleteProduct,
    handleToggleProductStatus,
  } = props;

  return (
    <div>
      <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white sm:p-9">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-lilac/15" />
        <div className="relative z-10">
          <p className="font-script text-2xl text-blush">ZOVEN Store</p>
          <h3 className="mt-2 font-serif text-3xl font-bold">Product Management</h3>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
            Manage your product catalogue, update prices, change stock and add new products to your store.
          </p>
        </div>
      </div>

      {productMessage && (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-lilac bg-beige p-4 text-sm font-medium text-deep">
          <ShieldCheck size={19} className="text-rose" />
          {productMessage}
          <button
            onClick={() => setProductMessage("")}
            className="ml-auto text-ink/50 hover:text-ink"
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {productsError && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose/30 bg-blush/20 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-deep">Product operation failed</p>
            <p className="mt-1 break-words text-xs text-ink/65">{productsError}</p>
          </div>
          <button onClick={() => setProductsError("")} aria-label="Close error">
            <X size={17} />
          </button>
        </div>
      )}

      {!showProductForm && (
        <>
          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-deep">All Products</h3>
              <p className="mt-1 text-sm text-ink/55">
                {products.length} products in your database
              </p>
            </div>
            <button
              onClick={openAddProduct}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-deep px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose"
            >
              <Plus size={18} /> Add New Product
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_200px_160px_auto]">
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products, brand or ID..."
                className="w-full rounded-xl border border-beige bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-rose focus:ring-2 focus:ring-blush"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-beige bg-white px-4 py-3 text-sm text-deep outline-none"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "All" ? "All Categories" : category}
                </option>
              ))}
            </select>

            <select
              value={selectedFit}
              onChange={(e) => setSelectedFit(e.target.value)}
              className="w-full rounded-xl border border-beige bg-white px-4 py-3 text-sm text-deep outline-none"
            >
              <option value="All">All</option>
              <option value="Men">Men</option>
              <option value="Women">Women</option>
            </select>

            <button
              onClick={fetchProducts}
              disabled={productsLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-lilac bg-white px-5 py-3 text-sm font-semibold text-deep hover:bg-beige disabled:opacity-60"
            >
              <RefreshCw size={16} className={productsLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/50">
            <span>
              Showing {filteredProducts.length} of {products.length} products
              {selectedCategory !== "All" && ` in ${selectedCategory}`}
              {selectedFit !== "All" && ` for ${selectedFit}`}
            </span>

            {(productSearch || selectedCategory !== "All" || selectedFit !== "All") && (
              <button
                onClick={clearProductFilters}
                className="font-semibold text-rose hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>

          {productsLoading && products.length === 0 && (
            <div className="mt-8 rounded-2xl border border-beige bg-white p-12 text-center">
              <Loader2 size={32} className="mx-auto animate-spin text-rose" />
              <p className="mt-4 text-sm font-medium text-deep">Loading products...</p>
            </div>
          )}

          {!productsLoading && filteredProducts.length === 0 && (
            <div className="mt-6 rounded-2xl border border-beige bg-white p-10 text-center">
              <Package size={38} className="mx-auto text-lilac" />
              <h4 className="mt-4 font-serif text-xl font-bold text-deep">
                {products.length === 0 ? "No products found" : "No matching products"}
              </h4>
              <p className="mt-2 text-sm text-ink/55">
                {products.length === 0
                  ? "Add your first product to the store."
                  : "Try another fit, category or search term."}
              </p>
              {(productSearch || selectedCategory !== "All" || selectedFit !== "All") && (
                <button
                  onClick={clearProductFilters}
                  className="mt-4 text-sm font-semibold text-rose hover:underline"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {filteredProducts.length > 0 && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/4.5] overflow-hidden bg-beige">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />

                    {product.badge && (
                      <span className="absolute left-3 top-3 rounded-full bg-blush px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-deep">
                        {product.badge}
                      </span>
                    )}

                    {product.isNew && (
                      <span className="absolute right-3 top-3 rounded-full bg-deep px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                        New
                      </span>
                    )}

                    {!product.isActive && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-rose">
                          INACTIVE PRODUCT
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-rose">
                          {product.brand}
                        </p>
                        <h4 className="mt-1 line-clamp-2 font-serif text-base font-bold text-deep">
                          {product.name}
                        </h4>
                      </div>
                      <span className="shrink-0 rounded-lg bg-beige px-2 py-1 text-[10px] font-semibold text-deep">
                        #{product.id}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-ink/50">
                      {product.category} · {product.fit === "Everyone" ? "All" : product.fit || "All"}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <span className="font-semibold text-deep">
                        {formatCurrency(product.price)}
                      </span>
                      <span className="text-xs text-ink/40 line-through">
                        {formatCurrency(product.originalPrice)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-beige pt-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-ink/40">Stock</p>
                        <p
                          className={`mt-1 text-sm font-bold ${
                            product.stock !== null && product.stock <= 5
                              ? "text-rose"
                              : "text-deep"
                          }`}
                        >
                          {product.stock ?? "Not set"}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditProduct(product)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-lilac px-3 py-2 text-xs font-semibold text-deep hover:bg-beige"
                        >
                          <Pencil size={14} /> Edit
                        </button>

                        <button
                          onClick={() => handleDeleteProduct(product)}
                          disabled={deletingProductId === product.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose/30 px-3 py-2 text-xs font-semibold text-rose hover:bg-blush/40 disabled:opacity-50"
                        >
                          {deletingProductId === product.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-beige pt-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-ink/40">
                          Store Visibility
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            product.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-rose/10 text-rose"
                          }`}
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleProductStatus(product)}
                        disabled={togglingProductId === product.id}
                        className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          product.isActive
                            ? "bg-rose/10 text-rose hover:bg-rose/20"
                            : "bg-green-100 text-green-700 hover:bg-green-200"
                        }`}
                      >
                        {togglingProductId === product.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Power size={14} />
                        )}
                        {product.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* PRODUCT ADD / EDIT FORM */}
      {showProductForm && (
        <div className="mt-7">
          <button
            onClick={() => {
              setShowProductForm(false);
              setEditingProductId(null);
              setProductsError("");
            }}
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-deep hover:text-rose"
          >
            <ArrowLeft size={17} /> Back to Products
          </button>

          <div className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
            <div className="bg-deep px-6 py-6 text-white sm:px-8">
              <p className="font-script text-xl text-blush">ZOVEN Catalogue</p>
              <h3 className="mt-1 font-serif text-2xl font-bold">
                {editingProductId ? "Edit Product" : "Add New Product"}
              </h3>
              <p className="mt-2 text-sm text-white/60">
                Enter the product information below.
              </p>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-6 p-6 sm:p-8">
              <div>
                <h4 className="font-serif text-lg font-bold text-deep">Basic Information</h4>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <label className="text-sm font-semibold text-deep">
                    Product Name *
                    <input
                      required
                      value={productForm.name}
                      onChange={(e) => updateProductForm("name", e.target.value)}
                      placeholder="Enter product name"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Category *
                    <input
                      required
                      value={productForm.category}
                      onChange={(e) => updateProductForm("category", e.target.value)}
                      placeholder="e.g. Apparel"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Brand *
                    <input
                      required
                      value={productForm.brand}
                      onChange={(e) => updateProductForm("brand", e.target.value)}
                      placeholder="Enter brand"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Fit *
                    <select
                      required
                      value={productForm.fit}
                      onChange={(e) => updateProductForm("fit", e.target.value)}
                      className={inputClass}
                    >
                      <option value="Men">Men</option>
                      <option value="Women">Women</option>
                      <option value="All">All</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="border-t border-beige pt-6">
                <h4 className="font-serif text-lg font-bold text-deep">Product Description</h4>
                <label className="mt-4 block text-sm font-semibold text-deep">
                  Description
                  <textarea
                    rows={5}
                    value={productForm.description}
                    onChange={(e) => updateProductForm("description", e.target.value)}
                    placeholder="Write a detailed description about this product..."
                    className={`${inputClass} resize-y leading-7`}
                  />
                </label>
              </div>

              <div className="border-t border-beige pt-6">
                <h4 className="font-serif text-lg font-bold text-deep">
                  Pricing & Inventory
                </h4>
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-sm font-semibold text-deep">
                    Selling Price (₹) *
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.price}
                      onChange={(e) => updateProductForm("price", e.target.value)}
                      placeholder="999"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Original Price (₹) *
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.originalPrice}
                      onChange={(e) => updateProductForm("originalPrice", e.target.value)}
                      placeholder="1499"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Stock Quantity
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={productForm.stock}
                      onChange={(e) => updateProductForm("stock", e.target.value)}
                      placeholder="25"
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-beige pt-6">
                <h4 className="font-serif text-lg font-bold text-deep">
                  Product Image & Labels
                </h4>

                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-deep">
                      Product Image *
                    </label>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <label
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-transparent bg-deep px-5 py-3 text-sm font-semibold text-white hover:bg-rose ${
                          uploadingImage ? "pointer-events-none opacity-60" : ""
                        }`}
                      >
                        {uploadingImage ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Image size={17} />
                        )}
                        {uploadingImage
                          ? "Uploading..."
                          : productForm.image
                            ? "Change Image"
                            : "Upload Image"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={handleImageUpload}
                        />
                      </label>

                      {productForm.image && (
                        <button
                          type="button"
                          onClick={() => updateProductForm("image", "")}
                          className="inline-flex items-center justify-center rounded-xl border border-rose/30 px-5 py-3 text-sm font-semibold text-rose hover:bg-blush/30"
                        >
                          Remove Image
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-ink/50">
                      JPG, PNG, WebP or GIF. Maximum 5 MB.
                    </p>

                    {productForm.image && (
                      <div className="mt-5 rounded-xl border border-beige bg-cream p-4">
                        <p className="mb-3 text-xs font-semibold text-ink/55">
                          Image Preview
                        </p>
                        <img
                          src={productForm.image}
                          alt="Product preview"
                          className="h-48 w-40 rounded-xl border border-beige bg-beige object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <label className="text-sm font-semibold text-deep">
                    Badge
                    <input
                      value={productForm.badge}
                      onChange={(e) => updateProductForm("badge", e.target.value)}
                      placeholder="Bestseller, Sale"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Tags
                    <input
                      value={productForm.tags}
                      onChange={(e) => updateProductForm("tags", e.target.value)}
                      placeholder="fashion, trending, summer"
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-beige pt-6">
                <h4 className="font-serif text-lg font-bold text-deep">Product Rating</h4>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <label className="text-sm font-semibold text-deep">
                    Rating (0–5)
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      value={productForm.rating}
                      onChange={(e) => updateProductForm("rating", e.target.value)}
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-semibold text-deep">
                    Number of Reviews
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={productForm.reviews}
                      onChange={(e) => updateProductForm("reviews", e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-lilac bg-beige/50 p-4">
                <input
                  type="checkbox"
                  checked={productForm.isNew}
                  onChange={(e) => updateProductForm("isNew", e.target.checked)}
                  className="h-4 w-4 accent-rose"
                />
                <span>
                  <span className="block text-sm font-semibold text-deep">
                    Mark as New Arrival
                  </span>
                  <span className="mt-1 block text-xs text-ink/50">
                    Enable the New label for this product.
                  </span>
                </span>
              </label>

              {productsError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose/30 bg-blush/20 p-4 text-sm text-deep">
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose" />
                  {productsError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-beige pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowProductForm(false);
                    setEditingProductId(null);
                    setProductsError("");
                  }}
                  className="rounded-xl border border-beige px-6 py-3 text-sm font-semibold text-deep hover:bg-beige"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingProduct || uploadingImage}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-deep px-6 py-3 text-sm font-semibold text-white hover:bg-rose disabled:opacity-60"
                >
                  {savingProduct || uploadingImage ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  {uploadingImage
                    ? "Uploading Image..."
                    : savingProduct
                      ? "Saving..."
                      : editingProductId
                        ? "Update Product"
                        : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
