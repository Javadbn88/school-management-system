import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "node:fs/promises";
import { imageUpload, hasValidSignature } from "../middleware/upload.js";

export const uploadRouter = Router();

uploadRouter.post("/", (req: Request, res: Response) => {
  imageUpload(req, res, async (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          success: false,
          message: "حجم عکس نباید بیشتر از ۵ مگابایت باشد",
        });
        return;
      }

      if (err instanceof Error && err.message === "INVALID_FILE_TYPE") {
        res.status(400).json({
          success: false,
          message: "فقط فایل‌های jpg، png و webp پذیرفته می‌شوند",
        });
        return;
      }

      res.status(400).json({ success: false, message: "Upload failed" });
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, message: "No image file provided" });
      return;
    }

    try {
      const isValid = await hasValidSignature(req.file.path, req.file.mimetype);

      if (!isValid) {
        await fs.unlink(req.file.path).catch(() => undefined);
        res.status(400).json({
          success: false,
          message: "محتوای فایل با یک عکس معتبر مطابقت ندارد",
        });
        return;
      }

      res.status(201).json({
        success: true,
        message: "Image uploaded successfully",
        image_url: `/uploads/${req.file.filename}`,
      });
    } catch (error) {
      console.error("Failed to validate uploaded image:", error);
      await fs.unlink(req.file.path).catch(() => undefined);

      res.status(500).json({ success: false, message: "Failed to process image" });
    }
  });
});