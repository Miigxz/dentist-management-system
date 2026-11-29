import { authenticatedFetch } from "./api";

export type ScheduledAppointment = {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  notes: string | null;
  status_id: number;
  patients: { id: string; first_name: string; last_name: string; phone: string | null } | null;
  dentists: { first_name: string; last_name: string } | null;
  services: { service_name: string } | null;
  appointment_statuses: { status_name: string } | null;
};

type ApiResult<T> = { success: boolean; data?: T; message?: string };

export async function getAppointments(from: string, to: string): Promise<ScheduledAppointment[]> {
  let response: Response;
  try {
    response = await authenticatedFetch(`/appointments?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }

  const result = (await response.json().catch(() => null)) as ApiResult<ScheduledAppointment[]> | null;
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message ?? "Could not load the appointment schedule.");
  }
  return result.data;
}
