
import express from "express";
import authMiddleware, { adminOnly } from "../middleware/authMiddleware";
import pool from "../config/db";

const router = express.Router();

// ==========================================
// PRODUCT RESPONSE FORMAT
// ==========================================

const productFields = `
  id,
  name,
  category,
  brand,
  fit,
  price,
  "originalPrice",
  rating,
  reviews,
  image,
  description,
  tags,
  badge,
  "isNew",
  stock,
  is_active AS "isActive",
  "createdAt",
  "updatedAt"
`;

const formatProduct = (product: any) => ({
  ...product,
  price: Number(product.price),
  originalPrice: Number(product.originalPrice),
  rating: Number(product.rating ?? 0),
  stock: product.stock === null ? null : Number(product.stock),
  description: product.description ?? "",
  isActive: Boolean(product.isActive),
});

// ==========================================
// CATEGORY RESPONSE FORMAT
// ==========================================

const formatCategory = (category: any) => ({
  id: category.id,
  name: category.name,
  description: category.description ?? "",
  image: category.image ?? "",
  isActive: category.is_active,
  displayOrder: Number(category.display_order),
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

// ==========================================
// PRODUCT VALIDATION
// ==========================================

const validateProduct = (body: any) => {
  const {
    name,
    category,
    brand,
    price,
    originalPrice,
    image,
    rating,
    reviews,
    stock,
    description,
  } = body;

  if (
    !name?.toString().trim() ||
    !category?.toString().trim() ||
    !brand?.toString().trim() ||
    !image?.toString().trim()
  ) {
    return "Name, category, brand and image are required";
  }

  if (
    price === undefined ||
    originalPrice === undefined ||
    !Number.isFinite(Number(price)) ||
    !Number.isFinite(Number(originalPrice)) ||
    Number(price) < 0 ||
    Number(originalPrice) < 0
  ) {
    return "Valid price and original price are required";
  }

  if (
    rating !== undefined &&
    (!Number.isFinite(Number(rating)) ||
      Number(rating) < 0 ||
      Number(rating) > 5)
  ) {
    return "Rating must be between 0 and 5";
  }

  if (
    reviews !== undefined &&
    (!Number.isInteger(Number(reviews)) || Number(reviews) < 0)
  ) {
    return "Reviews must be a non-negative integer";
  }

  if (
    stock !== undefined &&
    stock !== null &&
    (!Number.isInteger(Number(stock)) || Number(stock) < 0)
  ) {
    return "Stock must be a non-negative integer";
  }

  if (description !== undefined && typeof description !== "string") {
    return "Description must be text";
  }

  return null;
};

// ==========================================
// CATEGORY VALIDATION
// ==========================================

const validateCategory = (body: any) => {
  const { name, description, image, isActive, displayOrder } = body;

  if (!name || typeof name !== "string" || !name.trim()) {
    return "Category name is required";
  }

  if (name.trim().length > 100) {
    return "Category name must not exceed 100 characters";
  }

  if (description !== undefined && typeof description !== "string") {
    return "Description must be text";
  }

  if (image !== undefined && typeof image !== "string") {
    return "Image must be a valid URL";
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    return "isActive must be true or false";
  }

  if (
    displayOrder !== undefined &&
    (!Number.isInteger(Number(displayOrder)) ||
      Number(displayOrder) < 0)
  ) {
    return "Display order must be a non-negative integer";
  }

  return null;
};

// ==========================================
// CUSTOMERS
// ==========================================

router.get("/customers", authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, email, role, "createdAt", "updatedAt"
      FROM "User"
      WHERE role = 'CUSTOMER'
      ORDER BY "createdAt" DESC
    `);

    return res.status(200).json({
      success: true,
      customers: result.rows,
    });
  } catch (error) {
    console.error("Fetch customers error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
});

// ==========================================
// ADMIN DASHBOARD METRICS
// ==========================================

router.get("/dashboard", authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COALESCE(SUM(total), 0)
         FROM orders WHERE "paymentStatus" = 'SUCCESS') AS total_revenue,

        (SELECT COUNT(*) FROM orders) AS total_orders,

        (SELECT COUNT(*) FROM "User"
         WHERE role = 'CUSTOMER') AS total_customers,

        (SELECT COUNT(*) FROM products) AS total_products,

        (SELECT COUNT(*) FROM products
         WHERE COALESCE(stock, 0) = 0) AS out_of_stock,

        (SELECT COUNT(*) FROM products
         WHERE stock BETWEEN 1 AND 5) AS low_stock
    `);

    const metrics = result.rows[0];

    return res.status(200).json({
      success: true,
      message: "Admin dashboard metrics fetched successfully",
      admin: req.user,
      metrics: {
        totalRevenue: Number(metrics.total_revenue),
        totalOrders: Number(metrics.total_orders),
        totalCustomers: Number(metrics.total_customers),
        totalProducts: Number(metrics.total_products),
        outOfStock: Number(metrics.out_of_stock),
        lowStock: Number(metrics.low_stock),
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard metrics",
    });
  }
});

