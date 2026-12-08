
import { Request, Response } from "express";
import { randomBytes } from "crypto";
import pool from "../config/db";
import { validateAndCalculateCoupon } from "../utils/couponHelper";

type CartItem = {
  id: number;
  qty: number;
  color?: string;
  size?: string;
};

type PaymentMethod = "CARD" | "UPI" | "NET_BANKING";

type ShippingAddress = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

type PaymentOutcome = "SUCCESS" | "FAILED";

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = [
  "CARD",
  "UPI",
  "NET_BANKING",
];

export const processDemoPayment = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const role = req.user?.role;

  if (!userId || role !== "CUSTOMER") {
    return res.status(403).json({
      success: false,
      message: "Only customers can make payments.",
    });
  }

  const {
    items,
    shippingAddress,
    outcome,
    transactionReference,
    couponCode,
    paymentMethod,
  } = req.body;

  // Validate payment method before opening a database transaction.
  const selectedPaymentMethod = String(paymentMethod || "")
    .trim()
    .toUpperCase();

  if (
    !ALLOWED_PAYMENT_METHODS.includes(
      selectedPaymentMethod as PaymentMethod
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid payment method.",
    });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Your cart is empty.",
    });
  }

  if (!shippingAddress) {
    return res.status(400).json({
      success: false,
      message: "Shipping address is required.",
    });
  }

  const requiredAddressFields = [
    "fullName",
    "email",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ] as const;

  const invalidAddress = requiredAddressFields.some(
    (field) =>
      typeof shippingAddress[field] !== "string" ||
      !shippingAddress[field].trim()
  );

  if (invalidAddress) {
    return res.status(400).json({
      success: false,
      message: "Please provide complete shipping details.",
    });
  }

  if (outcome !== "SUCCESS" && outcome !== "FAILED") {
    return res.status(400).json({
      success: false,
      message: "Invalid payment outcome.",
    });
  }

  if (
    typeof transactionReference !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      transactionReference
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid transaction reference is required.",
    });
  }

  const invalidItems = items.some(
    (item: CartItem) =>
      !Number.isInteger(Number(item.id)) ||
      Number(item.id) <= 0 ||
      !Number.isInteger(Number(item.qty)) ||
      Number(item.qty) <= 0
  );

  if (invalidItems) {
    return res.status(400).json({
      success: false,
      message: "Invalid cart items.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Prevent processing the same checkout attempt twice.
    const existingAttempt = await client.query(
      `SELECT
         id,
         "orderId",
         "paymentMethod",
         status,
         amount,
         "transactionReference"
       FROM payment_attempts
       WHERE "transactionReference" = $1
       AND "userId" = $2`,
      [transactionReference, userId]
    );

    if (existingAttempt.rows.length > 0) {
      await client.query("COMMIT");

      const existing = existingAttempt.rows[0];

      return res.status(200).json({
        success: existing.status === "SUCCESS",
        duplicate: true,
        message: "This payment attempt was already processed.",
        paymentAttempt: existing,
        orderId: existing.orderId,
      });
    }

    // Read real product prices and stock from PostgreSQL.
    const productIds = [
      ...new Set(items.map((item: CartItem) => Number(item.id))),
    ];

    const productResult = await client.query(
      `SELECT id, name, category, fit, price, image, stock
       FROM products
       WHERE id = ANY($1::int[])
       FOR UPDATE`,
      [productIds]
    );

    const products = productResult.rows;

    if (products.length !== productIds.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "One or more products are no longer available.",
      });
    }

    const productMap = new Map(
      products.map((product: any) => [Number(product.id), product])
    );

    // Validate combined quantities for duplicate products.
    const quantityMap = new Map<number, number>();

    for (const item of items as CartItem[]) {
      const id = Number(item.id);

      quantityMap.set(
        id,
        (quantityMap.get(id) || 0) + Number(item.qty)
      );
    }

    for (const [id, quantity] of quantityMap.entries()) {
      const product: any = productMap.get(id);

      if (
        product.stock !== null &&
        product.stock !== undefined &&
        quantity > Number(product.stock)
      ) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: `${product.name} does not have enough stock.`,
        });
      }
    }

    let subtotal = 0;

    const orderItems = (items as CartItem[]).map((item) => {
      const product: any = productMap.get(Number(item.id));
      const unitPrice = Number(product.price);
      const quantity = Number(item.qty);
      const lineTotal = unitPrice * quantity;

      subtotal += lineTotal;

      return {
        productId: String(product.id),
        productName: product.name,
        productImage: product.image,
        selectedColor: item.color || null,
        selectedSize: item.size || null,
        quantity,
        unitPrice,
        lineTotal,
      };
    });

    const shippingFee = subtotal >= 999 ? 0 : 79;
    let discount = 0;

    if (couponCode && String(couponCode).trim()) {
      const couponItems = (items as CartItem[]).map((item) => {
        const product: any = productMap.get(Number(item.id));
        const unitPrice = Number(product.price);
        const quantity = Number(item.qty);

        return {
          id: product.id,
          category: product.category,
          fit: product.fit,
          lineTotal: unitPrice * quantity,
        };
      });

      const couponResult = await validateAndCalculateCoupon(
        client,
        couponCode,
        couponItems,
        subtotal
      );

      if (!couponResult.valid) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: couponResult.message,
        });
      }

      discount = couponResult.discount;
    }

    const total = Math.max(0, subtotal + shippingFee - discount);

    // Failed demo payment: record attempt, but do not create an order.
    if (outcome === "FAILED") {
      const failedAttempt = await client.query(
        `INSERT INTO payment_attempts
          ("userId", "orderId", "paymentMethod", amount, status,
           "transactionReference", "failureReason")
         VALUES ($1, NULL, $2, $3, 'FAILED', $4, $5)
         RETURNING
           id,
           "userId",
           "orderId",
           "paymentMethod",
           amount,
           status,
           "transactionReference",
           "failureReason",
           "createdAt"`,
        [
          userId,
          selectedPaymentMethod,
          total,
          transactionReference,
          "Demo payment was not completed.",
        ]
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: false,
        paymentStatus: "FAILED",
        message: "Demo payment was unsuccessful. No order was created.",
        paymentAttempt: failedAttempt.rows[0],
      });
    }

    // Successful demo payment: create the order.
    const orderNumber = `ZC-${Date.now()}-${randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const orderResult = await client.query(
      `INSERT INTO orders
        ("orderNumber", "userId", status, "paymentStatus",
         "paymentMethod", subtotal, "shippingFee", discount,
         total, "shippingAddress", "contactPhone")
       VALUES ($1, $2, 'PENDING', 'SUCCESS',
               $3, $4, $5, $6, $7, $8::jsonb, $9)
       RETURNING
         id,
         "orderNumber",
         status,
         "paymentStatus",
         "paymentMethod",
         subtotal,
         "shippingFee",
         discount,
         total,
         "createdAt"`,
      [
        orderNumber,
        userId,
        selectedPaymentMethod,
        subtotal,
        shippingFee,
        discount,
        total,
        JSON.stringify(shippingAddress),
        shippingAddress.phone,
      ]
    );

    const order = orderResult.rows[0];

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
          ("orderId", "productId", "productName", "productImage",
           "selectedColor", "selectedSize", quantity, "unitPrice", "lineTotal")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          order.id,
          item.productId,
          item.productName,
          item.productImage,
          item.selectedColor,
          item.selectedSize,
          item.quantity,
          item.unitPrice,
          item.lineTotal,
        ]
      );
    }

    // Save the actual selected demo payment method.
    const successfulAttempt = await client.query(
      `INSERT INTO payment_attempts
        ("userId", "orderId", "paymentMethod", amount, status,
         "transactionReference")
       VALUES ($1, $2, $3, $4, 'SUCCESS', $5)
       RETURNING
         id,
         "userId",
         "orderId",
         "paymentMethod",
         amount,
         status,
         "transactionReference",
         "createdAt"`,
      [
        userId,
        order.id,
        selectedPaymentMethod,
        total,
        transactionReference,
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      paymentStatus: "SUCCESS",
      message: "Demo payment successful. Your order has been placed!",
      order,
      paymentAttempt: successfulAttempt.rows[0],
    });
  } catch (error: any) {
    await client.query("ROLLBACK");

    // A duplicate reference may have been submitted simultaneously.
    if (error.code === "23505") {
      const existing = await pool.query(
        `SELECT
           id,
           "orderId",
           "paymentMethod",
           status,
           amount,
           "transactionReference"
         FROM payment_attempts
         WHERE "transactionReference" = $1
         AND "userId" = $2`,
        [transactionReference, userId]
      );

      if (existing.rows.length > 0) {
        return res.status(200).json({
          success: existing.rows[0].status === "SUCCESS",
          duplicate: true,
          message: "This payment attempt was already processed.",
          paymentAttempt: existing.rows[0],
          orderId: existing.rows[0].orderId,
        });
      }
    }

    console.error("Demo payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process payment. Please try again.",
    });
  } finally {
    client.release();
  }
};

// ======================================
// VALIDATE COUPON
// ======================================

export const validateCoupon = async (req: Request, res: Response) => {
  try {
    const { items, couponCode } = req.body as {
      items?: Array<{ id: number | string; qty: number }>;
      couponCode?: string;
    };

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    const productIds = [
      ...new Set(
        items
          .map((item) => Number(item.id))
          .filter((id) => Number.isInteger(id) && id > 0)
      ),
    ];

    if (productIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid cart items.",
      });
    }

    const productResult = await pool.query(
      `SELECT id, category, fit, price
       FROM products
       WHERE id = ANY($1::int[])`,
      [productIds]
    );

    const productMap = new Map(
      productResult.rows.map((row: any) => [Number(row.id), row])
    );

    let subtotal = 0;

    const couponItems = items.map((item) => {
      const product: any = productMap.get(Number(item.id));
      const unitPrice = product ? Number(product.price) : 0;
      const qty = Math.max(0, Number(item.qty || 0));
      const lineTotal = unitPrice * qty;

      subtotal += lineTotal;

      return {
        id: Number(item.id),
        category: product?.category || "",
        fit: product?.fit || "",
        lineTotal,
      };
    });

    const result = await validateAndCalculateCoupon(
      pool,
      couponCode,
      couponItems,
      subtotal
    );

    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      code: result.code,
      discount: result.discount,
      discountType: result.discountType,
      discountValue: result.discountValue,
      message: result.message,
    });
  } catch (error) {
    console.error("Validate coupon error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to validate coupon right now.",
    });
  }
};

// ======================================
// ADMIN - GET ALL PAYMENT ATTEMPTS
// ======================================

export const getAllPaymentsForAdmin = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id,
        p."userId",
        u.name AS "customerName",
        u.email AS "customerEmail",
        p."orderId",
        o."orderNumber",
        p."paymentMethod",
        p.amount,
        p.status,
        p."transactionReference",
        p."failureReason",
        p."createdAt" AS "paymentDate"
      FROM payment_attempts p
      LEFT JOIN "User" u
        ON u.id = p."userId"
      LEFT JOIN orders o
        ON o.id = p."orderId"
      ORDER BY p."createdAt" DESC
    `);

    const summary = await pool.query(`
      SELECT
        COUNT(*)::int AS "totalPayments",
        COUNT(*) FILTER (
          WHERE status = 'SUCCESS'
        )::int AS "successfulPayments",
        COUNT(*) FILTER (
          WHERE status = 'FAILED'
        )::int AS "failedPayments",
        COALESCE(
          SUM(amount) FILTER (
            WHERE status = 'SUCCESS'
          ), 0
        ) AS "totalRevenue"
      FROM payment_attempts
    `);

    return res.status(200).json({
      success: true,
      payments: result.rows,
      summary: summary.rows[0],
    });
  } catch (error) {
    console.error("Admin payments fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payment records.",
    });
  }
};
