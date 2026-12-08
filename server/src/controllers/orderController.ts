
import { Request, Response } from "express";
import { randomBytes } from "crypto";
import pool from "../config/db";
import { validateAndCalculateCoupon } from "../utils/couponHelper";

type CartItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  qty: number;
  color?: string;
};

type ShippingAddress = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

// ======================================
// CREATE NEW ORDER
// ======================================

export const createOrder = async (req: Request, res: Response) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    if (!req.user?.userId) {
      res.status(401).json({
        message: "Please login to place an order.",
      });
      return;
    }

    if (req.user.role !== "CUSTOMER") {
      res.status(403).json({
        message: "Only customers can place orders.",
      });
      return;
    }

    const { items, shippingAddress, couponCode } = req.body as {
      items: CartItem[];
      shippingAddress: ShippingAddress;
      couponCode?: string;
    };

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({
        message: "Your cart is empty.",
      });
      return;
    }

    const address = shippingAddress;

    if (
      !address?.fullName ||
      !address?.email ||
      !address?.phone ||
      !address?.address ||
      !address?.city ||
      !address?.state ||
      !address?.pincode
    ) {
      res.status(400).json({
        message: "Please provide complete delivery information.",
      });
      return;
    }

    if (!/^[6-9]\d{9}$/.test(address.phone)) {
      res.status(400).json({
        message: "Invalid mobile number.",
      });
      return;
    }

    if (!/^\d{6}$/.test(address.pincode)) {
      res.status(400).json({
        message: "Invalid PIN code.",
      });
      return;
    }

    // Validate cart items
    for (const item of items) {
      if (
        !item.id ||
        !item.name ||
        !Number.isFinite(Number(item.price)) ||
        Number(item.price) <= 0 ||
        !Number.isInteger(Number(item.qty)) ||
        Number(item.qty) <= 0
      ) {
        res.status(400).json({
          message: "Invalid product information in cart.",
        });
        return;
      }
    }

    // Calculate order amount
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.qty),
      0
    );

    const shippingFee = subtotal >= 999 ? 0 : 79;
    let discount = 0;

    if (couponCode && String(couponCode).trim()) {
      const productIds = [...new Set(items.map((item) => Number(item.id)).filter((id) => Number.isInteger(id) && id > 0))];
      const categoryMap = new Map<number, { category: string; fit: string }>();

      if (productIds.length > 0) {
        const catRes = await client.query(
          `SELECT id, category, fit FROM products WHERE id = ANY($1::int[])`,
          [productIds]
        );
        for (const row of catRes.rows) {
          categoryMap.set(Number(row.id), {
            category: row.category || "",
            fit: row.fit || "",
          });
        }
      }

      const couponItems = items.map((item) => {
        const info = categoryMap.get(Number(item.id));
        return {
          id: Number(item.id),
          category: info?.category || "",
          fit: info?.fit || "",
          lineTotal: Number(item.price) * Number(item.qty),
        };
      });

      const couponResult = await validateAndCalculateCoupon(
        client,
        couponCode,
        couponItems,
        subtotal
      );

      if (!couponResult.valid) {
        res.status(400).json({
          message: couponResult.message,
        });
        return;
      }

      discount = couponResult.discount;
    }

    const total = Math.max(0, subtotal + shippingFee - discount);

    const orderNumber =
      `ZC-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    await client.query("BEGIN");
    transactionStarted = true;

    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (
        "orderNumber",
        "userId",
        status,
        "paymentStatus",
        "paymentMethod",
        subtotal,
        "shippingFee",
        discount,
        total,
        "shippingAddress",
        "contactPhone"
      )
      VALUES (
        $1, $2, 'PENDING', 'PENDING', 'RAZORPAY',
        $3, $4, $5, $6, $7::jsonb, $8
      )
      RETURNING *`,
      [
        orderNumber,
        req.user.userId,
        subtotal,
        shippingFee,
        discount,
        total,
        JSON.stringify(address),
        address.phone,
      ]
    );

    const order = orderResult.rows[0];

    // Save individual order items
    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (
          "orderId",
          "productId",
          "productName",
          "productImage",
          "selectedColor",
          quantity,
          "unitPrice",
          "lineTotal"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          order.id,
          String(item.id),
          item.name,
          item.image || null,
          item.color || null,
          Number(item.qty),
          Number(item.price),
          Number(item.price) * Number(item.qty),
        ]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    res.status(201).json({
      message: "Order created successfully.",
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        subtotal: Number(order.subtotal),
        shippingFee: Number(order.shippingFee),
        discount: Number(order.discount),
        total: Number(order.total),
        shippingAddress: order.shippingAddress,
        contactPhone: order.contactPhone,
        items,
        createdAt: order.createdAt,
      },
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Create order error:", error);

    res.status(500).json({
      message: "Unable to create order. Please try again.",
    });
  } finally {
    client.release();
  }
};