// ==========================================
// INVENTORY ALERTS
// ==========================================

router.get(
  "/inventory/alerts",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const outOfStockResult = await pool.query(`
        SELECT ${productFields}
        FROM products
        WHERE COALESCE(stock, 0) = 0
        ORDER BY name ASC
      `);

      const lowStockResult = await pool.query(`
        SELECT ${productFields}
        FROM products
        WHERE stock BETWEEN 1 AND 5
        ORDER BY stock ASC, name ASC
      `);

      const outOfStockProducts = outOfStockResult.rows.map(formatProduct);
      const lowStockProducts = lowStockResult.rows.map(formatProduct);

      return res.status(200).json({
        success: true,
        message: "Inventory alerts fetched successfully",
        summary: {
          outOfStock: outOfStockProducts.length,
          lowStock: lowStockProducts.length,
        },
        outOfStockProducts,
        lowStockProducts,
      });
    } catch (error) {
      console.error("Admin inventory alerts error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch inventory alerts",
      });
    }
  }
);

// ==========================================
// GET ALL PRODUCTS (ADMIN)
// Includes Active and Inactive products
// ==========================================

router.get("/products", authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ${productFields}
      FROM products
      ORDER BY id ASC
    `);

    const products = result.rows.map(formatProduct);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Admin get products error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
});

// ==========================================
// ADD PRODUCT
// New products are Active by default
// ==========================================

router.post("/products", authMiddleware, adminOnly, async (req, res) => {
  try {
    const validationError = validateProduct(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      category,
      brand,
      fit = "Everyone",
      price,
      originalPrice,
      rating = 0,
      reviews = 0,
      image,
      description = "",
      tags = "",
      badge = null,
      isNew = false,
      stock = null,
    } = req.body;

    const result = await pool.query(
      `
        INSERT INTO products (
          name,
          category,
          brand,
          fit,
          price,
          "originalPrice",
          rating,
          reviews,
          image,
          description,
          tags,
          badge,
          "isNew",
          stock,
          is_active,
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13,
          $14, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
        RETURNING ${productFields}
      `,
      [
        name.trim(),
        category.trim(),
        brand.trim(),
        fit,
        Number(price),
        Number(originalPrice),
        Number(rating),
        Number(reviews),
        image.trim(),
        description.trim(),
        tags,
        badge,
        Boolean(isNew),
        stock === null || stock === undefined ? null : Number(stock),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      product: formatProduct(result.rows[0]),
    });
  } catch (error) {
    console.error("Admin add product error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add product",
    });
  }
});

// ==========================================
// UPDATE PRODUCT ACTIVE / INACTIVE STATUS
// ==========================================

router.patch(
  "/products/:id/status",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const productId = Number(req.params.id);
      const { isActive } = req.body;

      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID",
        });
      }

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      const result = await pool.query(
        `
          UPDATE products
          SET
            is_active = $1,
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE id = $2
          RETURNING ${productFields}
        `,
        [isActive, productId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: `Product ${isActive ? "activated" : "deactivated"} successfully`,
        product: formatProduct(result.rows[0]),
      });
    } catch (error) {
      console.error("Update product status error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update product status",
      });
    }
  }
);

// ==========================================
// UPDATE PRODUCT DETAILS
// Does not change Active / Inactive status
// ==========================================

router.put("/products/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const validationError = validateProduct(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      category,
      brand,
      fit = "Everyone",
      price,
      originalPrice,
      rating = 0,
      reviews = 0,
      image,
      description = "",
      tags = "",
      badge = null,
      isNew = false,
      stock = null,
    } = req.body;

    const result = await pool.query(
      `
        UPDATE products
        SET
          name = $1,
          category = $2,
          brand = $3,
          fit = $4,
          price = $5,
          "originalPrice" = $6,
          rating = $7,
          reviews = $8,
          image = $9,
          description = $10,
          tags = $11,
          badge = $12,
          "isNew" = $13,
          stock = $14,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $15
        RETURNING ${productFields}
      `,
      [
        name.trim(),
        category.trim(),
        brand.trim(),
        fit,
        Number(price),
        Number(originalPrice),
        Number(rating),
        Number(reviews),
        image.trim(),
        description.trim(),
        tags,
        badge,
        Boolean(isNew),
        stock === null || stock === undefined ? null : Number(stock),
        productId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: formatProduct(result.rows[0]),
    });
  } catch (error) {
    console.error("Admin update product error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update product",
    });
  }
});

// ==========================================
// DELETE PRODUCT
// ==========================================

router.delete("/products/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const result = await pool.query(
      `DELETE FROM products WHERE id = $1 RETURNING id, name`,
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Admin delete product error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete product. It may be linked to existing orders.",
    });
  }
});

// ==========================================
// GET ALL CATEGORIES
// ==========================================

router.get("/categories", authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM categories
      ORDER BY display_order ASC, id ASC
    `);

    const categories = result.rows.map(formatCategory);

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    console.error("Admin get categories error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
});

