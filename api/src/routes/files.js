import { randomUUID } from "node:crypto";
import { Router } from "express";
import express from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
const bucket = "patient-documents";
const maxFileSize = 10 * 1024 * 1024;
const allowedTypes = new Map([
  [".pdf", "application/pdf"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
]);

router.post(
  "/",
  requireAuth,
  express.raw({ type: "application/octet-stream", limit: maxFileSize }),
  async (req, res) => {
    const patientId = req.query.patientId;
    const fileName = req.query.fileName;
    const contentType = req.query.contentType;

    if (
      typeof patientId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        patientId,
      )
    ) {
      return res
        .status(400)
        .json({ success: false, message: "A valid patient ID is required." });
    }
    if (
      typeof fileName !== "string" ||
      !fileName.trim() ||
      fileName.length > 255
    ) {
      return res
        .status(400)
        .json({ success: false, message: "A valid file name is required." });
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Choose a file to upload." });
    }
    if (req.body.length > maxFileSize) {
      return res
        .status(413)
        .json({
          success: false,
          message: "Each file must be 10 MB or smaller.",
        });
    }

    const originalName = fileName.replaceAll("\\", "/").split("/").pop().trim();
    const extension = originalName
      .slice(originalName.lastIndexOf("."))
      .toLowerCase();
    const expectedType = allowedTypes.get(extension);
    if (
      !expectedType ||
      typeof contentType !== "string" ||
      contentType.toLowerCase() !== expectedType
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Only PDF, JPG, PNG, GIF, and WEBP files are allowed.",
        });
    }

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
    const storagePath = `${patientId}/${randomUUID()}-${safeName}`;

    try {
      const { error: uploadError } = await req.supabase.storage
        .from(bucket)
        .upload(storagePath, req.body, {
          contentType: expectedType,
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data, error: recordError } = await req.supabase
        .from("files")
        .insert({
          patient_id: patientId,
          file_name: originalName,
          storage_bucket: bucket,
          storage_path: storagePath,
          content_type: expectedType,
          size_bytes: req.body.length,
          uploaded_by: req.user.id,
        })
        .select(
          "id, patient_id, file_name, storage_bucket, storage_path, content_type, size_bytes, created_at",
        )
        .single();

      if (recordError) {
        await req.supabase.storage.from(bucket).remove([storagePath]);
        throw recordError;
      }

      return res.status(201).json({ success: true, data });
    } catch (error) {
      console.error("Patient file upload failed:", error);
      return res
        .status(500)
        .json({
          success: false,
          message:
            "Could not upload this file. Check that the files migration has been applied.",
        });
    }
  },
);

export default router;
