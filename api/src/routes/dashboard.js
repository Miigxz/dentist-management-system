import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};

router.get("/", requireAuth, async (req, res) => {
  const date = req.query.date;
  if (typeof date !== "string" || !isValidDate(date)) {
    return res.status(400).json({
      success: false,
      message: "A valid date query parameter is required (YYYY-MM-DD).",
    });
  }

  try {
    const [patients, appointments, pending, collected] = await Promise.all([
      req.supabase.from("patients").select("id", { count: "exact", head: true }),
      req.supabase
        .from("appointments")
        .select(
          "id, start_time, status_id, patients(first_name, last_name), services(service_name)",
        )
        .eq("appointment_date", date)
        .order("start_time"),
      req.supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("payment_status", "Pending"),
      req.supabase.from("payments").select("amount").eq("payment_status", "Paid"),
    ]);

    const failed = [
      patients.error,
      appointments.error,
      pending.error,
      collected.error,
    ].find(Boolean);
    if (failed) {
      console.error("Dashboard query failed:", failed.message);
      return res.status(500).json({
        success: false,
        message: "Could not load dashboard data.",
      });
    }

    return res.json({
      success: true,
      data: {
        patientCount: patients.count ?? 0,
        todayCount: appointments.data?.length ?? 0,
        pendingPayments: pending.count ?? 0,
        collected: (collected.data ?? []).reduce(
          (sum, payment) => sum + Number(payment.amount),
          0,
        ),
        appointments: appointments.data ?? [],
      },
    });
  } catch (error) {
    console.error("Dashboard request failed:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load dashboard data.",
    });
  }
});

export default router;