// ==========================================
// ADD CATEGORY
// ==========================================

router.post("/categories", authMiddleware, adminOnly, async (req, res) => {
  try {
    const validationError = validateCategory(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      description = "",
      image = "",
      isActive = true,
      displayOrder = 0,
    } = req.body;

    const result = await pool.query(
      `
        INSERT INTO categories (
          name, description, image, is_active,
          display_order, "createdAt", "updatedAt"
        )
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING *
      `,
      [
        name.trim(),
        description.trim(),
        image.trim(),
        isActive,
        Number(displayOrder),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Category added successfully",
      category: formatCategory(result.rows[0]),
    });
  } catch (error: any) {
    console.error("Admin add category error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This category already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to add category",
    });
  }
});

// ==========================================
// UPDATE CATEGORY
// ==========================================

router.put("/categories/:id", authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();

  try {
    const categoryId = Number(req.params.id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const validationError = validateCategory(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      description = "",
      image = "",
      isActive = true,
      displayOrder = 0,
    } = req.body;

    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT name FROM categories WHERE id = $1 FOR UPDATE`,
      [categoryId]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const oldName = existing.rows[0].name;
    const newName = name.trim();

    const result = await client.query(
      `
        UPDATE categories
        SET
          name = $1,
          description = $2,
          image = $3,
          is_active = $4,
          display_order = $5,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $6
        RETURNING *
      `,
      [
        newName,
        description.trim(),
        image.trim(),
        isActive,
        Number(displayOrder),
        categoryId,
      ]
    );

    if (oldName !== newName) {
      await client.query(
        `
          UPDATE products
          SET category = $1, "updatedAt" = CURRENT_TIMESTAMP
          WHERE category = $2
        `,
        [newName, oldName]
      );
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category: formatCategory(result.rows[0]),
    });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Admin update category error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update category",
    });
  } finally {
    client.release();
  }
});

// ==========================================
// DELETE CATEGORY
// ==========================================

router.delete(
  "/categories/:id",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const categoryId = Number(req.params.id);

      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }

      const categoryResult = await pool.query(
        `SELECT id, name FROM categories WHERE id = $1`,
        [categoryId]
      );

      if (categoryResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      const category = categoryResult.rows[0];

      const productResult = await pool.query(
        `SELECT COUNT(*) AS product_count FROM products WHERE category = $1`,
        [category.name]
      );

      const productCount = Number(productResult.rows[0].product_count);

      if (productCount > 0) {
        return res.status(409).json({
          success: false,
          message: `Cannot delete this category because ${productCount} product(s) are using it. Deactivate it instead.`,
          productCount,
        });
      }

      await pool.query(`DELETE FROM categories WHERE id = $1`, [categoryId]);

      return res.status(200).json({
        success: true,
        message: "Category deleted successfully",
        category,
      });
    } catch (error) {
      console.error("Admin delete category error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete category",
      });
    }
  }
);

// ==========================================
// GET ALL ORDERS
// ==========================================

router.get("/orders", authMiddleware, adminOnly, async (req, res) => {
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
              'quantity', oi.quantity,
              'unitPrice', oi."unitPrice",
              'lineTotal', oi."lineTotal"
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN "User" u ON u.id = o."userId"
      LEFT JOIN order_items oi ON oi."orderId" = o.id
      GROUP BY o.id, u.id
      ORDER BY o."createdAt" DESC
    `);

    return res.status(200).json({
      success: true,
      message: "All orders fetched successfully",
      count: result.rows.length,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Admin get orders error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// ==========================================
// GET SINGLE ORDER
// ==========================================

router.get("/orders/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const result = await pool.query(
      `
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
                'quantity', oi.quantity,
                'unitPrice', oi."unitPrice",
                'lineTotal', oi."lineTotal"
              )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items
        FROM orders o
        LEFT JOIN "User" u ON u.id = o."userId"
        LEFT JOIN order_items oi ON oi."orderId" = o.id
        WHERE o.id = $1
        GROUP BY o.id, u.id
      `,
      [orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Admin get order details error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details",
    });
  }
});

// ==========================================
// UPDATE ORDER STATUS
// ==========================================

router.patch(
  "/orders/:id/status",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const orderId = Number(req.params.id);
      const { status } = req.body;

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID",
        });
      }

      const allowedStatuses = [
        "PENDING",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status",
          allowedStatuses,
        });
      }

      const result = await pool.query(
        `
          UPDATE orders
          SET status = $1
          WHERE id = $2
          RETURNING id, "orderNumber", status
        `,
        [status, orderId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        order: result.rows[0],
      });
    } catch (error) {
      console.error("Admin update order status error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update order status",
      });
    }
  }
);

