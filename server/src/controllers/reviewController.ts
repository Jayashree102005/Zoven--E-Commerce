
import { Request, Response } from "express";
import pool from "../config/db";

// ==========================================
// CUSTOMER: ADD OR UPDATE PRODUCT REVIEW
// Only customers with a DELIVERED order
// containing this product can submit reviews.
// ==========================================

export const addOrUpdateReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId, rating, review } = req.body;

    if (!userId || req.user?.role !== "CUSTOMER") {
      res.status(403).json({
        message: "Only logged-in customers can submit reviews.",
      });
      return;
    }

    if (
      !productId ||
      rating === undefined ||
      typeof review !== "string" ||
      !review.trim()
    ) {
      res.status(400).json({
        message: "Product, rating and review are required.",
      });
      return;
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      res.status(400).json({
        message: "Rating must be between 1 and 5.",
      });
      return;
    }

    const cleanReview = review.trim();

    if (cleanReview.length > 2000) {
      res.status(400).json({
        message: "Review cannot exceed 2000 characters.",
      });
      return;
    }

    const cleanProductId = String(productId).trim();

    // Verify that this customer has a DELIVERED order
    // containing the requested product.
    const deliveredOrder = await pool.query(
      `SELECT 1
       FROM orders o
       INNER JOIN order_items oi
         ON oi."orderId" = o.id
       WHERE o."userId" = $1
         AND oi."productId" = $2
         AND UPPER(o.status::text) = 'DELIVERED'
       LIMIT 1`,
      [userId, cleanProductId]
    );

    if (deliveredOrder.rows.length === 0) {
      res.status(403).json({
        message:
          "You can review this product only after it has been delivered to you.",
      });
      return;
    }

    // Insert a new review or update the customer's existing review.
    const result = await pool.query(
      `INSERT INTO product_reviews
        ("productId", "userId", rating, review)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT ("productId", "userId")
       DO UPDATE SET
         rating = EXCLUDED.rating,
         review = EXCLUDED.review,
         "updatedAt" = NOW()
       RETURNING *`,
      [cleanProductId, userId, numericRating, cleanReview]
    );

    res.status(200).json({
      message: "Review submitted successfully.",
      review: result.rows[0],
    });
  } catch (error) {
    console.error("Add/update review error:", error);

    res.status(500).json({
      message: "Failed to submit review.",
    });
  }
};

// ==========================================
// PUBLIC: GET REVIEWS FOR A PRODUCT
// ==========================================

export const getProductReviews = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;

    const result = await pool.query(
      `SELECT
          pr.id,
          pr."productId",
          pr."userId",
          pr.rating,
          pr.review,
          pr."createdAt",
          pr."updatedAt",
          u.name AS "customerName"
       FROM product_reviews pr
       JOIN "User" u ON u.id = pr."userId"
       WHERE pr."productId" = $1
       ORDER BY pr."createdAt" DESC`,
      [String(productId)]
    );

    const summary = await pool.query(
      `SELECT
          COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS "averageRating",
          COUNT(*) AS "totalReviews"
       FROM product_reviews
       WHERE "productId" = $1`,
      [String(productId)]
    );

    res.status(200).json({
      reviews: result.rows,
      averageRating: Number(summary.rows[0].averageRating),
      totalReviews: Number(summary.rows[0].totalReviews),
    });
  } catch (error) {
    console.error("Get product reviews error:", error);

    res.status(500).json({
      message: "Failed to fetch product reviews.",
    });
  }
};

// ==========================================
// CUSTOMER: GET OWN REVIEW FOR A PRODUCT
// ==========================================

export const getMyProductReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;

    if (!userId || req.user?.role !== "CUSTOMER") {
      res.status(403).json({
        message: "Customer access required.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT *
       FROM product_reviews
       WHERE "productId" = $1
         AND "userId" = $2`,
      [String(productId), userId]
    );

    res.status(200).json({
      review: result.rows[0] || null,
    });
  } catch (error) {
    console.error("Get my review error:", error);

    res.status(500).json({
      message: "Failed to fetch your review.",
    });
  }
};

// ==========================================
// ADMIN: GET ALL PRODUCT REVIEWS
// ==========================================

export const getAllReviewsForAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT
          pr.id,
          pr."productId",
          pr."userId",
          pr.rating,
          pr.review,
          pr."createdAt",
          pr."updatedAt",
          u.name AS "customerName",
          p.name AS "productName",
          p.image AS "productImage"
       FROM product_reviews pr
       LEFT JOIN "User" u ON u.id = pr."userId"
       LEFT JOIN products p ON p.id::text = pr."productId"
       ORDER BY pr."createdAt" DESC`
    );

    const summary = await pool.query(
      `SELECT
          COUNT(*) AS "totalReviews",
          COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS "averageRating"
       FROM product_reviews`
    );

    res.status(200).json({
      reviews: result.rows,
      totalReviews: Number(summary.rows[0].totalReviews),
      averageRating: Number(summary.rows[0].averageRating),
    });
  } catch (error) {
    console.error("Admin get all reviews error:", error);

    res.status(500).json({
      message: "Failed to fetch reviews.",
    });
  }
};

// ==========================================
// ADMIN: DELETE PRODUCT REVIEW
// ==========================================

export const deleteReviewByAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { reviewId } = req.params;

    const result = await pool.query(
      `DELETE FROM product_reviews
       WHERE id = $1
       RETURNING id`,
      [reviewId]
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        message: "Review not found.",
      });
      return;
    }

    res.status(200).json({
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("Admin delete review error:", error);

    res.status(500).json({
      message: "Failed to delete review.",
    });
  }
};
