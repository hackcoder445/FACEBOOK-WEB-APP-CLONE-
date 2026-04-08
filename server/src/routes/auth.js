import express from "express";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { query } from "../db.js";
import { config } from "../config.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import {
  createUser,
  findUserByEmail,
  findUserByUsernameOrEmail
} from "../memoryStore.js";

const router = express.Router();

function signToken(user) {
  return jwt.sign({ username: user.username }, config.jwtSecret, {
    subject: user.id,
    expiresIn: "7d"
  });
}

router.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email and password are required" });
  }

  try {
    if (config.useMemoryDb) {
      const existing = findUserByUsernameOrEmail(username, email);
      if (existing) {
        return res
          .status(409)
          .json({ error: "username or email already exists" });
      }

      const passwordHash = await hashPassword(password);
      const user = createUser({ username, email, passwordHash });
      const token = signToken(user);
      return res
        .status(201)
        .json({ user: { id: user.id, username, email }, token });
    }

    const existing = await query(
      "SELECT id FROM users WHERE username = $1 OR email = $2 LIMIT 1",
      [username, email]
    );
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: "username or email already exists" });
    }

    const passwordHash = await hashPassword(password);
    const id = uuidv4();
    const inserted = await query(
      `INSERT INTO users (id, username, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, created_at`,
      [id, username, email, passwordHash]
    );

    const user = inserted.rows[0];
    const token = signToken(user);

    return res.status(201).json({ user, token });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to register user" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    if (config.useMemoryDb) {
      const user = findUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "invalid credentials" });
      }

      const valid = await comparePassword(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: "invalid credentials" });
      }

      const token = signToken(user);
      return res.json({
        user: { id: user.id, username: user.username, email: user.email },
        token
      });
    }

    const result = await query(
      "SELECT id, username, email, password_hash FROM users WHERE email = $1 LIMIT 1",
      [email]
    );
    if (result.rowCount === 0) {
      return res.status(401).json({ error: "invalid credentials" });
    }

    const user = result.rows[0];
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "invalid credentials" });
    }

    const token = signToken(user);
    return res.json({
      user: { id: user.id, username: user.username, email: user.email },
      token
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to login" });
  }
});

export default router;
