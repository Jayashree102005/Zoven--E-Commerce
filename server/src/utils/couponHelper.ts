import { Pool, PoolClient } from "pg";

export type CouponItemInput = {
  id: number | string;
  category?: string | null;
  fit?: string | null;
  lineTotal: number;
};

type CmsCouponConfig = {
  code?: string;
  minimumOrder?: number;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  isActive?: boolean;
  eligibleProductIds?: number[] | null;
  eligibleCategories?: string[];
  eligibleGenders?: string[];
};

export type CouponValidationResult =
  | {
      valid: true;
      code: string;
      discount: number;
      discountType: "percentage" | "fixed";
      discountValue: number;
      message: string;
    }
  | {
      valid: false;
      message: string;
    };

export async function validateAndCalculateCoupon(
  db: Pool | PoolClient,
  couponCode: string | undefined | null,
  items: CouponItemInput[],
  subtotal: number
): Promise<CouponValidationResult> {
  const normalizedInput = String(couponCode || "").trim().toUpperCase();

  if (!normalizedInput) {
    return { valid: false, message: "Please enter a coupon code." };
  }

  const cmsResult = await db.query(
    `SELECT content FROM homepage_cms WHERE id = 1`
  );

  const coupon: CmsCouponConfig | undefined =
    cmsResult.rows[0]?.content?.coupon;

  if (!coupon || !coupon.code) {
    return { valid: false, message: "Invalid coupon code." };
  }

  if (coupon.isActive === false) {
    return { valid: false, message: "This coupon is currently inactive." };
  }

  const configuredCode = String(coupon.code).trim().toUpperCase();

  if (normalizedInput !== configuredCode) {
    return { valid: false, message: "Invalid coupon code." };
  }

  const now = Date.now();

  if (coupon.startDate) {
    const startMs = new Date(`${coupon.startDate}T00:00:00`).getTime();
    if (Number.isFinite(startMs) && now < startMs) {
      return { valid: false, message: "This coupon is not active yet." };
    }
  }

  if (coupon.endDate) {
    const endMs = new Date(`${coupon.endDate}T23:59:59.999`).getTime();
    if (Number.isFinite(endMs) && now > endMs) {
      return { valid: false, message: "This coupon has expired." };
    }
  }

  const usageLimit = Number(coupon.usageLimit || 0);
  if (usageLimit > 0) {
    const usageResult = coupon.startDate
      ? await db.query(
          `SELECT COUNT(*)::int AS count FROM orders WHERE discount > 0 AND "createdAt" >= $1::timestamptz`,
          [`${coupon.startDate}T00:00:00.000Z`]
        )
      : await db.query(
          `SELECT COUNT(*)::int AS count FROM orders WHERE discount > 0`
        );

    const usedCount = Number(usageResult.rows[0]?.count || 0);
    if (usedCount >= usageLimit) {
      return {
        valid: false,
        message: "This coupon has reached its usage limit.",
      };
    }
  }

  const eligibleIds = Array.isArray(coupon.eligibleProductIds)
    ? coupon.eligibleProductIds.map((id) => Number(id))
    : [];
  const eligibleCategories = Array.isArray(coupon.eligibleCategories)
    ? coupon.eligibleCategories
        .map((c) => String(c || "").trim().toLowerCase())
        .filter(Boolean)
    : [];
  const eligibleGenders = Array.isArray(coupon.eligibleGenders)
    ? coupon.eligibleGenders
        .map((g) => String(g || "").trim().toLowerCase())
        .filter(Boolean)
    : [];

  const hasProductRestriction = eligibleIds.length > 0;
  const hasCategoryRestriction = eligibleCategories.length > 0;
  const hasGenderRestriction = eligibleGenders.length > 0;

  let eligibleSubtotal = subtotal;

  if (
    hasProductRestriction ||
    hasCategoryRestriction ||
    hasGenderRestriction
  ) {
    eligibleSubtotal = items.reduce((sum, item) => {
      const genderMatches =
        !hasGenderRestriction ||
        eligibleGenders.includes(
          String(item.fit || "").trim().toLowerCase()
        );

      const productOrCatMatches =
        (!hasProductRestriction && !hasCategoryRestriction) ||
        (hasProductRestriction && eligibleIds.includes(Number(item.id))) ||
        (hasCategoryRestriction &&
          eligibleCategories.includes(
            String(item.category || "").trim().toLowerCase()
          ));

      return genderMatches && productOrCatMatches
        ? sum + Number(item.lineTotal || 0)
        : sum;
    }, 0);

    if (eligibleSubtotal <= 0) {
      return {
        valid: false,
        message: "This coupon is not applicable to the products in your bag.",
      };
    }
  }

  const minimumOrder = Number(coupon.minimumOrder || 0);
  if (minimumOrder > 0 && subtotal < minimumOrder) {
    return {
      valid: false,
      message: `Minimum order of ₹${minimumOrder.toLocaleString("en-IN")} is required for ${configuredCode}.`,
    };
  }

  const discountType: "percentage" | "fixed" =
    coupon.discountType === "percentage" ? "percentage" : "fixed";
  const discountValue = Number(coupon.discountValue || 0);

  const rawDiscount =
    discountType === "percentage"
      ? Math.round((eligibleSubtotal * discountValue) / 100)
      : discountValue;

  const discount = Math.min(eligibleSubtotal, Math.max(0, rawDiscount));

  if (discount <= 0) {
    return {
      valid: false,
      message: "This coupon does not provide a discount on the current order.",
    };
  }

  return {
    valid: true,
    code: configuredCode,
    discount,
    discountType,
    discountValue,
    message: `Coupon ${configuredCode} applied! You save ₹${discount.toLocaleString("en-IN")}.`,
  };
}
