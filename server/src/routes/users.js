import express from "express";
import { query } from "../db.js";
import { config } from "../config.js";
import { getUserById } from "../memoryStore.js";

const router = express.Router();

router.get("/:id", async (req, res) => {
  try {
    if (config.useMemoryDb) {
      const user = getUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "user not found" });
      }
      const { id, username, email, created_at, updated_at } = user;
      return res.json({ id, username, email, created_at, updated_at });
    }

    const result = await query(
      `SELECT id, username, email, created_at, updated_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "user not found" });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to fetch user" });
  }
});

export default router;
