import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const expected = process.env.ADMIN_TOKEN;

  if (!expected) {
    console.error("ADMIN_TOKEN is not set in .env");
    res.status(500).json({ success: false, message: "Server is not configured" });
    return;
  }

  const header = req.headers.authorization ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const provided = match?.[1] ?? "";

  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  const isValid =
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);

  if (!isValid) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  next();
}