import { randomUUID } from "node:crypto";
import { Router } from "express";
import express from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
const bucket = "dms-files";
const maxFileSize = 10 * 1024 * 1024;
const allowedTypes = new Map([
  [".pdf", "application/pdf"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
]);

router.get("/", requireAuth, async (req, res) => {
  const patientId = req.query.patientId;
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

  try {
    const { data, error } = await req.supabase
      .from("files")
      .select(
        "id, file_name, content_type, size_bytes, created_at, storage_bucket, storage_path",
      )
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });
    if (error) throw error;

    const files = await Promise.all(
      (data ?? []).map(async (file) => {
        const { data: signedFile, error: signedUrlError } =
          await req.supabase.storage
            .from(file.storage_bucket)
            .createSignedUrl(file.storage_path, 60 * 60);
        if (signedUrlError) throw signedUrlError;
        return {
          id: file.id,
          file_name: file.file_name,
          content_type: file.content_type,
          size_bytes: Number(file.size_bytes),
          created_at: file.created_at,
          url: signedFile.signedUrl,
        };
      }),
    );

    return res.json({ success: true, data: files });
  } catch (error) {
    console.error("Patient file list request failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Could not load patient files." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id,
    )
  ) {
    return res
      .status(400)
      .json({ success: false, message: "A valid file ID is required." });
  }

  try {
    const { data: file, error: lookupError } = await req.supabase
      .from("files")
      .select("id, storage_bucket, storage_path")
      .eq("id", id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!file)
      return res
        .status(404)
        .json({ success: false, message: "File not found." });

    const { error: storageError } = await req.supabase.storage
      .from(file.storage_bucket)
      .remove([file.storage_path]);
    if (storageError) throw storageError;

    const { error: deleteError } = await req.supabase
      .from("files")
      .delete()
      .eq("id", id);
    if (deleteError) throw deleteError;

    return res.json({ success: true, data: { id } });
  } catch (error) {
    console.error("Patient file deletion failed:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete this file. You may not have permission.",
    });
  }
});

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
      return res.status(413).json({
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
      return res.status(400).json({
        success: false,
        message: "Only PDF, JPG, and PNG are allowed.",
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
      return res.status(500).json({
        success: false,
        message:
          "Could not upload this file. Check that the files migration has been applied.",
      });
    }
  },
);

export default router;
