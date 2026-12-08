
import { Request, Response } from "express";
import pool from "../config/db";

// Get active products for customers
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        description,
        category,
        gender,
        brand,
        fit,
        price,
        "originalPrice",
        rating,
        reviews,
        image,
        tags,
        badge,
        "isNew",
        stock,
        is_active AS "isActive"
      FROM products
      WHERE is_active = TRUE
      ORDER BY id ASC
    `);

    const products = result.rows.map((product) => ({
      ...product,
      description: product.description || "",
      gender: product.gender || null,
      price: Number(product.price),
      originalPrice: Number(product.originalPrice),
      rating: Number(product.rating),
      isActive: Boolean(product.isActive),
    }));

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

// Get active categories for customer Products page
export const getActiveCategories = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.description,
        c.image,
        c.display_order AS "displayOrder",
        COUNT(p.id)::INTEGER AS "itemCount"
      FROM categories c
      LEFT JOIN products p
        ON LOWER(TRIM(p.category)) = LOWER(TRIM(c.name))
        AND p.is_active = TRUE
      WHERE c.is_active = TRUE
      GROUP BY
        c.id,
        c.name,
        c.description,
        c.image,
        c.display_order
      ORDER BY c.display_order ASC, c.name ASC
    `);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      categories: result.rows.map((category) => ({
        ...category,
        description: category.description || "",
        image: category.image || "",
        itemCount: Number(category.itemCount),
      })),
    });
  } catch (error) {
    console.error("Get active categories error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

// Get single active product by ID
export const getProductById = async (req: Request, res: Response) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const result = await pool.query(
      `SELECT
        id,
        name,
        description,
        category,
        gender,
        brand,
        fit,
        price,
        "originalPrice",
        rating,
        reviews,
        image,
        tags,
        badge,
        "isNew",
        stock,
        is_active AS "isActive"
      FROM products
      WHERE id = $1 AND is_active = TRUE`,
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const product = {
      ...result.rows[0],
      description: result.rows[0].description || "",
      gender: result.rows[0].gender || null,
      price: Number(result.rows[0].price),
      originalPrice: Number(result.rows[0].originalPrice),
      rating: Number(result.rows[0].rating),
      isActive: Boolean(result.rows[0].isActive),
    };

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
};