// ==========================================
// HOMEPAGE CMS - GET CONTENT (ADMIN)
// ==========================================

router.get(
  "/homepage-cms",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT content, "updatedAt"
        FROM homepage_cms
        WHERE id = 1
      `);

      const productsResult = await pool.query(`
        SELECT id, name, category, price, "originalPrice", image, is_active AS "isActive"
        FROM products
        ORDER BY id ASC
      `);

      return res.status(200).json({
        success: true,
        content: result.rows[0]?.content ?? null,
        products: productsResult.rows,
        updatedAt: result.rows[0]?.updatedAt ?? null,
      });
    } catch (error) {
      console.error("Fetch homepage CMS error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch homepage content",
      });
    }
  }
);

// ==========================================
// HOMEPAGE CMS - SAVE CONTENT (ADMIN)
// ==========================================

router.put(
  "/homepage-cms",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const { content } = req.body;

      if (
        !content ||
        typeof content !== "object" ||
        Array.isArray(content)
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid homepage content is required",
        });
      }

      const productIds: number[] = [];
      let invalidProductReference = false;

      const collectProductIds = (value: any) => {
        if (Array.isArray(value)) {
          value.forEach(collectProductIds);
          return;
        }

        if (!value || typeof value !== "object") {
          return;
        }

        for (const [key, child] of Object.entries(value)) {
          if (key === "productId" && child !== null && child !== undefined) {
            const id = Number(child);

            if (!Number.isInteger(id) || id <= 0) {
              invalidProductReference = true;
            } else {
              productIds.push(id);
            }
          }

          if (key === "productIds") {
            if (!Array.isArray(child)) {
              invalidProductReference = true;
            } else {
              child.forEach((item) => {
                const id = Number(item);

                if (!Number.isInteger(id) || id <= 0) {
                  invalidProductReference = true;
                } else {
                  productIds.push(id);
                }
              });
            }
          }

          collectProductIds(child);
        }
      };

      collectProductIds(content);

      if (invalidProductReference) {
        return res.status(400).json({
          success: false,
          message: "Invalid product reference found in homepage content",
        });
      }

      const uniqueProductIds = [...new Set(productIds)];

      if (uniqueProductIds.length > 0) {
        const productResult = await pool.query(
          `SELECT id FROM products WHERE id = ANY($1::int[])`,
          [uniqueProductIds]
        );

        const existingIds = new Set(
          productResult.rows.map((product: any) => Number(product.id))
        );

        const missingIds = uniqueProductIds.filter(
          (id) => !existingIds.has(id)
        );

        if (missingIds.length > 0) {
          return res.status(400).json({
            success: false,
            message: "Some selected products do not exist",
            missingProductIds: missingIds,
          });
        }
      }

      const result = await pool.query(
        `
          INSERT INTO homepage_cms (
            id, content, "createdAt", "updatedAt"
          )
          VALUES (1, $1::jsonb, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT (id)
          DO UPDATE SET
            content = EXCLUDED.content,
            "updatedAt" = CURRENT_TIMESTAMP
          RETURNING content, "updatedAt"
        `,
        [JSON.stringify(content)]
      );

      return res.status(200).json({
        success: true,
        message: "Homepage content saved successfully",
        content: result.rows[0].content,
        updatedAt: result.rows[0].updatedAt,
      });
    } catch (error) {
      console.error("Save homepage CMS error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to save homepage content",
      });
    }
  }
);

// ==========================================
// HOMEPAGE CMS - PUBLIC CONTENT
// ==========================================

router.get("/homepage-cms/public", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT content, "updatedAt"
      FROM homepage_cms
      WHERE id = 1
    `);

    return res.status(200).json({
      success: true,
      content: result.rows[0]?.content ?? null,
      updatedAt: result.rows[0]?.updatedAt ?? null,
    });
  } catch (error) {
    console.error("Public homepage CMS error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch homepage content",
    });
  }
});

