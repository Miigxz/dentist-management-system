import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
const defaultPageSize = 10;
const maxPageSize = 50;

router.post("/", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const firstName = typeof body.first_name === "string" ? body.first_name.trim() : "";
  const lastName = typeof body.last_name === "string" ? body.last_name.trim() : "";
  const dateOfBirth = typeof body.date_of_birth === "string" && body.date_of_birth.trim() ? body.date_of_birth.trim() : null;
  const gender = typeof body.gender === "string" && body.gender.trim() ? body.gender.trim() : null;
  const phone = typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : null;
  const email = typeof body.email === "string" && body.email.trim() ? body.email.trim().toLowerCase() : null;
  const address = typeof body.address === "string" && body.address.trim() ? body.address.trim() : null;

  if (!firstName || !lastName || firstName.length > 100 || lastName.length > 100) {
    return res.status(400).json({ success: false, message: "First and last name are required and must be 100 characters or fewer." });
  }
  if (dateOfBirth) {
    const parsed = new Date(`${dateOfBirth}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth > new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({ success: false, message: "Enter a valid date of birth that is not in the future." });
    }
  }
  if (gender && gender.length > 20) return res.status(400).json({ success: false, message: "Sex must be 20 characters or fewer." });
  if (phone && phone.length > 20) return res.status(400).json({ success: false, message: "Contact number must be 20 characters or fewer." });
  if (email && (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return res.status(400).json({ success: false, message: "Enter a valid email address of 100 characters or fewer." });
  }

  try {
    const { data, error } = await req.supabase
      .from("patients")
      .insert({
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth,
        gender,
        phone,
        email,
        address,
      })
      .select("id, first_name, last_name, date_of_birth, gender, phone, email, address, created_at")
      .single();

    if (error?.code === "23505") {
      return res.status(409).json({ success: false, message: "A patient with that email address already exists." });
    }
    if (error) throw error;
    return res.status(201).json({ success: true, data });
  } catch (error) {
    console.error("Patient creation failed:", error);
    return res.status(500).json({ success: false, message: "Could not create the patient record." });
  }
});

router.get("/", requireAuth, async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? defaultPageSize);
  if (
    !Number.isInteger(page) || page < 1 ||
    !Number.isInteger(pageSize) || pageSize < 1 || pageSize > maxPageSize
  ) {
    return res.status(400).json({
      success: false,
      message: `Page must be positive and page size must be between 1 and ${maxPageSize}.`,
    });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    const patientsResult = await req.supabase
      .from("patients")
      .select("id, first_name, last_name, date_of_birth, gender, phone, email, address, created_at", { count: "exact" })
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true })
      .range(from, to);

    if (patientsResult.error) throw patientsResult.error;

    const patients = patientsResult.data ?? [];
    const patientIds = patients.map((patient) => patient.id);
    let appointments = [];
    let payments = [];

    if (patientIds.length) {
      const [appointmentsResult, paymentsResult] = await Promise.all([
        req.supabase
          .from("appointments")
          .select("patient_id, appointment_date, appointment_statuses(status_name)")
          .in("patient_id", patientIds)
          .order("appointment_date", { ascending: false }),
        req.supabase
          .from("payments")
          .select("amount, payment_status, appointments!inner(patient_id)")
          .in("appointments.patient_id", patientIds),
      ]);

      if (appointmentsResult.error) throw appointmentsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;
      appointments = appointmentsResult.data ?? [];
      payments = paymentsResult.data ?? [];
    }

    const lastVisitByPatient = new Map();
    for (const appointment of appointments) {
      const status = appointment.appointment_statuses?.status_name?.toLowerCase();
      if (status === "completed" && !lastVisitByPatient.has(appointment.patient_id)) {
        lastVisitByPatient.set(appointment.patient_id, appointment.appointment_date);
      }
    }

    const balanceByPatient = new Map();
    for (const payment of payments) {
      if (payment.payment_status?.toLowerCase() !== "pending") continue;
      const patientId = payment.appointments?.patient_id;
      if (!patientId) continue;
      balanceByPatient.set(patientId, (balanceByPatient.get(patientId) ?? 0) + Number(payment.amount));
    }

    return res.json({
      success: true,
      data: {
        patients: patients.map((patient) => ({
          ...patient,
          last_visit: lastVisitByPatient.get(patient.id) ?? null,
          balance: balanceByPatient.get(patient.id) ?? 0,
        })),
        total: patientsResult.count ?? 0,
        page,
        pageSize,
      },
    });
  } catch (error) {
    console.error("Patient list request failed:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load patient records.",
    });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ success: false, message: "A valid patient ID is required." });
  }

  try {
    const { data, error } = await req.supabase
      .from("patients")
      .select("id, first_name, last_name, date_of_birth, gender, phone, email, address, created_at, appointments(id, appointment_date, start_time, end_time, notes, cancellation_reason, appointment_statuses(status_name), dentists(first_name, last_name), services(service_name, price), treatments(diagnosis, treatment_description, treatment_date, remarks), payments(amount, payment_method, payment_date, payment_status, reference_number))")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: "Patient record not found." });

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Patient details request failed:", error);
    return res.status(500).json({ success: false, message: "Could not load patient details." });
  }
});

export default router;
