import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.post("/", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const serviceName = typeof body.service_name === "string" ? body.service_name.trim() : "";
  const durationMinutes = body.duration_minutes;
  const isActive = body.is_active;

  if (!serviceName || serviceName.length > 100) {
    return res.status(400).json({ success: false, message: "Service name is required and must be 100 characters or fewer." });
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1) {
    return res.status(400).json({ success: false, message: "Duration must be a positive whole number of minutes." });
  }
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ success: false, message: "Service active status must be true or false." });
  }

  try {
    const { data, error } = await req.supabase
      .from("services")
      .insert({
        service_name: serviceName,
        duration_minutes: durationMinutes,
        is_active: isActive,
      })
      .select("id, service_name, duration_minutes, is_active")
      .single();

    if (error) throw error;
    return res.status(201).json({ success: true, data });
  } catch (error) {
    console.error("Service creation request failed:", error);
    return res.status(500).json({ success: false, message: "Could not create service." });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const { data, error } = await req.supabase
      .from("services")
      .select("id, service_name, duration_minutes, is_active")
      .order("service_name");

    if (error) throw error;
    return res.json({ success: true, data: data ?? [] });
  } catch (error) {
    console.error("Services list request failed:", error);
    return res.status(500).json({ success: false, message: "Could not load services." });
  }
});

export default router;
