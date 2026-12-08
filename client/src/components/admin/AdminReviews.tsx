
import { useMemo, useState } from "react";
import {
  Star,
  Search,
  RefreshCw,
  Trash2,
  MessageSquare,
  Users,
  SlidersHorizontal,
  ArrowUpDown,
  Package,
  CalendarDays,
} from "lucide-react";

export type AdminReview = {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  review: string;
  createdAt: string;
  updatedAt: string;
  customerName: string | null;
  productName: string | null;
  productImage: string | null;
};

type AdminReviewsProps = {
  reviews: AdminReview[];
  totalReviews: number;
  averageRating: number;
  loading: boolean;
  error: string;
  deletingReviewId: string | null;
  onRefresh: () => void;
  onDelete: (review: AdminReview) => void;
};

const AdminReviews = ({
  reviews,
  totalReviews,
  averageRating,
  loading,
  error,
  deletingReviewId,
  onRefresh,
  onDelete,
}: AdminReviewsProps) => {
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const filteredReviews = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return [...reviews]
      .filter((item) => {
        const matchesSearch =
          !searchText ||
          String(item.customerName || "").toLowerCase().includes(searchText) ||
          String(item.productName || "").toLowerCase().includes(searchText) ||
          String(item.review || "").toLowerCase().includes(searchText);

        const matchesRating =
          ratingFilter === "ALL" ||
          item.rating === Number(ratingFilter);

        return matchesSearch && matchesRating;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();

        return sortOrder === "newest"
          ? dateB - dateA
          : dateA - dateB;
      });
  }, [reviews, search, ratingFilter, sortOrder]);

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={15}
          className={
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-gray-200"
          }
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-ink/60">
        {rating}/5
      </span>
    </div>
  );

  return (
    <div className="space-y-7">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-script text-2xl text-rose">Customer Feedback</p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-deep sm:text-3xl">
            Reviews Management
          </h2>
          <p className="mt-2 text-sm text-ink/55">
            Monitor customer feedback and manage product reviews.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-beige bg-white px-4 py-3 text-sm font-semibold text-deep transition hover:bg-beige disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Reviews
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-beige bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-ink/55">
                Total Reviews
              </p>
              <p className="mt-3 font-serif text-3xl font-bold text-deep">
                {loading ? "..." : totalReviews.toLocaleString("en-IN")}
              </p>
              <p className="mt-2 text-xs text-ink/40">
                Customer product feedback
              </p>
            </div>
            <div className="rounded-2xl bg-blush/60 p-4 text-rose">
              <MessageSquare size={25} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-beige bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-ink/55">
                Average Rating
              </p>
              <div className="mt-3 flex items-center gap-2">
                <p className="font-serif text-3xl font-bold text-deep">
                  {loading ? "..." : averageRating.toFixed(1)}
                </p>
                <span className="text-sm text-ink/45">/ 5.0</span>
              </div>
              <p className="mt-2 text-xs text-ink/40">
                Overall customer satisfaction
              </p>
            </div>
            <div className="rounded-2xl bg-amber-100 p-4 text-amber-500">
              <Star size={25} className="fill-amber-400" />
            </div>
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-beige bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-rose" />
          <h3 className="font-semibold text-deep">Search and Filters</h3>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or product..."
              className="w-full rounded-xl border border-beige bg-cream py-3 pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-rose focus:ring-2 focus:ring-blush"
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(event) => setRatingFilter(event.target.value)}
            className="w-full rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none focus:border-rose focus:ring-2 focus:ring-blush"
          >
            <option value="ALL">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>

          <div className="relative">
            <ArrowUpDown
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40"
            />
            <select
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(event.target.value as "newest" | "oldest")
              }
              className="w-full rounded-xl border border-beige bg-cream py-3 pl-10 pr-4 text-sm text-ink outline-none focus:border-rose focus:ring-2 focus:ring-blush"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink/50">
            Showing{" "}
            <span className="font-semibold text-deep">
              {filteredReviews.length}
            </span>{" "}
            of {reviews.length} loaded reviews
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRatingFilter("ALL");
              setSortOrder("newest");
            }}
            className="text-xs font-semibold text-rose transition hover:text-deep"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-rose/30 bg-blush/20 p-4 text-sm text-ink">
          {error}
        </div>
      )}

      {/* REVIEWS LIST */}
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-deep">
              Customer Reviews
            </h3>
            <p className="mt-1 text-xs text-ink/45">
              Review details submitted by your customers.
            </p>
          </div>
          <span className="rounded-full bg-beige px-3 py-1.5 text-xs font-semibold text-deep">
            {filteredReviews.length} Reviews
          </span>
        </div>

        {loading && reviews.length === 0 ? (
          <div className="rounded-2xl border border-beige bg-white p-12 text-center">
            <RefreshCw size={28} className="mx-auto animate-spin text-rose" />
            <p className="mt-3 text-sm text-ink/55">
              Loading customer reviews...
            </p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-2xl border border-beige bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-beige text-rose">
              <MessageSquare size={25} />
            </div>
            <h4 className="mt-4 font-serif text-lg font-bold text-deep">
              No reviews found
            </h4>
            <p className="mt-2 text-sm text-ink/50">
              {reviews.length === 0
                ? "Customer reviews will appear here when submitted."
                : "Try changing your search or filter settings."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start">
                  {/* PRODUCT IMAGE */}
                  <div className="flex shrink-0 items-center gap-3 lg:block">
                    <div className="h-20 w-20 overflow-hidden rounded-xl bg-cream">
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName || "Product"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ink/30">
                          <Package size={26} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 lg:hidden">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-ink/40">
                        Product
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-semibold text-deep">
                        {item.productName || "Product unavailable"}
                      </p>
                    </div>
                  </div>

                  {/* REVIEW CONTENT */}
                  <div className="min-w-0 flex-1">
                    <div className="hidden lg:block">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-ink/40">
                        Product
                      </p>
                      <p className="mt-1 font-semibold text-deep">
                        {item.productName || "Product unavailable"}
                      </p>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                      {renderStars(item.rating)}
                      <span className="inline-flex items-center gap-1.5 text-xs text-ink/45">
                        <CalendarDays size={13} />
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-ink/75">
                      {item.review}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-beige pt-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blush/60 text-rose">
                        <Users size={15} />
                      </div>
                      <div>
                        <p className="text-[11px] text-ink/40">
                          Reviewed by
                        </p>
                        <p className="text-sm font-semibold text-deep">
                          {item.customerName || "Customer unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* DELETE ACTION */}
                  <div className="flex shrink-0 justify-end lg:pl-2">
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      disabled={deletingReviewId === item.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose/20 bg-blush/30 px-4 py-2.5 text-xs font-semibold text-rose transition hover:bg-rose hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingReviewId === item.id ? (
                        <RefreshCw size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                      {deletingReviewId === item.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReviews;