// ==========================================
// SETTINGS
// ==========================================

const defaultSettings = {
  storeName: "ZentroCart",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
  currency: "INR",
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  orderNotifications: true,
  customerNotifications: true,
  stockNotifications: true,
  lowStockThreshold: 5,
  emailNotifications: false,
};

// GET SETTINGS

router.get("/settings", authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT settings, "updatedAt"
      FROM store_settings
      WHERE id = 1
    `);

    const savedSettings = result.rows[0]?.settings ?? {};

    return res.status(200).json({
      success: true,
      settings: {
        ...defaultSettings,
        ...savedSettings,
      },
      updatedAt: result.rows[0]?.updatedAt ?? null,
    });
  } catch (error) {
    console.error("Get admin settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch settings",
    });
  }
});

// UPDATE SETTINGS

router.put("/settings", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { settings } = req.body;

    if (
      !settings ||
      typeof settings !== "object" ||
      Array.isArray(settings)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid settings object is required",
      });
    }

    const allowedKeys = Object.keys(defaultSettings);
    const receivedKeys = Object.keys(settings);

    const invalidKeys = receivedKeys.filter(
      (key) => !allowedKeys.includes(key)
    );

    if (invalidKeys.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid settings fields",
        invalidKeys,
      });
    }

    if (receivedKeys.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one setting is required",
      });
    }

    const stringFields = [
      "storeName",
      "storeEmail",
      "storePhone",
      "storeAddress",
    ];

    for (const key of stringFields) {
      if (
        settings[key] !== undefined &&
        (typeof settings[key] !== "string" || settings[key].length > 250)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${key}`,
        });
      }
    }

    if (
      settings.currency !== undefined &&
      !["INR", "USD", "EUR", "GBP"].includes(settings.currency)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid currency",
      });
    }

    if (
      settings.timezone !== undefined &&
      ![
        "Asia/Kolkata",
        "Asia/Dubai",
        "Europe/London",
        "America/New_York",
      ].includes(settings.timezone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone",
      });
    }

    if (
      settings.dateFormat !== undefined &&
      !["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].includes(
        settings.dateFormat
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    const booleanFields = [
      "orderNotifications",
      "customerNotifications",
      "stockNotifications",
      "emailNotifications",
    ];

    for (const key of booleanFields) {
      if (
        settings[key] !== undefined &&
        typeof settings[key] !== "boolean"
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${key}`,
        });
      }
    }

    if (settings.lowStockThreshold !== undefined) {
      const threshold = Number(settings.lowStockThreshold);

      if (
        !Number.isInteger(threshold) ||
        threshold < 1 ||
        threshold > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Low stock threshold must be between 1 and 1000",
        });
      }

      settings.lowStockThreshold = threshold;
    }

    const result = await pool.query(
      `
        UPDATE store_settings
        SET
          settings = settings || $1::jsonb,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = 1
        RETURNING settings, "updatedAt"
      `,
      [JSON.stringify(settings)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Settings record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      settings: {
        ...defaultSettings,
        ...result.rows[0].settings,
      },
      updatedAt: result.rows[0].updatedAt,
    });
  } catch (error) {
    console.error("Update admin settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update settings",
    });
  }
});

export default router;
