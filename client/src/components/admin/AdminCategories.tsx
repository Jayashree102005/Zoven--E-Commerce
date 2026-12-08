import type { ChangeEvent, FormEvent } from "react";
import {
  AlertCircle, ArrowLeft, Image, Layers, Loader2, Pencil, Plus,
  RefreshCw, Save, Search, ShieldCheck, Trash2, X,
} from "lucide-react";

export type Category = {
  id: number;
  name: string;
  description: string;
  image: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CategoryFormData = {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
  displayOrder: string;
};

type AdminCategoriesProps = {
  adminCategories: Category[];
  categoriesLoading: boolean;
  categoriesError: string;
  setCategoriesError: (value: string) => void;
  categoryMessage: string;
  setCategoryMessage: (value: string) => void;
  categorySearch: string;
  setCategorySearch: (value: string) => void;
  filteredAdminCategories: Category[];
  showCategoryForm: boolean;
  setShowCategoryForm: (value: boolean) => void;
  editingCategoryId: number | null;
  setEditingCategoryId: (value: number | null) => void;
  categoryForm: CategoryFormData;
  updateCategoryForm: (field: keyof CategoryFormData, value: string | boolean) => void;
  inputClass: string;
  uploadingCategoryImage: boolean;
  savingCategory: boolean;
  deletingCategoryId: number | null;
  fetchCategories: () => void | Promise<void>;
  openAddCategory: () => void;
  openEditCategory: (category: Category) => void;
  handleDeleteCategory: (category: Category) => void | Promise<void>;
  handleCategoryImageUpload: (event: ChangeEvent<HTMLInputElement>) => void | Promise<void>;
  handleCategorySubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

const AdminCategories = ({
  adminCategories, categoriesLoading, categoriesError, setCategoriesError,
  categoryMessage, setCategoryMessage, categorySearch, setCategorySearch,
  filteredAdminCategories, showCategoryForm, setShowCategoryForm,
  editingCategoryId, setEditingCategoryId, categoryForm, updateCategoryForm,
  inputClass, uploadingCategoryImage, savingCategory, deletingCategoryId,
  fetchCategories, openAddCategory, openEditCategory, handleDeleteCategory,
  handleCategoryImageUpload, handleCategorySubmit,
}: AdminCategoriesProps) => {
  return (
    <>
            <div>
              <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white sm:p-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-lilac/15" />
                <div className="relative z-10">
                  <p className="font-script text-2xl text-blush">ZOVEN Store</p>
                  <h3 className="mt-2 font-serif text-3xl font-bold">Category Management</h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
                    Create, edit and organize your product categories. Upload category images and control their visibility in your store.
                  </p>
                </div>
              </div>

              {categoryMessage && (
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-lilac bg-beige p-4 text-sm font-medium text-deep">
                  <ShieldCheck size={19} className="text-rose" />
                  <span className="flex-1">{categoryMessage}</span>
                  <button onClick={() => setCategoryMessage("")} aria-label="Dismiss message">
                    <X size={17} />
                  </button>
                </div>
              )}

              {categoriesError && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose/30 bg-blush/20 p-4">
                  <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-deep">Category operation failed</p>
                    <p className="mt-1 break-words text-xs leading-6 text-ink/65">{categoriesError}</p>
                    {categoriesError.toLowerCase().includes("product") && (
                      <p className="mt-2 text-xs font-medium text-deep">
                        Products are using this category. Deactivate it instead of deleting it.
                      </p>
                    )}
                  </div>
                  <button onClick={() => setCategoriesError("")} aria-label="Close error">
                    <X size={17} />
                  </button>
                </div>
              )}

              {!showCategoryForm && (
                <>
                  <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-deep">All Categories</h3>
                      <p className="mt-1 text-sm text-ink/55">
                        {adminCategories.length} categories in your database
                      </p>
                    </div>
                    <button
                      onClick={openAddCategory}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-deep px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose"
                    >
                      <Plus size={18} /> Add New Category
                    </button>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
                      <input
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        placeholder="Search categories by name, description or ID..."
                        className="w-full rounded-xl border border-beige bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-rose focus:ring-2 focus:ring-blush"
                      />
                    </div>
                    <button
                      onClick={fetchCategories}
                      disabled={categoriesLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-lilac bg-white px-5 py-3 text-sm font-semibold text-deep hover:bg-beige disabled:opacity-60"
                    >
                      <RefreshCw size={16} className={categoriesLoading ? "animate-spin" : ""} />
                      Refresh
                    </button>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/50">
                    <span>
                      Showing {filteredAdminCategories.length} of {adminCategories.length} categories
                    </span>
                    {categorySearch && (
                      <button
                        onClick={() => setCategorySearch("")}
                        className="font-semibold text-rose hover:underline"
                      >
                        Clear Search
                      </button>
                    )}
                  </div>

                  {categoriesLoading && adminCategories.length === 0 && (
                    <div className="mt-8 rounded-2xl border border-beige bg-white p-12 text-center">
                      <Loader2 size={32} className="mx-auto animate-spin text-rose" />
                      <p className="mt-4 text-sm font-medium text-deep">Loading categories...</p>
                    </div>
                  )}

                  {!categoriesLoading && filteredAdminCategories.length === 0 && (
                    <div className="mt-6 rounded-2xl border border-beige bg-white p-10 text-center">
                      <Layers size={38} className="mx-auto text-lilac" />
                      <h4 className="mt-4 font-serif text-xl font-bold text-deep">
                        {adminCategories.length === 0 ? "No categories found" : "No matching categories"}
                      </h4>
                      <p className="mt-2 text-sm text-ink/55">
                        {adminCategories.length === 0
                          ? "Create your first product category."
                          : "Try another category name or description."}
                      </p>
                      {adminCategories.length === 0 && (
                        <button
                          onClick={openAddCategory}
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-deep px-5 py-3 text-sm font-semibold text-white hover:bg-rose"
                        >
                          <Plus size={17} /> Add Category
                        </button>
                      )}
                    </div>
                  )}

                  {filteredAdminCategories.length > 0 && (
                    <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredAdminCategories.map((category) => (
                        <div
                          key={category.id}
                          className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                        >
                          <div className="relative aspect-[16/9] overflow-hidden bg-beige">
                            {category.image ? (
                              <img
                                src={category.image}
                                alt={category.name}
                                loading="lazy"
                                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center text-deep/40">
                                <Image size={38} />
                                <p className="mt-2 text-xs font-medium">No category image</p>
                              </div>
                            )}
                            <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${category.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-rose/20 text-rose"
                              }`}>
                              {category.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>

                          <div className="p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="font-serif text-lg font-bold text-deep">
                                  {category.name}
                                </h4>
                                <p className="mt-1 text-xs text-ink/40">
                                  Category ID: #{category.id}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-lg bg-beige px-3 py-1.5 text-xs font-semibold text-deep">
                                Order {category.displayOrder}
                              </span>
                            </div>

                            <p className="mt-3 min-h-10 text-sm leading-6 text-ink/55">
                              {category.description || "No description added."}
                            </p>

                            <div className="mt-5 flex items-center gap-2 border-t border-beige pt-4">
                              <button
                                onClick={() => openEditCategory(category)}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-lilac px-3 py-2.5 text-xs font-semibold text-deep transition hover:bg-beige"
                              >
                                <Pencil size={14} /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(category)}
                                disabled={deletingCategoryId === category.id}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose/30 px-3 py-2.5 text-xs font-semibold text-rose transition hover:bg-blush/40 disabled:opacity-50"
                              >
                                {deletingCategoryId === category.id
                                  ? <Loader2 size={14} className="animate-spin" />
                                  : <Trash2 size={14} />}
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ADD / EDIT CATEGORY FORM */}
              {showCategoryForm && (
                <div className="mt-7">
                  <button
                    onClick={() => {
                      setShowCategoryForm(false);
                      setEditingCategoryId(null);
                      setCategoriesError("");
                    }}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-deep hover:text-rose"
                  >
                    <ArrowLeft size={17} /> Back to Categories
                  </button>

                  <div className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
                    <div className="bg-deep px-6 py-6 text-white sm:px-8">
                      <p className="font-script text-xl text-blush">ZOVEN Catalogue</p>
                      <h3 className="mt-1 font-serif text-2xl font-bold">
                        {editingCategoryId ? "Edit Category" : "Add New Category"}
                      </h3>
                      <p className="mt-2 text-sm text-white/60">
                        Enter the category information below.
                      </p>
                    </div>

                    <form onSubmit={handleCategorySubmit} className="space-y-6 p-6 sm:p-8">
                      <div>
                        <h4 className="font-serif text-lg font-bold text-deep">Basic Information</h4>
                        <div className="mt-4 grid gap-5 sm:grid-cols-2">
                          <label className="text-sm font-semibold text-deep">
                            Category Name *
                            <input
                              required
                              maxLength={100}
                              value={categoryForm.name}
                              onChange={(e) => updateCategoryForm("name", e.target.value)}
                              placeholder="e.g. Apparel"
                              className={inputClass}
                            />
                          </label>
                          <label className="text-sm font-semibold text-deep">
                            Display Order
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={categoryForm.displayOrder}
                              onChange={(e) => updateCategoryForm("displayOrder", e.target.value)}
                              placeholder="1"
                              className={inputClass}
                            />
                          </label>
                        </div>

                        <label className="mt-5 block text-sm font-semibold text-deep">
                          Description
                          <textarea
                            rows={4}
                            maxLength={500}
                            value={categoryForm.description}
                            onChange={(e) => updateCategoryForm("description", e.target.value)}
                            placeholder="Describe this product category..."
                            className={`${inputClass} resize-y leading-7`}
                          />
                        </label>
                      </div>

                      <div className="border-t border-beige pt-6">
                        <h4 className="font-serif text-lg font-bold text-deep">Category Image</h4>
                        <div className="mt-4">
                          <div className="flex flex-wrap items-center gap-3">
                            <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-transparent bg-deep px-5 py-3 text-sm font-semibold text-white hover:bg-rose ${uploadingCategoryImage ? "pointer-events-none opacity-60" : ""
                              }`}>
                              {uploadingCategoryImage
                                ? <Loader2 size={17} className="animate-spin" />
                                : <Image size={17} />}
                              {uploadingCategoryImage
                                ? "Uploading..."
                                : categoryForm.image ? "Change Image" : "Upload Image"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                disabled={uploadingCategoryImage}
                                onChange={handleCategoryImageUpload}
                              />
                            </label>

                            {categoryForm.image && (
                              <button
                                type="button"
                                onClick={() => updateCategoryForm("image", "")}
                                className="inline-flex items-center justify-center rounded-xl border border-rose/30 px-5 py-3 text-sm font-semibold text-rose hover:bg-blush/30"
                              >
                                Remove Image
                              </button>
                            )}
                          </div>

                          <p className="mt-2 text-xs text-ink/50">
                            JPG, PNG, WebP or GIF. Maximum 5 MB.
                          </p>

                          {categoryForm.image && (
                            <div className="mt-5 rounded-xl border border-beige bg-cream p-4">
                              <p className="mb-3 text-xs font-semibold text-ink/55">Image Preview</p>
                              <img
                                src={categoryForm.image}
                                alt="Category preview"
                                className="h-48 w-full max-w-sm rounded-xl border border-beige bg-beige object-cover"
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-lilac bg-beige/50 p-4">
                        <input
                          type="checkbox"
                          checked={categoryForm.isActive}
                          onChange={(e) => updateCategoryForm("isActive", e.target.checked)}
                          className="h-4 w-4 accent-rose"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-deep">
                            Active Category
                          </span>
                          <span className="mt-1 block text-xs text-ink/50">
                            Active categories can be displayed in your store.
                          </span>
                        </span>
                      </label>

                      {categoriesError && (
                        <div className="flex items-start gap-2 rounded-xl border border-rose/30 bg-blush/20 p-4 text-sm text-deep">
                          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose" />
                          <span>{categoriesError}</span>
                        </div>
                      )}

                      <div className="flex flex-col-reverse gap-3 border-t border-beige pt-6 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setShowCategoryForm(false);
                            setEditingCategoryId(null);
                            setCategoriesError("");
                          }}
                          className="rounded-xl border border-beige px-6 py-3 text-sm font-semibold text-deep hover:bg-beige"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingCategory || uploadingCategoryImage}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-deep px-6 py-3 text-sm font-semibold text-white hover:bg-rose disabled:opacity-60"
                        >
                          {savingCategory || uploadingCategoryImage
                            ? <Loader2 size={17} className="animate-spin" />
                            : <Save size={17} />}
                          {uploadingCategoryImage
                            ? "Uploading Image..."
                            : savingCategory
                              ? "Saving..."
                              : editingCategoryId
                                ? "Update Category"
                                : "Save Category"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>

    </>
  );
};

export default AdminCategories;