// ======================================
// GET LOGGED-IN CUSTOMER'S ORDERS
// ======================================

export const getMyOrders = async (req: Request, res: Response) => {
  try {
    if (!req.user?.userId) {
      res.status(401).json({
        message: "Please login to view your orders.",
      });
      return;
    }

    if (req.user.role !== "CUSTOMER") {
      res.status(403).json({
        message: "Only customers can view their orders.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT
        o.id,
        o."orderNumber",
        o.status,
        o."paymentStatus",
        o."paymentMethod",
        o.subtotal,
        o."shippingFee",
        o.discount,
        o.total,
        o."shippingAddress",
        o."contactPhone",
        o."createdAt",
        COALESCE(
          json_agg(
            json_build_object(
              'productId', oi."productId",
              'productName', oi."productName",
              'productImage', oi."productImage",
              'selectedColor', oi."selectedColor",
              'quantity', oi.quantity,
              'unitPrice', oi."unitPrice",
              'lineTotal', oi."lineTotal"
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi
        ON oi."orderId" = o.id
      WHERE o."userId" = $1
      GROUP BY o.id
      ORDER BY o."createdAt" DESC`,
      [req.user.userId]
    );

    res.status(200).json({
      message: "Orders fetched successfully.",
      orders: result.rows,
    });
  } catch (error) {
    console.error("Fetch my orders error:", error);

    res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
};

export const getAllOrders = async (req: any, res: any) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o."orderNumber",
        o."userId",
        o.status,
        o."paymentStatus",
        o."paymentMethod",
        o.subtotal,
        o."shippingFee",
        o.discount,
        o.total,
        o."shippingAddress",
        o."contactPhone",
        o."createdAt",

        u.name AS "customerName",
        u.email AS "customerEmail",

        COALESCE(
          json_agg(
            json_build_object(
              'productId', oi."productId",
              'productName', oi."productName",
              'productImage', oi."productImage",
              'selectedColor', oi."selectedColor",
              'selectedSize', oi."selectedSize",
              'quantity', oi.quantity,
              'unitPrice', oi."unitPrice",
              'lineTotal', oi."lineTotal"
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items,

        pa."transactionReference",
        pa.status AS "paymentAttemptStatus",
        pa."createdAt" AS "paymentDate"

      FROM orders o

      INNER JOIN "User" u
        ON u.id = o."userId"

      LEFT JOIN order_items oi
        ON oi."orderId" = o.id

      LEFT JOIN LATERAL (
        SELECT
          p.id,
          p."transactionReference",
          p.status,
          p."createdAt"
        FROM payment_attempts p
        WHERE p."orderId" = o.id
        ORDER BY p."createdAt" DESC
        LIMIT 1
      ) pa ON TRUE

      GROUP BY
  o.id,
  u.id,
  pa.id,
  pa."transactionReference",
  pa.status,
  pa."createdAt"

      ORDER BY o."createdAt" DESC
    `);

    return res.status(200).json({
      message: "Orders fetched successfully",
      orders: result.rows,
    });
  } catch (error) {
    console.error("Get All Orders Error:", error);

    return res.status(500).json({
      message: "Failed to fetch orders",
    });
  }
};


export const updateOrderStatus = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "PENDING",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    const newStatus = String(status || "").toUpperCase();

    if (!id) {
      return res.status(400).json({
        message: "Order ID is required",
      });
    }

    if (!allowedStatuses.includes(newStatus)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const result = await pool.query(
      `
      UPDATE orders
      SET status = $1
      WHERE id = $2
      RETURNING id, "orderNumber", status, "paymentStatus"
      `,
      [newStatus, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    return res.status(200).json({
      message: "Order status updated successfully",
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Update Order Status Error:", error);

    return res.status(500).json({
      message: "Failed to update order status",
    });
  }
};

