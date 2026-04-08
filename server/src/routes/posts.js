import express from "express";
import { v4 as uuidv4 } from "uuid";
import { pool, query } from "../db.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";
import {
  emitPostCreated,
  emitPostLiked,
  emitPostUnliked
} from "../socket.js";
import { getCachedLikeCount, setCachedLikeCount } from "../redis.js";
import {
  createPost as createPostMemory,
  deletePost as deletePostMemory,
  getPostById as getPostMemory,
  likePost as likePostMemory,
  listPosts as listPostsMemory,
  unlikePost as unlikePostMemory
} from "../memoryStore.js";

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const { content, image_url: imageUrl = null } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: "post content is required" });
  }

  try {
    if (config.useMemoryDb) {
      const created = createPostMemory({
        userId: req.user.id,
        username: req.user.username,
        content: content.trim(),
        imageUrl
      });
      emitPostCreated(created);
      return res.status(201).json(created);
    }

    const inserted = await query(
      `INSERT INTO posts (id, user_id, content, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, content, image_url, likes_count, created_at, updated_at`,
      [uuidv4(), req.user.id, content.trim(), imageUrl]
    );

    const created = inserted.rows[0];
    const payload = { ...created, username: req.user.username, viewer_has_liked: false };
    emitPostCreated(payload);
    return res.status(201).json(payload);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to create post" });
  }
});

router.get("/", optionalAuth, async (req, res) => {
  try {
    if (config.useMemoryDb) {
      return res.json(listPostsMemory(req.user?.id || null));
    }

    const result = await query(
      `SELECT
         p.id,
         p.user_id,
         u.username,
         p.content,
         p.image_url,
         p.likes_count,
         p.created_at,
         p.updated_at,
         EXISTS (
           SELECT 1
           FROM likes l
           WHERE l.post_id = p.id
             AND l.user_id = $1
         ) AS viewer_has_liked
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC`,
      [req.user?.id || null]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to fetch posts" });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    if (config.useMemoryDb) {
      const post = getPostMemory(req.params.id, req.user?.id || null);
      if (!post) {
        return res.status(404).json({ error: "post not found" });
      }
      return res.json(post);
    }

    const result = await query(
      `SELECT
         p.id,
         p.user_id,
         u.username,
         p.content,
         p.image_url,
         p.likes_count,
         p.created_at,
         p.updated_at,
         EXISTS (
           SELECT 1
           FROM likes l
           WHERE l.post_id = p.id
             AND l.user_id = $2
         ) AS viewer_has_liked
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = $1
       LIMIT 1`,
      [req.params.id, req.user?.id || null]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "post not found" });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to fetch post" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    if (config.useMemoryDb) {
      const deleted = deletePostMemory(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ error: "post not found or not allowed" });
      }
      return res.status(204).send();
    }

    const deleted = await query(
      "DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id",
      [req.params.id, req.user.id]
    );

    if (deleted.rowCount === 0) {
      return res.status(404).json({ error: "post not found or not allowed" });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "failed to delete post" });
  }
});

router.post("/:id/like", requireAuth, async (req, res) => {
  if (config.useMemoryDb) {
    const result = likePostMemory({
      postId: req.params.id,
      userId: req.user.id
    });
    if (!result.exists) {
      return res.status(404).json({ error: "post not found" });
    }
    emitPostLiked({
      post_id: req.params.id,
      new_likes_count: result.likes_count
    });
    return res.json({
      post_id: req.params.id,
      likes_count: result.likes_count,
      liked: true,
      already_liked: Boolean(result.already)
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const post = await client.query("SELECT id FROM posts WHERE id = $1", [
      req.params.id
    ]);
    if (post.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "post not found" });
    }

    const likeInsert = await client.query(
      `INSERT INTO likes (id, user_id, post_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, post_id) DO NOTHING
       RETURNING id`,
      [uuidv4(), req.user.id, req.params.id]
    );

    if (likeInsert.rowCount === 0) {
      const unchanged = await client.query(
        "SELECT likes_count FROM posts WHERE id = $1 LIMIT 1",
        [req.params.id]
      );
      await client.query("COMMIT");
      return res.json({
        post_id: req.params.id,
        likes_count: unchanged.rows[0].likes_count,
        liked: true,
        already_liked: true
      });
    }

    const updatedPost = await client.query(
      `UPDATE posts
       SET likes_count = likes_count + 1, updated_at = NOW()
       WHERE id = $1
       RETURNING likes_count`,
      [req.params.id]
    );

    await client.query("COMMIT");

    const likesCount = updatedPost.rows[0].likes_count;
    await setCachedLikeCount(req.params.id, likesCount);
    emitPostLiked({ post_id: req.params.id, new_likes_count: likesCount });

    return res.json({
      post_id: req.params.id,
      likes_count: likesCount,
      liked: true
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return res.status(500).json({ error: "failed to like post" });
  } finally {
    client.release();
  }
});

router.delete("/:id/like", requireAuth, async (req, res) => {
  if (config.useMemoryDb) {
    const result = unlikePostMemory({
      postId: req.params.id,
      userId: req.user.id
    });
    if (!result.exists) {
      return res.status(404).json({ error: "post not found" });
    }
    emitPostUnliked({
      post_id: req.params.id,
      new_likes_count: result.likes_count
    });
    return res.json({
      post_id: req.params.id,
      likes_count: result.likes_count,
      liked: false,
      already_unliked: Boolean(result.already)
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const likeDelete = await client.query(
      `DELETE FROM likes
       WHERE user_id = $1 AND post_id = $2
       RETURNING id`,
      [req.user.id, req.params.id]
    );

    if (likeDelete.rowCount === 0) {
      const cached = await getCachedLikeCount(req.params.id);
      if (cached !== null) {
        await client.query("COMMIT");
        return res.json({
          post_id: req.params.id,
          likes_count: cached,
          liked: false,
          already_unliked: true
        });
      }

      const unchanged = await client.query(
        "SELECT likes_count FROM posts WHERE id = $1 LIMIT 1",
        [req.params.id]
      );
      await client.query("COMMIT");
      return res.json({
        post_id: req.params.id,
        likes_count: unchanged.rows[0]?.likes_count ?? 0,
        liked: false,
        already_unliked: true
      });
    }

    const updatedPost = await client.query(
      `UPDATE posts
       SET likes_count = GREATEST(likes_count - 1, 0), updated_at = NOW()
       WHERE id = $1
       RETURNING likes_count`,
      [req.params.id]
    );

    await client.query("COMMIT");

    const likesCount = updatedPost.rows[0].likes_count;
    await setCachedLikeCount(req.params.id, likesCount);
    emitPostUnliked({ post_id: req.params.id, new_likes_count: likesCount });

    return res.json({
      post_id: req.params.id,
      likes_count: likesCount,
      liked: false
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return res.status(500).json({ error: "failed to unlike post" });
  } finally {
    client.release();
  }
});

export default router;
