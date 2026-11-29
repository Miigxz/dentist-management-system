import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

router.get("/", requireAuth, async (req, res) => {
  const { from, to } = req.query;
  if (!isValidDate(from) || !isValidDate(to) || from > to) {
    return res.status(400).json({
      success: false,
      message: "Valid from and to dates are required (YYYY-MM-DD).",
    });
  }

  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  if (days > 41) {
    return res.status(400).json({
      success: false,
      message: "Appointment date ranges cannot exceed 42 days.",
    });
  }

  try {
    const { data, error } = await req.supabase
      .from("appointments")
      .select("id, appointment_date, start_time, end_time, notes, status_id, patients(id, first_name, last_name, phone), dentists(first_name, last_name), services(service_name), appointment_statuses(status_name)")
      .gte("appointment_date", from)
      .lte("appointment_date", to)
      .order("appointment_date")
      .order("start_time");

    if (error) throw error;
    return res.json({ success: true, data: data ?? [] });
  } catch (error) {
    console.error("Appointment schedule request failed:", error);
    return res.status(500).json({ success: false, message: "Could not load the appointment schedule." });
  }
});

export default router;
