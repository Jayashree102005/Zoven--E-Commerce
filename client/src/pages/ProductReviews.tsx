
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Star,
  Edit3,
  Send,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

type Review = {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  review: string;
  customerName: string;
  createdAt: string;
  updatedAt: string;
};

type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
};

type Props = {
  productId: string;
  onSummaryChange?: (summary: ReviewSummary) => void;
};

const ProductReviews = ({ productId, onSummaryChange }: Props) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    averageRating: 0,
    totalReviews: 0,
  });

  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [myReview, setMyReview] = useState<Review | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Review filter and sorting
  const [selectedRating, setSelectedRating] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [searchText, setSearchText] = useState("");

  const fetchReviews = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/reviews/${productId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load reviews");
      }

      setReviews(data.reviews || []);

      const nextSummary = {
        averageRating: Number(data.averageRating || 0),
        totalReviews: Number(data.totalReviews || 0),
      };

      setSummary(nextSummary);
      onSummaryChange?.(nextSummary);
    } catch (err) {
      console.error("Fetch reviews error:", err);
      setError("Unable to load reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchMyReview = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setMyReview(null);
      setEditing(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/reviews/${productId}/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data.review) {
        setMyReview(data.review);
        setRating(data.review.rating);
        setReviewText(data.review.review);
        setEditing(true);
      } else {
        setMyReview(null);
        setEditing(false);
        setRating(5);
        setReviewText("");
      }
    } catch (err) {
      console.error("Fetch my review error:", err);
    }
  };

  useEffect(() => {
    setMessage("");
    setError("");
    setMyReview(null);
    setReviewText("");
    setRating(5);
    setEditing(false);
    setSelectedRating("all");
    setSortBy("newest");
    setSearchText("");

    fetchReviews();
    fetchMyReview();
  }, [productId]);

  const handleSubmit = async () => {
    setMessage("");
    setError("");

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please login to write a product review.");
      return;
    }

    if (!reviewText.trim()) {
      setError("Please write your review.");
      return;
    }

    if (reviewText.trim().length > 2000) {
      setError("Review cannot exceed 2000 characters.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          rating,
          review: reviewText.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review");
      }

      setMessage(
        myReview
          ? "Your review has been updated successfully!"
          : "Your review has been submitted successfully!"
      );

      setMyReview(data.review);
      setEditing(true);

      await fetchReviews();
      await fetchMyReview();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredReviews = useMemo(() => {
    let result = [...reviews];

    // Filter by star rating
    if (selectedRating !== "all") {
      result = result.filter(
        (item) => item.rating === Number(selectedRating)
      );
    }

    // Search review text and customer name
    const search = searchText.trim().toLowerCase();

    if (search) {
      result = result.filter(
        (item) =>
          (item.review || "").toLowerCase().includes(search) ||
          (item.customerName || "").toLowerCase().includes(search)
      );
    }

    // Sort reviews
    result.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
          );

        case "highest":
          return b.rating - a.rating;

        case "lowest":
          return a.rating - b.rating;

        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
      }
    });

    return result;
  }, [reviews, selectedRating, sortBy, searchText]);

  const clearFilters = () => {
    setSelectedRating("all");
    setSortBy("newest");
    setSearchText("");
  };

  const hasActiveFilters =
    selectedRating !== "all" ||
    sortBy !== "newest" ||
    searchText.trim() !== "";

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const renderStars = (value: number, size = 16) => (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= value
              ? "fill-amber-500 text-amber-500"
              : "text-[#DCD4C7]"
          }
        />
      ))}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E8E0D3] bg-white p-6">
          <p className="text-5xl font-bold text-[#1F4D3A]">
            {summary.averageRating.toFixed(1)}
          </p>

          <div className="mt-3">
            {renderStars(Math.round(summary.averageRating), 18)}
          </div>

          <p className="mt-3 text-xs text-[#1F2A24]/55">
            Based on {summary.totalReviews.toLocaleString("en-IN")} customer
            reviews
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E0D3] bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#1F4D3A]">
              {editing ? "Edit your review" : "Write a review"}
            </h3>

            {myReview && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#2E7D4F]">
                <Check size={13} />
                Your review
              </span>
            )}
          </div>

          {!localStorage.getItem("token") ? (
            <div className="mt-4">
              <p className="text-sm leading-6 text-[#1F2A24]/65">
                Login to share your experience and rate this product.
              </p>

              <a
                href="/login"
                className="mt-4 inline-flex rounded-full bg-[#1F4D3A] px-6 py-3 text-sm font-bold text-white hover:bg-[#173A2C]"
              >
                Login to review
              </a>
            </div>
          ) : (
            <>
              <p className="mt-4 text-sm font-semibold text-[#1F2A24]/70">
                Your rating
              </p>

              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={rating === star}
                    className="transition hover:scale-110"
                  >
                    <Star
                      size={29}
                      className={
                        star <= rating
                          ? "fill-amber-500 text-amber-500"
                          : "text-[#DCD4C7]"
                      }
                    />
                  </button>
                ))}
              </div>

              <p className="mt-2 text-xs text-[#1F2A24]/55">
                {rating} out of 5 stars
              </p>

              <label
                htmlFor="product-review"
                className="mt-5 block text-sm font-semibold text-[#1F2A24]/70"
              >
                Your experience
              </label>

              <textarea
                id="product-review"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                maxLength={2000}
                rows={5}
                placeholder="What did you like or dislike about this product?"
                className="mt-2 w-full resize-y rounded-2xl border border-[#DCD4C7] bg-[#FBF7F0] p-4 text-sm outline-none transition focus:border-[#1F4D3A]"
              />

              <p className="mt-1 text-right text-[11px] text-[#1F2A24]/40">
                {reviewText.length}/2000
              </p>

              {message && (
                <p className="mt-3 text-sm font-semibold text-[#2E7D4F]">
                  {message}
                </p>
              )}

              {error && (
                <p className="mt-3 text-sm font-semibold text-red-600">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !reviewText.trim()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#1F4D3A] py-3.5 text-sm font-bold text-white transition hover:bg-[#173A2C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  "Please wait..."
                ) : editing ? (
                  <>
                    <Edit3 size={16} />
                    Update review
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Submit review
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-[#1F4D3A]">
              Customer reviews
            </h3>

            <p className="mt-1 text-xs text-[#1F2A24]/50">
              Showing {filteredReviews.length} of {summary.totalReviews} reviews
            </p>
          </div>

          <span className="text-xs text-[#1F2A24]/50">
            {summary.totalReviews} total reviews
          </span>
        </div>

        {/* Review search */}
        <div className="mb-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#E8E0D3] bg-white px-4 py-3 focus-within:border-[#1F4D3A]">
            <Search size={18} className="shrink-0 text-[#8B9489]" />

            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search reviews or customer names..."
              className="w-full bg-transparent text-sm text-[#1F2A24] outline-none placeholder:text-[#1F2A24]/35"
            />

            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText("")}
                aria-label="Clear search"
                className="text-[#8B9489] hover:text-[#1F4D3A]"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        {/* Filters and sorting */}
        <div className="mb-5 rounded-2xl border border-[#E8E0D3] bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={17} className="text-[#1F4D3A]" />

            <h4 className="text-sm font-bold text-[#1F4D3A]">
              Filter & Sort Reviews
            </h4>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-xs font-semibold text-[#9A665B] hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="review-rating-filter"
                className="mb-2 block text-xs font-semibold text-[#1F2A24]/65"
              >
                Filter by rating
              </label>

              <select
                id="review-rating-filter"
                value={selectedRating}
                onChange={(e) => setSelectedRating(e.target.value)}
                className="w-full rounded-xl border border-[#E8E0D3] bg-[#FBF7F0] px-3 py-3 text-sm text-[#1F2A24] outline-none focus:border-[#1F4D3A]"
              >
                <option value="all">All ratings</option>
                <option value="5">★★★★★ - 5 Stars</option>
                <option value="4">★★★★ - 4 Stars</option>
                <option value="3">★★★ - 3 Stars</option>
                <option value="2">★★ - 2 Stars</option>
                <option value="1">★ - 1 Star</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="review-sort"
                className="mb-2 block text-xs font-semibold text-[#1F2A24]/65"
              >
                Sort reviews by
              </label>

              <select
                id="review-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-[#E8E0D3] bg-[#FBF7F0] px-3 py-3 text-sm text-[#1F2A24] outline-none focus:border-[#1F4D3A]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#E8E0D3] bg-white p-8 text-center text-sm text-[#1F2A24]/55">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E0D3] bg-white p-8 text-center">
            <Star size={32} className="mx-auto text-[#9DB89A]" />

            <h4 className="mt-3 font-bold text-[#1F4D3A]">
              No reviews yet
            </h4>

            <p className="mt-2 text-sm text-[#1F2A24]/55">
              Be the first to share your experience with this product.
            </p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E0D3] bg-white p-8 text-center">
            <Search size={30} className="mx-auto text-[#9DB89A]" />

            <h4 className="mt-3 font-bold text-[#1F4D3A]">
              No matching reviews found
            </h4>

            <p className="mt-2 text-sm text-[#1F2A24]/55">
              Try changing your search or review filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-full bg-[#1F4D3A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173A2C]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E8E0D3] bg-white p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EBC3BC]/50 text-sm font-bold text-[#1F4D3A]">
                    {(item.customerName || "C").charAt(0).toUpperCase()}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#1F2A24]">
                      {item.customerName || "Customer"}
                    </p>

                    <p className="mt-1 text-[11px] text-[#1F2A24]/50">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>

                  {myReview?.id === item.id && (
                    <span className="rounded-full bg-[#EAF3E9] px-3 py-1 text-[10px] font-bold text-[#2E7D4F]">
                      Your review
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  {renderStars(item.rating, 15)}
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#1F2A24]/70">
                  {item.review}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductReviews;
