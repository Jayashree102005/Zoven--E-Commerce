
import { Request, Response } from "express";
import pool from "../config/db";

// Get all saved addresses
export const getMyAddress = async (req: Request, res: Response) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      res.status(403).json({ message: "Customer access only." });
      return;
    }

    const result = await pool.query(
      `SELECT
        id,
        "fullName",
        email,
        phone,
        address,
        city,
        state,
        pincode,
        "isDefault",
        "createdAt",
        "updatedAt"
       FROM user_addresses
       WHERE "userId" = $1
       ORDER BY "isDefault" DESC, "createdAt" DESC`,
      [req.user.userId]
    );

    res.status(200).json({
      addresses: result.rows,
    });
  } catch (error) {
    console.error("Get addresses error:", error);
    res.status(500).json({ message: "Unable to load addresses." });
  }
};

// Add a new address
export const addAddress = async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      res.status(403).json({ message: "Customer access only." });
      return;
    }

    const {
      fullName,
      email,
      phone,
      address,
      city,
      state,
      pincode,
      isDefault,
    } = req.body;

    if (
      !fullName?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !pincode?.trim()
    ) {
      res.status(400).json({
        message: "Please fill in all delivery address fields.",
      });
      return;
    }

    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT id FROM user_addresses
       WHERE "userId" = $1 LIMIT 1`,
      [req.user.userId]
    );

    const makeDefault = Boolean(isDefault) || existing.rows.length === 0;

    if (makeDefault) {
      await client.query(
        `UPDATE user_addresses
         SET "isDefault" = FALSE
         WHERE "userId" = $1`,
        [req.user.userId]
      );
    }

    const result = await client.query(
      `INSERT INTO user_addresses (
        "userId",
        "fullName",
        email,
        phone,
        address,
        city,
        state,
        pincode,
        "isDefault"
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING
        id, "fullName", email, phone, address,
        city, state, pincode, "isDefault",
        "createdAt", "updatedAt"`,
      [
        req.user.userId,
        fullName.trim(),
        email.trim(),
        phone.trim(),
        address.trim(),
        city.trim(),
        state.trim(),
        pincode.trim(),
        makeDefault,
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Address added successfully.",
      address: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Add address error:", error);
    res.status(500).json({ message: "Unable to add address." });
  } finally {
    client.release();
  }
};

// Update an existing address
export const updateAddress = async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      res.status(403).json({ message: "Customer access only." });
      return;
    }

    const { id } = req.params;
    const {
      fullName,
      email,
      phone,
      address,
      city,
      state,
      pincode,
      isDefault,
    } = req.body;

    if (
      !fullName?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !pincode?.trim()
    ) {
      res.status(400).json({
        message: "Please fill in all delivery address fields.",
      });
      return;
    }

    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT id FROM user_addresses
       WHERE id = $1 AND "userId" = $2`,
      [id, req.user.userId]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Address not found." });
      return;
    }

    if (isDefault) {
      await client.query(
        `UPDATE user_addresses
         SET "isDefault" = FALSE
         WHERE "userId" = $1`,
        [req.user.userId]
      );
    }

    const result = await client.query(
      `UPDATE user_addresses
       SET
        "fullName" = $1,
        email = $2,
        phone = $3,
        address = $4,
        city = $5,
        state = $6,
        pincode = $7,
        "isDefault" = $8,
        "updatedAt" = NOW()
       WHERE id = $9 AND "userId" = $10
       RETURNING
        id, "fullName", email, phone, address,
        city, state, pincode, "isDefault",
        "createdAt", "updatedAt"`,
      [
        fullName.trim(),
        email.trim(),
        phone.trim(),
        address.trim(),
        city.trim(),
        state.trim(),
        pincode.trim(),
        Boolean(isDefault),
        id,
        req.user.userId,
      ]
    );

    await client.query("COMMIT");

    res.status(200).json({
      message: "Address updated successfully.",
      address: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update address error:", error);
    res.status(500).json({ message: "Unable to update address." });
  } finally {
    client.release();
  }
};

// Set default address
export const setDefaultAddress = async (
  req: Request,
  res: Response
) => {
  const client = await pool.connect();

  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      res.status(403).json({ message: "Customer access only." });
      return;
    }

    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT id FROM user_addresses
       WHERE id = $1 AND "userId" = $2`,
      [req.params.id, req.user.userId]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Address not found." });
      return;
    }

    await client.query(
      `UPDATE user_addresses
       SET "isDefault" = (id = $1),
           "updatedAt" = NOW()
       WHERE "userId" = $2`,
      [req.params.id, req.user.userId]
    );

    await client.query("COMMIT");

    res.status(200).json({
      message: "Default address updated successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Set default address error:", error);
    res.status(500).json({
      message: "Unable to set default address.",
    });
  } finally {
    client.release();
  }
};

// Delete an address
export const deleteAddress = async (
  req: Request,
  res: Response
) => {
  const client = await pool.connect();

  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      res.status(403).json({ message: "Customer access only." });
      return;
    }

    await client.query("BEGIN");

    const result = await client.query(
      `DELETE FROM user_addresses
       WHERE id = $1 AND "userId" = $2
       RETURNING id, "isDefault"`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Address not found." });
      return;
    }

    if (result.rows[0].isDefault) {
      const nextAddress = await client.query(
        `SELECT id FROM user_addresses
         WHERE "userId" = $1
         ORDER BY "createdAt" DESC
         LIMIT 1`,
        [req.user.userId]
      );

      if (nextAddress.rows.length > 0) {
        await client.query(
          `UPDATE user_addresses
           SET "isDefault" = TRUE, "updatedAt" = NOW()
           WHERE id = $1 AND "userId" = $2`,
          [nextAddress.rows[0].id, req.user.userId]
        );
      }
    }

    await client.query("COMMIT");

    res.status(200).json({
      message: "Address deleted successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Delete address error:", error);
    res.status(500).json({ message: "Unable to delete address." });
  } finally {
    client.release();
  }
};
