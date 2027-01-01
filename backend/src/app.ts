import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import newsRouter from "./routes/news.routes.js";
import { UPLOAD_DIR } from "./middleware/upload.js";
import { uploadRouter } from "./routes/upload.routes.js";
import { requireAdmin } from "./middleware/auth.js";

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());

const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));

app.use(
  "/api/news",
  (req, res, next) => {
    if (req.method === "GET" && req.path === "/") {
      next();
      return;
    }
    requireAdmin(req, res, next);
  },
  newsRouter
);

app.use("/uploads", express.static(UPLOAD_DIR));

app.use("/api/news/upload", requireAdmin, uploadRouter);

pool.query("SELECT NOW()")
  .then((result) => {
    console.log("Database connected:", result.rows[0]);
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
  });

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
