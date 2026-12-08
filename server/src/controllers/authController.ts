
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "crypto";

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

const normalizeEmail = (email: string) =>
  String(email || "").trim().toLowerCase();

const createAuthToken = (user: any) => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );
};

// ==========================================
// CUSTOMER SIGNUP
// ==========================================

export const registerCustomer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({
        message: "Name, email and password are required",
      });
      return;
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = normalizeEmail(email);

    if (!trimmedName) {
      res.status(400).json({ message: "Name cannot be empty" });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({
        message: "Please enter a valid email address",
      });
      return;
    }

    if (String(password).length < 8) {
      res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
      return;
    }

    const existingUser = await pool.query(
      `SELECT id FROM "User" WHERE email = $1`,
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      res.status(409).json({
        message: "Email is already registered. Please login.",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const result = await pool.query(
      `INSERT INTO "User"
       (id, name, email, password, role, "createdAt", "updatedAt")
       VALUES (gen_random_uuid()::text, $1, $2, $3, $4, NOW(), NOW())
       RETURNING id, name, email, role, "createdAt"`,
      [trimmedName, normalizedEmail, hashedPassword, "CUSTOMER"]
    );

    const user = result.rows[0];
    const token = createAuthToken(user);

    res.status(201).json({
      message: "Account created successfully",
      token,
      user,
    });
  } catch (error) {
    console.error("Customer Registration Error:", error);
    res.status(500).json({
      message: "Something went wrong during registration",
    });
  }
};

// ==========================================
// CUSTOMER LOGIN
// ==========================================

export const loginCustomer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        message: "Email and password are required",
      });
      return;
    }

    const normalizedEmail = normalizeEmail(email);

    const result = await pool.query(
      `SELECT id, name, email, password, role
       FROM "User"
       WHERE email = $1 AND role = $2`,
      [normalizedEmail, "CUSTOMER"]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
      String(password),
      user.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const token = createAuthToken(user);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Customer Login Error:", error);
    res.status(500).json({
      message: "Something went wrong during login",
    });
  }
};

// ==========================================
// ADMIN LOGIN
// ==========================================

export const loginAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        message: "Email and password are required",
      });
      return;
    }

    const normalizedEmail = normalizeEmail(email);

    const result = await pool.query(
      `SELECT id, name, email, password, role
       FROM "User"
       WHERE email = $1 AND role = $2`,
      [normalizedEmail, "ADMIN"]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        message: "Invalid admin email or password",
      });
      return;
    }

    const admin = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
      String(password),
      admin.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        message: "Invalid admin email or password",
      });
      return;
    }

    const token = createAuthToken(admin);

    res.status(200).json({
      message: "Admin login successful",
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    res.status(500).json({
      message: "Something went wrong during admin login",
    });
  }
};

// ==========================================
// GOOGLE SIGN-IN / SIGN-UP
// ==========================================

export const googleLogin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { credential } = req.body;

    if (!credential) {
      res.status(400).json({
        message: "Google credential is required",
      });
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      throw new Error("GOOGLE_CLIENT_ID is not configured");
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      res.status(401).json({
        message: "Google account verification failed",
      });
      return;
    }

    const email = normalizeEmail(payload.email);
    const name = String(
      payload.name || "ZentroCart Customer"
    ).trim();

    const existingUser = await pool.query(
      `SELECT id, name, email, role
       FROM "User"
       WHERE email = $1`,
      [email]
    );

    let user;

    if (existingUser.rows.length > 0) {
      user = existingUser.rows[0];

      if (user.role !== "CUSTOMER") {
        res.status(403).json({
          message: "This email is not registered as a customer account",
        });
        return;
      }
    } else {
      const randomPassword = randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(
        randomPassword,
        10
      );

      const result = await pool.query(
        `INSERT INTO "User"
         (id, name, email, password, role, "createdAt", "updatedAt")
         VALUES (gen_random_uuid()::text, $1, $2, $3, $4, NOW(), NOW())
         RETURNING id, name, email, role`,
        [name, email, hashedPassword, "CUSTOMER"]
      );

      user = result.rows[0];
    }

    const token = createAuthToken(user);

    res.status(200).json({
      message: "Google login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Google Login Error:", error);
    res.status(401).json({
      message: "Google authentication failed",
    });
  }
};
