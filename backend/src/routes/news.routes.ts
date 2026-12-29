import { Router } from "express";
import { pool } from "../db.js";

const newsRouter = Router();

const CATEGORIES = ["اطلاعیه", "فعالیت‌ها", "آموزشی"];
const STATUSES = ["draft", "published"];

const NEWS_COLUMNS = `
  id, title, content, description, image_url, category,
  status, created_at, updated_at, published_at`;

function parseId(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

type NewsInput = {
  title: string;
  content: string;
  description: string | null;
  image_url: string | null;
  category: string;
};

type ValidationResult =
  | { ok: true; data: NewsInput }
  | { ok: false; message: string };

function validateNewsInput(body: Record<string, unknown>): ValidationResult {
  const { title, content, description, image_url, category } = body;

  if (
    typeof title !== "string" ||
    title.trim().length === 0 ||
    title.trim().length > 200
  ) {
    return { ok: false, message: "Title must be between 1 and 200 characters" };
  }

  if (typeof content !== "string" || content.trim().length === 0) {
    return { ok: false, message: "Content must not be empty" };
  }

  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return { ok: false, message: "Description must be a string or null" };
  }

  if (
    image_url !== undefined &&
    image_url !== null &&
    (typeof image_url !== "string" || image_url.trim().length === 0)
  ) {
    return { ok: false, message: "Image URL must be a non-empty string or null" };
  }

  const newsCategory = category ?? "اطلاعیه";
  if (typeof newsCategory !== "string" || !CATEGORIES.includes(newsCategory)) {
    return {
      ok: false,
      message: `Category must be one of: ${CATEGORIES.join(", ")}`,
    };
  }

  return {
    ok: true,
    data: {
      title: title.trim(),
      content: content.trim(),
      description:
        typeof description === "string" && description.trim().length > 0
          ? description.trim()
          : null,
      image_url:
        typeof image_url === "string" && image_url.trim().length > 0
          ? image_url.trim()
          : null,
      category: newsCategory,
    },
  };
}

newsRouter.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, content, description, image_url, category, published_at
       FROM news
       WHERE status = $1
       ORDER BY published_at DESC NULLS LAST, id DESC`,
      ["published"]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      news: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch news:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch news",
    });
  }
});

newsRouter.get("/admin", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${NEWS_COLUMNS}
       FROM news
       ORDER BY created_at DESC, id DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      news: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch admin news:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch news",
    });
  }
});

newsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({ success: false, message: "Invalid news id" });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT ${NEWS_COLUMNS} FROM news WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: "News not found" });
      return;
    }

    res.status(200).json({ success: true, news: result.rows[0] });
  } catch (error) {
    console.error("Failed to fetch news item:", error);

    res.status(500).json({ success: false, message: "Failed to fetch news" });
  }
});

newsRouter.post("/", async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const validation = validateNewsInput(body);

  if (!validation.ok) {
    res.status(400).json({ success: false, message: validation.message });
    return;
  }

  const { title, content, description, image_url, category } = validation.data;

  const status = body.status ?? "draft";
  if (typeof status !== "string" || !STATUSES.includes(status)) {
    res.status(400).json({
      success: false,
      message: "Status must be draft or published",
    });
    return;
  }

  try {
    const publishedAt = status === "published" ? new Date() : null;

    const result = await pool.query(
      `INSERT INTO news
         (title, content, description, image_url, category, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${NEWS_COLUMNS}`,
      [title, content, description, image_url, category, status, publishedAt]
    );

    res.status(201).json({
      success: true,
      message: "News created successfully",
      news: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to create news:", error);

    res.status(500).json({ success: false, message: "Failed to create news" });
  }
});

newsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({ success: false, message: "Invalid news id" });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const validation = validateNewsInput(body);

  if (!validation.ok) {
    res.status(400).json({ success: false, message: validation.message });
    return;
  }

  const { title, content, description, image_url, category } = validation.data;

  try {
    const result = await pool.query(
      `UPDATE news
       SET title = $1,
           content = $2,
           description = $3,
           image_url = $4,
           category = $5,
           updated_at = now()
       WHERE id = $6
       RETURNING ${NEWS_COLUMNS}`,
      [title, content, description, image_url, category, id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: "News not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "News updated successfully",
      news: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to update news:", error);

    res.status(500).json({ success: false, message: "Failed to update news" });
  }
});

newsRouter.patch("/:id/status", async (req, res) => {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({ success: false, message: "Invalid news id" });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const status = body.status;

  if (typeof status !== "string" || !STATUSES.includes(status)) {
    res.status(400).json({
      success: false,
      message: "Status must be draft or published",
    });
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE news
      SET status = $1::varchar,
          published_at = CASE
            WHEN $1::varchar = 'published' THEN COALESCE(published_at, now())
            ELSE NULL
          END,
          updated_at = now()
      WHERE id = $2
      RETURNING ${NEWS_COLUMNS}`,
      [status, id]
    );
    
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: "News not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "News status updated successfully",
      news: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to update news status:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update news status",
    });
  }
});

newsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({ success: false, message: "Invalid news id" });
    return;
  }

  try {
    const result = await pool.query(
      `DELETE FROM news WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: "News not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "News deleted successfully",
    });
  } catch (error) {
    console.error("Failed to delete news:", error);

    res.status(500).json({ success: false, message: "Failed to delete news" });
  }
});

export default newsRouter;