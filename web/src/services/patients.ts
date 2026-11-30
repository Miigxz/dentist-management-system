import { authenticatedFetch } from "./api";

export type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  created_at: string | null;
  last_visit: string | null;
  balance: number;
};

export type PatientAppointment = {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  notes: string | null;
  cancellation_reason: string | null;
  appointment_statuses: { status_name: string } | null;
  dentists: { first_name: string; last_name: string } | null;
  services: { service_name: string; price: number } | null;
  treatments: Array<{
    diagnosis: string | null;
    treatment_description: string | null;
    treatment_date: string | null;
    remarks: string | null;
  }>;
  payments: Array<{
    amount: number;
    payment_method: string | null;
    payment_date: string | null;
    payment_status: string | null;
    reference_number: string | null;
  }>;
};

export type PatientDetails = Omit<Patient, "last_visit" | "balance"> & {
  appointments: PatientAppointment[];
};

export type PatientFile = {
  id: string;
  file_name: string;
  content_type: string | null;
  size_bytes: number;
  created_at: string;
  url: string;
};

type PatientPage = {
  patients: Patient[];
  total: number;
  page: number;
  pageSize: number;
};

type ApiResult<T> = { success: boolean; data?: T; message?: string };

async function readResult<T>(response: Response): Promise<T> {
  const result = (await response.json().catch(() => null)) as ApiResult<T> | null;
  if (!response.ok || !result?.success || result.data === undefined) {
    throw new Error(result?.message ?? "Could not load patient records.");
  }
  return result.data;
}

export async function getPatients(page: number, pageSize: number): Promise<PatientPage> {
  let response: Response;
  try {
    response = await authenticatedFetch(`/patients?page=${page}&pageSize=${pageSize}`);
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  return readResult<PatientPage>(response);
}

export async function getPatient(id: string): Promise<PatientDetails> {
  let response: Response;
  try {
    response = await authenticatedFetch(`/patients/${encodeURIComponent(id)}`);
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  return readResult<PatientDetails>(response);
}

export async function getPatientFiles(patientId: string): Promise<PatientFile[]> {
  let response: Response;
  try {
    response = await authenticatedFetch(`/files?patientId=${encodeURIComponent(patientId)}`);
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  return readResult<PatientFile[]>(response);
}

export async function deletePatientFile(fileId: string): Promise<void> {
  let response: Response;
  try {
    response = await authenticatedFetch(`/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
    });
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  await readResult<{ id: string }>(response);
}

export type NewPatient = {
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: string;
  phone?: string;
  email?: string;
  address?: string;
};

export async function createPatient(patient: NewPatient): Promise<Patient> {
  let response: Response;
  try {
    response = await authenticatedFetch("/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patient),
    });
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  return readResult<Patient>(response);
}

export async function uploadPatientFile(patientId: string, file: File): Promise<void> {
  let response: Response;
  const params = new URLSearchParams({
    patientId,
    fileName: file.name,
    contentType: file.type,
  });
  try {
    response = await authenticatedFetch(`/files?${params.toString()}`, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: file,
    });
  } catch {
    throw new Error(`Could not reach the API while uploading ${file.name}.`);
  }
  await readResult<{ id: string }>(response);
}
