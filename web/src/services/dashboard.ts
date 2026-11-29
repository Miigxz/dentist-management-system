export type Appointment = {
  id: string;
  start_time: string;
  status_id: number;
  patients: { first_name: string; last_name: string } | null;
  services: { service_name: string } | null;
};

export type DashboardData = {
  patientCount: number;
  todayCount: number;
  pendingPayments: number;
  collected: number;
  appointments: Appointment[];
};

type DashboardResponse = {
  success: boolean;
  data?: DashboardData;
  message?: string;
};

export async function getDashboardData(date: string): Promise<DashboardData> {
  let response: Response;
  try {
    response = await authenticatedFetch(
      `/dashboard?date=${encodeURIComponent(date)}`,
    );
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }

  const result = (await response.json().catch(() => null)) as DashboardResponse | null;
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message ?? "Could not load dashboard data.");
  }

  return result.data;
}
import { authenticatedFetch } from "./api";

